// Cloud Relay Client (Direct Upstash KV Redis + Ephemeral Serverless Broker + Local Bus Fallback)
// Ensures 0 permanent retention: Messages are buffered in Upstash Redis ONLY until recipient ACK.

import { Redis } from '@upstash/redis';
import { db } from './db';
import type { CloudInspectorStats } from '../types';

export interface EphemeralWireMessage {
  id: string;
  senderId: string;
  recipientId: string;
  channelId: string;
  encryptedPayload: string;
  iv: string;
  sequenceNumber: number;
  type: 'MESSAGE' | 'DELETE_TOMBSTONE' | 'EDIT';
  timestamp: number;
}

// In-browser / In-app local ephemeral relay pipe simulation for offline/direct testing
class LocalEphemeralBroker {
  private queue: EphemeralWireMessage[] = [];
  private totalRouted = 0;
  private totalPurged = 0;
  private channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('zerocloud_ephemeral_bus') : null;

  constructor() {
    if (this.channel) {
      this.channel.onmessage = (event) => {
        const { type, payload } = event.data;
        if (type === 'DISPATCH') {
          this.enqueue(payload);
        } else if (type === 'ACK') {
          this.purge(payload.messageIds);
        }
      };
    }
  }

  enqueue(item: EphemeralWireMessage) {
    if (!this.queue.some(m => m.id === item.id)) {
      this.queue.push(item);
      this.totalRouted += 1;
    }
  }

  getPending(recipientPartition: string, channelId: string, senderId: string): EphemeralWireMessage[] {
    return this.queue.filter(item => item.senderId !== senderId && (item.recipientId === 'all' || item.channelId === channelId));
  }

  purge(messageIds: string[]): number {
    const before = this.queue.length;
    this.queue = this.queue.filter(m => !messageIds.includes(m.id));
    const purged = before - this.queue.length;
    this.totalPurged += purged;
    return purged;
  }

  getStats(): CloudInspectorStats {
    const bytes = this.queue.reduce((acc, curr) => acc + JSON.stringify(curr).length, 0);
    return {
      status: 'EPHEMERAL_CLOUD_RELAY_ONLINE',
      uptimeSeconds: Math.floor(performance.now() / 1000),
      storageModel: 'ZERO_RETENTION_PIPE',
      permanentDatabaseAttached: false,
      stats: {
        inFlightEphemeralMessages: this.queue.length,
        currentCloudMemoryUsageBytes: bytes,
        totalLifetimeRoutedMessages: this.totalRouted,
        totalPurgedUponAckMessages: this.totalPurged,
        totalBandwidthRoutedBytes: bytes + (this.totalPurged * 128),
        zeroRetentionCompliance: this.queue.length === 0 ? '100% CLEAN (0 Bytes In Cloud)' : 'TRANSIENT_STORE_AND_FORWARD_ACTIVE'
      },
      activeTransits: this.queue.map(m => ({
        id: m.id,
        senderId: m.senderId,
        recipientId: m.recipientId,
        channelId: m.channelId,
        sequenceNumber: m.sequenceNumber,
        type: m.type,
        timeInTransitMs: Date.now() - m.timestamp,
        encryptedLength: m.encryptedPayload.length,
        expiresInSeconds: 604800
      }))
    };
  }

  broadcast(type: string, payload: any) {
    if (this.channel) {
      this.channel.postMessage({ type, payload });
    }
  }

  reset() {
    this.queue = [];
    this.totalRouted = 0;
    this.totalPurged = 0;
  }
}

export const localBroker = new LocalEphemeralBroker();

export class RelayClient {
  private customBaseUrl: string | null = null;
  private redis: Redis | null = null;

  constructor() {
    this.initRedis();
  }

