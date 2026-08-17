// Vercel Serverless Function: Live Cloud Broker & Zero-Retention Inspector
// Exposes transparency metrics demonstrating that ZeroCloud retains 0 permanent records.

let ephemeralQueue = global._zerocloud_queue || [];
let stats = global._zerocloud_stats || {
  totalProcessed: 0,
  totalPurged: 0,
  currentQueueSize: 0,
  bytesRouted: 0,
  startTime: Date.now()
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,DELETE');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // DELETE: Manual purge for demo reset
  if (req.method === 'DELETE') {
    global._zerocloud_queue = [];
    global._zerocloud_stats = {
      totalProcessed: 0,
      totalPurged: 0,
      currentQueueSize: 0,
      bytesRouted: 0,
      startTime: Date.now()
    };
    return res.status(200).json({ success: true, message: 'Cloud relay queue reset to 0 bytes.' });
  }

  ephemeralQueue = global._zerocloud_queue || [];
  stats = global._zerocloud_stats || stats;

  const currentPayloadBytes = ephemeralQueue.reduce((acc, item) => acc + JSON.stringify(item).length, 0);

  return res.status(200).json({
    status: 'ACTIVE_EPHEMERAL_RELAY',
    uptimeSeconds: Math.floor((Date.now() - (stats.startTime || Date.now())) / 1000),
    storageModel: 'ZERO_RETENTION_EPHEMERAL_PIPE',
    permanentDatabaseAttached: false,
    stats: {
      inFlightEphemeralMessages: ephemeralQueue.length,
      currentCloudMemoryUsageBytes: currentPayloadBytes,
      totalLifetimeRoutedMessages: stats.totalProcessed || 0,
      totalPurgedUponAckMessages: stats.totalPurged || 0,
      totalBandwidthRoutedBytes: stats.bytesRouted || 0,
      zeroRetentionCompliance: ephemeralQueue.length === 0 ? '100% CLEAN (0 Bytes In Cloud)' : 'TRANSIENT_STORE_AND_FORWARD_ACTIVE'
    },
    activeTransits: ephemeralQueue.map(item => ({
      id: item.id,
      senderId: item.senderId,
      recipientId: item.recipientId,
      channelId: item.channelId,
      sequenceNumber: item.sequenceNumber,
      type: item.type,
      timeInTransitMs: Date.now() - item.createdAt,
      encryptedLength: (item.encryptedPayload || '').length,
      expiresInSeconds: Math.max(0, Math.floor((item.expiresAt - Date.now()) / 1000))
    }))
  });
}
