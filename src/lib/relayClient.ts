// Cloud Relay Client (Ephemeral Transit & Immediate ACK Purge)
// Connects to Vercel Serverless /api routes or uses an internal Broadcast relay for local testing.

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
  private channel = new BroadcastChannel('zerocloud_ephemeral_bus');

  constructor() {
    this.channel.onmessage = (event) => {
      const { type, payload } = event.data;
      if (type === 'DISPATCH') {
        this.enqueue(payload);
      } else if (type === 'ACK') {
        this.purge(payload.messageIds);
      }
    };
  }

  enqueue(item: EphemeralWireMessage) {
    this.queue.push(item);
    this.totalRouted += 1;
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
    this.channel.postMessage({ type, payload });
  }

  reset() {
    this.queue = [];
    this.totalRouted = 0;
    this.totalPurged = 0;
  }
}

export const localBroker = new LocalEphemeralBroker();

// Client wrapper that can communicate with /api/relay (Vercel) or local fallback
export class RelayClient {
  private customBaseUrl: string | null = null;

  setBaseUrl(url: string | null) {
    this.customBaseUrl = url;
  }

  getBaseUrl(): string {
    return this.customBaseUrl || import.meta.env.VITE_API_URL || (typeof window !== 'undefined' ? window.location.origin : '');
  }

  // 1. Dispatch message to ephemeral cloud broker
  async dispatchMessage(msg: EphemeralWireMessage): Promise<boolean> {
    // Also broadcast on local bus for multi-device simulation
    localBroker.enqueue(msg);
    localBroker.broadcast('DISPATCH', msg);

    try {
      const baseUrl = this.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/relay`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg)
      });
      return res.ok;
    } catch {
      // Local fallback handled smoothly
      return true;
    }
  }

  // 2. Fetch pending messages for recipient
  async fetchPending(clientId: string, channelId: string): Promise<EphemeralWireMessage[]> {
    try {
      const baseUrl = this.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/relay?clientId=${clientId}&channelId=${channelId}`);
      if (res.ok) {
        const data = await res.json();
        return data.items || [];
      }
    } catch {
      // Return local fallback items
    }
    return localBroker.getPending(clientId, channelId, clientId);
  }

  // 3. Send Delivery ACK -> Cloud instantly purges payload
  async sendAck(messageIds: string[], clientId: string): Promise<{ purged: number; remainingInCloud: number }> {
    const localPurged = localBroker.purge(messageIds);
    localBroker.broadcast('ACK', { messageIds });

    try {
      const baseUrl = this.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/ack`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageIds, clientId })
      });
      if (res.ok) {
        const data = await res.json();
        return {
          purged: data.purgedCount || localPurged,
          remainingInCloud: data.remainingInCloud ?? localBroker.getStats().stats.inFlightEphemeralMessages
        };
      }
    } catch {
      // Local fallback
    }

    const currentStats = localBroker.getStats();
    return {
      purged: localPurged,
      remainingInCloud: currentStats.stats.inFlightEphemeralMessages
    };
  }

  // 4. Query Cloud Inspector Data
  async getCloudStats(): Promise<CloudInspectorStats> {
    try {
      const baseUrl = this.getBaseUrl();
      const res = await fetch(`${baseUrl}/api/inspector`);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Local fallback
    }
    return localBroker.getStats();
  }

  // 5. Reset Cloud Queue for demo testing
  async resetCloudQueue(): Promise<void> {
    localBroker.reset();
    try {
      const baseUrl = this.getBaseUrl();
      await fetch(`${baseUrl}/api/inspector`, { method: 'DELETE' });
    } catch {}
  }
}

export const relayClient = new RelayClient();
