// Local IndexedDB Database using Dexie
// Handles local message storage, monotonic sequence tracking, and tombstones.

import Dexie, { type Table } from 'dexie';
import type { Message, Channel, UserProfile, SyncTombstone } from '../types';

export class ZeroCloudLocalDB extends Dexie {
  messages!: Table<Message, [string, string]>;
  channels!: Table<Channel, string>;
  users!: Table<UserProfile, string>;
  tombstones!: Table<SyncTombstone, string>;
  sequenceState!: Table<{ partition: string; lastSyncSeq: number; highestLocalSeq: number }, string>;

  constructor() {
    super('ZeroCloudLocalDB');
    this.version(1).stores({
      messages: 'id, channelId, senderId, recipientId, timestamp, sequenceNumber, status, localDevicePartition, [channelId+localDevicePartition]',
      channels: 'id, name, isDirect',
      users: 'id, name, partition',
      tombstones: 'id, targetMessageId, sequenceNumber',
      sequenceState: 'partition'
    });
    this.version(2).stores({
      messages: '[id+localDevicePartition], id, channelId, senderId, recipientId, timestamp, sequenceNumber, status, localDevicePartition, [channelId+localDevicePartition]',
      channels: 'id, name, isDirect',
      users: 'id, name, partition',
      tombstones: 'id, targetMessageId, sequenceNumber',
      sequenceState: 'partition'
    });
  }
}

export const db = new ZeroCloudLocalDB();

// Initialize standard mock channels and default seed data if empty
export async function initializeDefaultDatabase() {
  const channelCount = await db.channels.count();
  if (channelCount === 0) {
    await db.channels.bulkAdd([
      {
        id: 'general',
        name: 'general',
        topic: 'Company-wide updates & general watercooler conversations',
        unreadCount: 0
      },
      {
        id: 'engineering',
        name: 'engineering',
        topic: 'Architecture, Zero-Knowledge proofs, SLM pipelines & code review',
        unreadCount: 0
      },
      {
        id: 'security-vault',
        name: 'security-vault',
        topic: 'Air-gapped security protocols, E2EE keys & compliance ledger',
        unreadCount: 0
      },
      {
        id: 'executive-briefs',
        name: 'executive-briefs',
        topic: 'Confidential boardroom notes, IP disclosures & strategy',
        unreadCount: 0
      }
    ]);
  }

  // Ensure default users exist
  const userCount = await db.users.count();
  if (userCount === 0) {
    await db.users.bulkAdd([
      {
        id: 'alice_pc1',
        name: 'Alice (SecOps Lead)',
        role: 'Chief Security Officer',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
        deviceLabel: 'PC-1 (Office Desktop - Gigabit LAN)',
        status: 'online',
        partition: 'pc1'
      },
      {
        id: 'bob_pc2',
        name: 'Bob (Core Architect)',
        role: 'Senior Systems Engineer',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        deviceLabel: 'PC-2 (Remote Laptop - Home WAN)',
        status: 'online',
        partition: 'pc2'
      }
    ]);
  }

  // Initialize initial seed messages if empty
  const msgCount = await db.messages.count();
  if (msgCount === 0) {
    const now = Date.now();
    const seed = [
      {
        id: 'msg_seed_1',
        channelId: 'general',
        senderId: 'alice_pc1',
        senderName: 'Alice (SecOps Lead)',
        content: 'Welcome to ZeroCloud Enterprise. Notice how all messages stay strictly inside our local endpoint SQLite/IndexedDB.',
        timestamp: now - 3600000,
        sequenceNumber: 1001,
        status: 'DELIVERED_PURGED' as const,
        localDevicePartition: 'pc1'
      },
      {
        id: 'msg_seed_1_bob',
        channelId: 'general',
        senderId: 'alice_pc1',
        senderName: 'Alice (SecOps Lead)',
        content: 'Welcome to ZeroCloud Enterprise. Notice how all messages stay strictly inside our local endpoint SQLite/IndexedDB.',
        timestamp: now - 3600000,
        sequenceNumber: 1001,
        status: 'DELIVERED_PURGED' as const,
        localDevicePartition: 'pc2'
      },
      {
        id: 'msg_seed_2',
        channelId: 'general',
        senderId: 'bob_pc2',
        senderName: 'Bob (Core Architect)',
        content: 'Exactly! The cloud relay holds zero bytes permanently. Once I receive and ACK a message, it gets wiped from the cloud broker immediately.',
        timestamp: now - 3000000,
        sequenceNumber: 1002,
        status: 'DELIVERED_PURGED' as const,
        localDevicePartition: 'pc1'
      },
      {
        id: 'msg_seed_2_bob',
        channelId: 'general',
        senderId: 'bob_pc2',
        senderName: 'Bob (Core Architect)',
        content: 'Exactly! The cloud relay holds zero bytes permanently. Once I receive and ACK a message, it gets wiped from the cloud broker immediately.',
        timestamp: now - 3000000,
        sequenceNumber: 1002,
        status: 'DELIVERED_PURGED' as const,
        localDevicePartition: 'pc2'
      }
    ];

    await db.messages.bulkAdd(seed);
  }
}
