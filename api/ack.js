// Vercel Serverless Function: Ephemeral Acknowledgment & Purge Handler
// Core Rule: Once a recipient acknowledges receipt, the message payload is permanently destroyed from cloud transit.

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
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-Client-ID');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  try {
    const { messageIds, clientId } = req.body;

    if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
      return res.status(400).json({ error: 'messageIds array is required' });
    }

    // Refresh reference
    ephemeralQueue = global._zerocloud_queue || [];

    const initialLength = ephemeralQueue.length;
    
    // Purge the acknowledged messages from memory
    ephemeralQueue = ephemeralQueue.filter(item => !messageIds.includes(item.id));
    global._zerocloud_queue = ephemeralQueue;

    const purgedCount = initialLength - ephemeralQueue.length;
    stats.totalPurged += purgedCount;
    stats.currentQueueSize = ephemeralQueue.length;
    global._zerocloud_stats = stats;

    return res.status(200).json({
      success: true,
      message: `Successfully purged ${purgedCount} ephemeral item(s) from cloud memory.`,
      purgedCount,
      remainingInCloud: ephemeralQueue.length,
      clientId: clientId || 'anonymous',
      purgedAt: Date.now(),
      cloudStorageRetainedBytes: ephemeralQueue.reduce((acc, curr) => acc + JSON.stringify(curr).length, 0)
    });
  } catch (err) {
    console.error('ACK purge error:', err);
    return res.status(500).json({ error: 'Failed to process message purge' });
  }
}
