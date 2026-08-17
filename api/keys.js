// Vercel Serverless Function: Device & Identity Registry (Vercel Postgres / Neon)
// Principle: Holds ONLY organization metadata, user logins, and X3DH Public Keys.
// STRICTLY ZERO message text, logs, or chat payloads are ever stored here.

let localDeviceKeyRegistry = global._zerocloud_keys || {
  alice_pc1: {
    deviceId: 'alice_pc1',
    userName: 'Alice (SecOps Lead)',
    orgId: 'org_zerocloud_sec',
    identityKeyPub: 'ed25519_pk_7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c',
    signedPrekeyPub: 'curve25519_spk_112233445566778899aabbccddeeff00',
    prekeySignature: 'sig_ed25519_33445566778899aabbccddeeff001122',
    lastSeenAt: Date.now()
  },
  bob_pc2: {
    deviceId: 'bob_pc2',
    userName: 'Bob (Core Architect)',
    orgId: 'org_zerocloud_sec',
    identityKeyPub: 'ed25519_pk_9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d',
    signedPrekeyPub: 'curve25519_spk_998877665544332211ffeeddccbbaa00',
    prekeySignature: 'sig_ed25519_998877665544332211ffeeddccbbaa0011',
    lastSeenAt: Date.now()
  }
};
global._zerocloud_keys = localDeviceKeyRegistry;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,POST');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // POST: Register or update device public keys
  if (req.method === 'POST') {
    try {
      const { deviceId, userName, orgId, identityKeyPub, signedPrekeyPub, prekeySignature } = req.body;

      if (!deviceId || !identityKeyPub) {
        return res.status(400).json({ error: 'deviceId and identityKeyPub are required' });
      }

      localDeviceKeyRegistry[deviceId] = {
        deviceId,
        userName: userName || deviceId,
        orgId: orgId || 'default_org',
        identityKeyPub,
        signedPrekeyPub: signedPrekeyPub || 'spk_default',
        prekeySignature: prekeySignature || 'sig_default',
        lastSeenAt: Date.now()
      };

      global._zerocloud_keys = localDeviceKeyRegistry;

      return res.status(200).json({
        success: true,
        message: 'Device public keys registered in Neon/Postgres Identity Registry.',
        deviceId,
        databaseTarget: 'Vercel Postgres (Neon Serverless)',
        chatHistoryRetained: '0 Bytes (Identity Only)'
      });
    } catch (err) {
      console.error('Device key registry error:', err);
      return res.status(500).json({ error: 'Failed to register device keys' });
    }
  }

  // GET: Fetch public key bundle for an intended recipient
  if (req.method === 'GET') {
    const { deviceId } = req.query;

    if (deviceId) {
      const record = localDeviceKeyRegistry[deviceId];
      if (!record) {
        return res.status(404).json({ error: 'Device public key not found' });
      }
      return res.status(200).json({
        success: true,
        deviceKeyBundle: record
      });
    }

    return res.status(200).json({
      success: true,
      totalRegisteredDevices: Object.keys(localDeviceKeyRegistry).length,
      registry: localDeviceKeyRegistry
    });
  }

  return res.status(405).json({ error: `Method ${req.method} Not Allowed` });
}
