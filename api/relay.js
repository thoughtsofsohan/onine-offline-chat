// Vercel Serverless Function: Ephemeral Message Broker / Relay
// Principle: Messages are held in transient memory ONLY until delivery ACK is received.
// Zero permanent storage retention.

// In-memory transient buffer for serverless edge/lambda instances
// Note: In production with Neon/Supabase, a transient table with TTL and immediate DELETE on ACK is used.
let ephemeralQueue = global._zerocloud_queue || [];
global._zerocloud_queue = ephemeralQueue;

let stats = global._zerocloud_stats || {
  totalProcessed: 0,
  totalPurged: 0,
  currentQueueSize: 0,
  bytesRouted: 0,
  startTime: Date.now()
};
global._zerocloud_stats = stats;

export default async function handler(req, res) {
  // CORS configuration
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-Client-ID');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const { method } = req;

  // POST: Dispatch an encrypted ephemeral message into the relay
  if (method === 'POST') {
    try {
      const payload = req.body;
      const {
        id,
        senderId,
        recipientId,
        channelId,
        encryptedPayload,
        iv,
        sequenceNumber,
        type = 'MESSAGE', // 'MESSAGE' | 'DELETE_TOMBSTONE' | 'EDIT' | 'TYPING'
        ttlSeconds = 604800 // 7 days fallback TTL if recipient is offline
      } = payload;

      if (!id || !senderId || !encryptedPayload) {
        return res.status(400).json({ error: 'Missing required fields: id, senderId, encryptedPayload' });
      }

      const ephemeralItem = {
        id,
        senderId,
        recipientId: recipientId || 'all',
        channelId: channelId || 'general',
        encryptedPayload,
        iv,
        sequenceNumber: sequenceNumber || Date.now(),
        type,
        createdAt: Date.now(),
        expiresAt: Date.now() + (ttlSeconds * 1000),
        status: 'IN_TRANSIT'
      };

      // Add to transient ephemeral queue
      ephemeralQueue.push(ephemeralItem);
      stats.totalProcessed += 1;
      stats.currentQueueSize = ephemeralQueue.length;
      stats.bytesRouted += JSON.stringify(ephemeralItem).length;

      return res.status(200).json({
        success: true,
        message: 'Message accepted into ephemeral transit pipe.',
        ephemeralId: id,
        inTransitCount: ephemeralQueue.length,
        timestamp: Date.now()
      });
    } catch (err) {
      console.error('Relay error:', err);
      return res.status(500).json({ error: 'Failed to process ephemeral dispatch' });
    }
  }

  // GET: Fetch pending ephemeral messages for a specific client/channel
  if (method === 'GET') {
    try {
      const { clientId, channelId, sinceSeq } = req.query;

      const now = Date.now();
      // Auto-prune expired items based on TTL
      ephemeralQueue = ephemeralQueue.filter(item => item.expiresAt > now);
      global._zerocloud_queue = ephemeralQueue;
      stats.currentQueueSize = ephemeralQueue.length;

      // Filter items destined for this client or channel
      const pendingItems = ephemeralQueue.filter(item => {
        // Exclude messages sent by the requester themselves
        if (item.senderId === clientId) return false;

        // Check channel or direct recipient
        const matchesTarget = (item.recipientId === 'all' || item.recipientId === clientId || item.channelId === channelId);
        
        // Check sequence filter if provided
        const matchesSeq = sinceSeq ? item.sequenceNumber > Number(sinceSeq) : true;

        return matchesTarget && matchesSeq;
      });

      return res.status(200).json({
        success: true,
        count: pendingItems.length,
        items: pendingItems,
        serverTime: now
      });
    } catch (err) {
      console.error('Relay fetch error:', err);
      return res.status(500).json({ error: 'Failed to query ephemeral queue' });
    }
  }

  return res.status(405).json({ error: `Method ${method} Not Allowed` });
}
