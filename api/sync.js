// Vercel Serverless Function: Sequence-Based Catchup Sync
// Used when PC2 reconnects after being offline for days or weeks.

let ephemeralQueue = global._zerocloud_queue || [];
global._zerocloud_queue = ephemeralQueue;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-Client-ID');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
  }

  try {
    const { lastSyncSeq = '0', clientId, channelId } = req.query;
    const sinceSeq = Number(lastSyncSeq);

    ephemeralQueue = global._zerocloud_queue || [];

    // Filter pending messages that happened after lastSyncSeq
    const missedEvents = ephemeralQueue
      .filter(item => item.sequenceNumber > sinceSeq && item.senderId !== clientId && (item.recipientId === 'all' || item.recipientId === clientId || item.channelId === channelId))
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);

    return res.status(200).json({
      success: true,
      checkpoint: sinceSeq,
      newEventsCount: missedEvents.length,
      events: missedEvents,
      highestSeq: missedEvents.length > 0 ? missedEvents[missedEvents.length - 1].sequenceNumber : sinceSeq,
      serverTime: Date.now()
    });
  } catch (err) {
    console.error('Sync error:', err);
    return res.status(500).json({ error: 'Failed to perform sequence sync' });
  }
}