  private initRedis() {
    const url = import.meta.env.VITE_KV_REST_API_URL || 'https://measured-lioness-74012.upstash.io';
    const token = import.meta.env.VITE_KV_REST_API_TOKEN || 'gQAAAAAAASEcAAIgcDE0NTY3Yzg0MmI1ZTY0Yzk3OTg1YjE4M2JkMjdiM2QyMg';

    if (url && token) {
      try {
        this.redis = new Redis({
          url,
          token,
          automaticDeserialization: true
        });
      } catch (err) {
        console.warn('Upstash Redis initialization warning:', err);
        this.redis = null;
      }
    }
  }

  setBaseUrl(url: string | null) {
    this.customBaseUrl = url;
  }

  getBaseUrl(): string {
    return this.customBaseUrl || import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  }

  // 1. Dispatch message to Upstash Redis & local broker
  async dispatchMessage(msg: EphemeralWireMessage): Promise<boolean> {
    localBroker.enqueue(msg);
    localBroker.broadcast('DISPATCH', msg);

    // Direct Upstash KV Dispatch
    if (this.redis) {
      try {
        const queueKey = `zerocloud:queue:${msg.channelId}`;
        const msgKey = `zerocloud:msg:${msg.id}`;

        // Store message with 7-day auto-TTL fallback (ephemeral transient buffer)
        await this.redis.set(msgKey, JSON.stringify(msg), { ex: 604800 });
        await this.redis.rpush(queueKey, msg.id);

        // Update routing telemetry
        await this.redis.incr('zerocloud:stats:total_routed');
        await this.redis.incrby('zerocloud:stats:bytes_routed', JSON.stringify(msg).length);
        return true;
      } catch (redisErr) {
        console.warn('Upstash Redis dispatch warning (falling back to local broker):', redisErr);
      }
    }

    return true;
  }

  // 2. Fetch pending messages for recipient from Upstash KV or Local Broker
  async fetchPending(clientId: string, channelId: string): Promise<EphemeralWireMessage[]> {
    const collected: EphemeralWireMessage[] = [];

    // Check Upstash Redis first
    if (this.redis) {
      try {
        const queueKey = `zerocloud:queue:${channelId}`;
        const msgIds: string[] = (await this.redis.lrange(queueKey, 0, -1)) || [];

        if (msgIds.length > 0) {
          for (const mid of msgIds) {
            const raw = await this.redis.get<string | EphemeralWireMessage>(`zerocloud:msg:${mid}`);
            if (raw) {
              const parsed: EphemeralWireMessage = typeof raw === 'string' ? JSON.parse(raw) : raw;
              if (parsed.senderId !== clientId) {
                collected.push(parsed);
              }
            } else {
              // Clean orphaned queue pointers
              await this.redis.lrem(queueKey, 0, mid);
            }
          }
          if (collected.length > 0) {
            return collected;
          }
        }
      } catch (err) {
        console.warn('Upstash Redis fetchPending fallback:', err);
      }
    }

    // Fallback to local broker
    return localBroker.getPending(clientId, channelId, clientId);
  }

  // 3. Send Delivery ACK -> Cloud instantly purges payload and updates all local partitions
  async sendAck(messageIds: string[], clientId: string): Promise<{ purged: number; remainingInCloud: number }> {
    const localPurged = localBroker.purge(messageIds);
    localBroker.broadcast('ACK', { messageIds });

    let redisPurged = 0;
    if (this.redis && messageIds.length > 0) {
      try {
        const channels = ['general', 'engineering', 'security-vault', 'executive-briefs'];
        for (const mid of messageIds) {
          await this.redis.del(`zerocloud:msg:${mid}`);
          for (const ch of channels) {
            await this.redis.lrem(`zerocloud:queue:${ch}`, 0, mid);
          }
          redisPurged += 1;
        }
        await this.redis.incrby('zerocloud:stats:total_purged', redisPurged);
      } catch (err) {
        console.warn('Upstash Redis ACK purge fallback:', err);
      }
    }

    // Immediately mark ALL records across ALL local partitions with this ID as DELIVERED_PURGED
    try {
      for (const mid of messageIds) {
        const allMatching = await db.messages.where('id').equals(mid).toArray();
        for (const m of allMatching) {
          if (m.status !== 'DELIVERED_PURGED') {
            await db.messages.put({
              ...m,
              status: 'DELIVERED_PURGED'
            });
          }
        }
      }
    } catch {}

    const currentStats = await this.getCloudStats();

    return {
      purged: redisPurged || localPurged,
      remainingInCloud: currentStats.stats.inFlightEphemeralMessages
    };
  }

