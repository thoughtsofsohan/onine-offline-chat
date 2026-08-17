// Sync Engine & Monotonic Sequence Manager
// Manages local-first event log, offline queue, ACK purging, and tombstone propagation.

import { db } from './db';
import { encryptPayload, decryptPayload } from './crypto';
import { relayClient, type EphemeralWireMessage } from './relayClient';
import type { Message, UserProfile, SyncTombstone } from '../types';

export class SyncEngine {
  private currentPartition: 'pc1' | 'pc2' = 'pc1';
  private isOnline: boolean = true;
  private syncIntervalId: any = null;
  private isSyncing: boolean = false;

  setPartition(partition: 'pc1' | 'pc2') {
    this.currentPartition = partition;
    if (this.isOnline) {
      this.triggerCatchUpSync();
    }
  }

  setOnlineStatus(online: boolean) {
    this.isOnline = online;
    if (online) {
      this.triggerCatchUpSync();
    }
  }

  getOnlineStatus(): boolean {
    return this.isOnline;
  }

  // Get next monotonic sequence number for the partition
  async getNextSequenceNumber(): Promise<number> {
    const partitionMessages = await db.messages
      .where('localDevicePartition')
      .equals(this.currentPartition)
      .toArray();

    if (partitionMessages.length === 0) {
      return 1001;
    }

    const maxSeq = partitionMessages.reduce((max, m) => Math.max(max, m.sequenceNumber || 1000), 1000);
    return maxSeq + 1;
  }

  // Send a message from current client
  async sendMessage(
    channelId: string,
    content: string,
    currentUser: UserProfile,
    attachments?: { id: string; name: string; size: number; type: string }[]
  ): Promise<Message> {
    const seq = await this.getNextSequenceNumber();
    const messageId = `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // 1. Encrypt payload locally
    const { ciphertext, iv } = await encryptPayload(content, channelId);

    const newMsg: Message = {
      id: messageId,
      channelId,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderAvatar: currentUser.avatar,
      content,
      encryptedPayload: ciphertext,
      iv,
      timestamp: Date.now(),
      sequenceNumber: seq,
      status: this.isOnline ? 'IN_CLOUD_TRANSIT' : 'PENDING',
      localDevicePartition: this.currentPartition,
      attachments: attachments || []
    };

    // 2. Persist locally first (Local-First principle)
    await db.messages.put(newMsg);

    // 3. If online, dispatch to Ephemeral Cloud Relay
    if (this.isOnline) {
      const wireMessage: EphemeralWireMessage = {
        id: messageId,
        senderId: currentUser.id,
        recipientId: 'all',
        channelId,
        encryptedPayload: ciphertext,
        iv,
        sequenceNumber: seq,
        type: 'MESSAGE',
        timestamp: newMsg.timestamp
      };

      await relayClient.dispatchMessage(wireMessage);
    }

    return newMsg;
  }

  // Delete for Everyone (Dispatches Tombstone)
  async deleteMessageForEveryone(messageId: string, currentUser: UserProfile): Promise<void> {
    const msg = await db.messages
      .where('[id+localDevicePartition]')
      .equals([messageId, this.currentPartition])
      .first();

    if (!msg) return;

    const seq = await this.getNextSequenceNumber();
    const tombstoneId = `tomb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // 1. Mark local message as deleted tombstone
    await db.messages.put({
      ...msg,
      isDeleted: true,
      content: '🚫 This message was deleted for everyone.',
      deletedAt: Date.now(),
      status: 'DELIVERED_PURGED'
    });

    // 2. Add to local tombstone log
    const tombstone: SyncTombstone = {
      id: tombstoneId,
      targetMessageId: messageId,
      deletedBy: currentUser.id,
      sequenceNumber: seq,
      timestamp: Date.now(),
      reason: 'DELETE_FOR_EVERYONE'
    };
    await db.tombstones.put(tombstone);

    // 3. Dispatch deletion tombstone over cloud relay if online
    if (this.isOnline) {
      const wireMessage: EphemeralWireMessage = {
        id: tombstoneId,
        senderId: currentUser.id,
        recipientId: 'all',
        channelId: msg.channelId,
        encryptedPayload: JSON.stringify({ targetMessageId: messageId, action: 'DELETE' }),
        iv: 'tombstone_iv',
        sequenceNumber: seq,
        type: 'DELETE_TOMBSTONE',
        timestamp: Date.now()
      };

      await relayClient.dispatchMessage(wireMessage);
    }
  }

