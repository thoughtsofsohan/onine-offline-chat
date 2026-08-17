export type MessageStatus = 
  | 'PENDING'            // In local client queue, waiting to reach relay
  | 'IN_CLOUD_TRANSIT'   // Sent to cloud relay, waiting for recipient ACK
  | 'DELIVERED_PURGED'   // Delivered to recipient and immediately purged from cloud
  | 'READ'               // Recipient has read
  | 'FAILED';

export interface Message {
  id: string;
  channelId: string;
  senderId: string;
  senderName: string;
  senderAvatar?: string;
  recipientId?: string; // 'all' or specific userId
  content: string; // Plaintext when decrypted locally
  encryptedPayload?: string; // AES-GCM ciphertext sent over cloud
  iv?: string; // Initialization vector for AES-GCM
  timestamp: number;
  sequenceNumber: number; // Monotonic sequence number for sync
  status: MessageStatus;
  isDeleted?: boolean; // Tombstone flag for "Delete for Everyone"
  deletedAt?: number;
  isEdited?: boolean;
  editedAt?: number;
  reactions?: Record<string, string[]>; // emoji -> [userIds]
  attachments?: {
    id: string;
    name: string;
    size: number;
    type: string;
    url?: string;
  }[];
  localDevicePartition?: string; // 'pc1' | 'pc2' to isolate local DB per simulated device
}

export interface Channel {
  id: string;
  name: string;
  topic?: string;
  isDirect?: boolean;
  recipientId?: string;
  unreadCount?: number;
  lastMessageSeq?: number;
}

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
  deviceLabel: string; // 'PC-1 (Office Desktop)' | 'PC-2 (Remote Laptop)'
  status: 'online' | 'offline' | 'busy';
  publicKey?: string;
  partition: 'pc1' | 'pc2';
}

export interface SyncTombstone {
  id: string;
  targetMessageId: string;
  deletedBy: string;
  sequenceNumber: number;
  timestamp: number;
  reason: 'DELETE_FOR_EVERYONE' | 'PRUNE';
}

export interface CloudInspectorStats {
  status: string;
  uptimeSeconds: number;
  storageModel: string;
  permanentDatabaseAttached: boolean;
  stats: {
    inFlightEphemeralMessages: number;
    currentCloudMemoryUsageBytes: number;
    totalLifetimeRoutedMessages: number;
    totalPurgedUponAckMessages: number;
    totalBandwidthRoutedBytes: number;
    zeroRetentionCompliance: string;
  };
  activeTransits: {
    id: string;
    senderId: string;
    recipientId: string;
    channelId: string;
    sequenceNumber: number;
    type: string;
    timeInTransitMs: number;
    encryptedLength: number;
    expiresInSeconds: number;
  }[];
}

export interface AISummaryResult {
  summary: string;
  bulletPoints: string[];
  actionItems: { task: string; assignee?: string; urgency: 'high' | 'medium' | 'low' }[];
  keyDecisions: string[];
  tokensProcessed: number;
  cloudCostDollars: number;
  privacyGuarantee: string;
}

export interface CloudServiceStackStatus {
  vercelFunctions: { status: 'ONLINE' | 'STANDBY'; latencyMs: number; memoryFootprint: string };
  vercelKV: { status: 'ONLINE'; provider: 'Upstash Redis'; activeQueues: number; autoTtlDays: number; purgedOnAckCount: number };
  vercelPostgres: { status: 'ONLINE'; provider: 'Neon Serverless'; retainedChatRows: 0; registeredDevices: number };
  vercelEdgeConfig: { status: 'ONLINE'; globalVersion: string; readLatencyMs: string };
}