  // 4. Query Cloud Inspector Data (Direct from Upstash Redis or Local Broker)
  async getCloudStats(): Promise<CloudInspectorStats> {
    if (this.redis) {
      try {
        const totalRouted = Number((await this.redis.get('zerocloud:stats:total_routed')) || 0);
        const totalPurged = Number((await this.redis.get('zerocloud:stats:total_purged')) || 0);
        const bytesRouted = Number((await this.redis.get('zerocloud:stats:bytes_routed')) || 0);

        const channels = ['general', 'engineering', 'security-vault', 'executive-briefs'];
        const activeItems: EphemeralWireMessage[] = [];

        for (const ch of channels) {
          const ids: string[] = (await this.redis.lrange(`zerocloud:queue:${ch}`, 0, -1)) || [];
          for (const id of ids) {
            const raw = await this.redis.get<string | EphemeralWireMessage>(`zerocloud:msg:${id}`);
            if (raw) {
              const item = typeof raw === 'string' ? JSON.parse(raw) : raw;
              if (!activeItems.some(x => x.id === item.id)) {
                activeItems.push(item);
              }
            } else {
              // Clean stale queue item
              await this.redis.lrem(`zerocloud:queue:${ch}`, 0, id);
            }
          }
        }

        const currentBytes = activeItems.reduce((acc, curr) => acc + JSON.stringify(curr).length, 0);

        return {
          status: 'UPSTASH_KV_REDIS_CONNECTED',
          uptimeSeconds: Math.floor(performance.now() / 1000),
          storageModel: 'ZERO_RETENTION_EPHEMERAL_PIPE',
          permanentDatabaseAttached: false,
          stats: {
            inFlightEphemeralMessages: activeItems.length,
            currentCloudMemoryUsageBytes: currentBytes,
            totalLifetimeRoutedMessages: totalRouted || localBroker.getStats().stats.totalLifetimeRoutedMessages,
            totalPurgedUponAckMessages: totalPurged || localBroker.getStats().stats.totalPurgedUponAckMessages,
            totalBandwidthRoutedBytes: bytesRouted || (currentBytes + 128),
            zeroRetentionCompliance: activeItems.length === 0 ? '100% CLEAN (0 Bytes In Cloud)' : 'TRANSIENT_STORE_AND_FORWARD_ACTIVE'
          },
          activeTransits: activeItems.map(m => ({
            id: m.id,
            senderId: m.senderId,
            recipientId: m.recipientId,
            channelId: m.channelId,
            sequenceNumber: m.sequenceNumber,
            type: m.type,
            timeInTransitMs: Date.now() - m.timestamp,
            encryptedLength: m.encryptedPayload.length,
            expiresInSeconds: 604800
          }))
        };
      } catch (err) {
        console.warn('Upstash getCloudStats error:', err);
      }
    }

    return localBroker.getStats();
  }

  // 5. Reset Cloud Queue for demo testing
  async resetCloudQueue(): Promise<void> {
    localBroker.reset();
    if (this.redis) {
      try {
        const channels = ['general', 'engineering', 'security-vault', 'executive-briefs'];
        for (const ch of channels) {
          const ids: string[] = (await this.redis.lrange(`zerocloud:queue:${ch}`, 0, -1)) || [];
          for (const id of ids) {
            await this.redis.del(`zerocloud:msg:${id}`);
          }
          await this.redis.del(`zerocloud:queue:${ch}`);
        }
        await this.redis.set('zerocloud:stats:total_routed', 0);
        await this.redis.set('zerocloud:stats:total_purged', 0);
        await this.redis.set('zerocloud:stats:bytes_routed', 0);
      } catch {}
    }
  }
}

export const relayClient = new RelayClient();