  // Catch-up sync: Queries pending items from relay, decrypts locally, writes to local DB, and sends ACK to wipe cloud copy
  async triggerCatchUpSync(activeChannelId: string = 'general'): Promise<{ syncedCount: number; purgedFromCloud: number }> {
    if (!this.isOnline || this.isSyncing) return { syncedCount: 0, purgedFromCloud: 0 };

    this.isSyncing = true;
    try {
      const currentUserId = this.currentPartition === 'pc1' ? 'alice_pc1' : 'bob_pc2';
      const channels = [activeChannelId, 'general', 'engineering', 'security-vault', 'executive-briefs'];
      const uniqueChannels = Array.from(new Set(channels));

      let totalSynced = 0;
      const ackIds: string[] = [];

      for (const ch of uniqueChannels) {
        const pendingItems = await relayClient.fetchPending(currentUserId, ch);
        if (!pendingItems || pendingItems.length === 0) continue;

        for (const item of pendingItems) {
          if (item.type === 'DELETE_TOMBSTONE') {
            try {
              const payload = JSON.parse(item.encryptedPayload);
              if (payload.targetMessageId) {
                const target = await db.messages
                  .where('[id+localDevicePartition]')
                  .equals([payload.targetMessageId, this.currentPartition])
                  .first();

                if (target) {
                  await db.messages.put({
                    ...target,
                    isDeleted: true,
                    content: '🚫 This message was deleted for everyone.',
                    deletedAt: Date.now()
                  });
                }
              }
            } catch {}
            ackIds.push(item.id);
            continue;
          }

          // Check if message already exists locally in THIS partition
          const existing = await db.messages
            .where('[id+localDevicePartition]')
            .equals([item.id, this.currentPartition])
            .first();

          if (existing) {
            // If already present, ensure it's marked as delivered
            if (existing.status !== 'DELIVERED_PURGED') {
              await db.messages.put({
                ...existing,
                status: 'DELIVERED_PURGED'
              });
            }
            ackIds.push(item.id);
            continue;
          }

          // Decrypt message payload locally
          const plaintext = await decryptPayload(item.encryptedPayload, item.iv, item.channelId);

          const senderName = item.senderId.includes('alice') ? 'Alice (SecOps Lead)' : 'Bob (Core Architect)';
          const senderAvatar = item.senderId.includes('alice')
            ? 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80'
            : 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

          const ingestedMessage: Message = {
            id: item.id,
            channelId: item.channelId,
            senderId: item.senderId,
            senderName,
            senderAvatar,
            content: plaintext,
            encryptedPayload: item.encryptedPayload,
            iv: item.iv,
            timestamp: item.timestamp || Date.now(),
            sequenceNumber: item.sequenceNumber,
            status: 'DELIVERED_PURGED', // Delivered locally, now purged from cloud
            localDevicePartition: this.currentPartition
          };

          await db.messages.put(ingestedMessage);
          ackIds.push(item.id);
          totalSynced += 1;
        }
      }

      // 4. Send Delivery ACK -> PURGE FROM CLOUD MEMORY / UPSTASH
      let purgedCount = 0;
      if (ackIds.length > 0) {
        const ackRes = await relayClient.sendAck(ackIds, currentUserId);
        purgedCount = ackRes.purged;
      }

      return { syncedCount: totalSynced, purgedFromCloud: purgedCount };
    } finally {
      this.isSyncing = false;
    }
  }

  startAutoSync(intervalMs: number = 1500, channelId: string = 'general') {
    if (this.syncIntervalId) clearInterval(this.syncIntervalId);
    this.syncIntervalId = setInterval(() => {
      if (this.isOnline) {
        this.triggerCatchUpSync(channelId);
      }
    }, intervalMs);
  }

  stopAutoSync() {
    if (this.syncIntervalId) {
      clearInterval(this.syncIntervalId);
      this.syncIntervalId = null;
    }
  }
}

export const syncEngine = new SyncEngine();
