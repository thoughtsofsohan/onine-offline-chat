// Automated verification script for Upstash KV and Neon DB direct integrations
import { Redis } from '@upstash/redis';

const redis = new Redis({
  url: 'https://measured-lioness-74012.upstash.io',
  token: 'gQAAAAAAASEcAAIgcDE0NTY3Yzg0MmI1ZTY0Yzk3OTg1YjE4M2JkMjdiM2QyMg',
});

async function runTests() {
  console.log('--- 1. Testing Upstash KV Redis ---');
  try {
    const testMsgId = `test_msg_${Date.now()}`;
    const testPacket = {
      id: testMsgId,
      senderId: 'alice_pc1',
      recipientId: 'bob_pc2',
      channelId: 'general',
      encryptedPayload: 'U2FsdGVkX1+TestCiphertext123456789==',
      iv: '0102030405060708090a0b0c',
      sequenceNumber: 1005,
      type: 'MESSAGE',
      timestamp: Date.now()
    };

    // 1. Dispatch
    await redis.set(`zerocloud:msg:${testMsgId}`, JSON.stringify(testPacket), { ex: 3600 });
    await redis.rpush('zerocloud:queue:general', testMsgId);
    console.log('✅ Dispatch to Upstash KV succeeded!');

    // 2. Fetch pending
    const ids = await redis.lrange('zerocloud:queue:general', 0, -1);
    console.log(`✅ Fetched queue from Upstash KV. Item count: ${ids.length}`);

    // 3. ACK & Purge
    await redis.del(`zerocloud:msg:${testMsgId}`);
    await redis.lrem('zerocloud:queue:general', 0, testMsgId);
    const checkDeleted = await redis.get(`zerocloud:msg:${testMsgId}`);
    if (checkDeleted === null) {
      console.log('✅ ACK Purge verified: 0 bytes retained in Upstash KV after delivery!');
    }
  } catch (err) {
    console.error('❌ Upstash KV test failed:', err);
  }

  console.log('\n--- 2. Seeding & Querying Neon Postgres Identity Registry ---');
  try {
    const cleanHost = 'ep-twilight-poetry-avwlkbr9.c-11.us-east-1.aws.neon.tech';
    const user = 'neondb_owner';
    const password = 'npg_F75dXDnSwGuH';
    const database = 'neondb';

    const queries = [
      "INSERT INTO Users (id, public_key) VALUES ('alice_pc1', 'ed25519_pk_7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c') ON CONFLICT (id) DO UPDATE SET public_key = EXCLUDED.public_key;",
      "INSERT INTO Users (id, public_key) VALUES ('bob_pc2', 'ed25519_pk_9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d') ON CONFLICT (id) DO UPDATE SET public_key = EXCLUDED.public_key;",
      "INSERT INTO DeviceKeys (device_id, user_id, public_key) VALUES ('alice_pc1', 'alice_pc1', 'curve25519_spk_112233445566778899aabbccddeeff00') ON CONFLICT (device_id) DO UPDATE SET public_key = EXCLUDED.public_key;",
      "INSERT INTO DeviceKeys (device_id, user_id, public_key) VALUES ('bob_pc2', 'bob_pc2', 'curve25519_spk_998877665544332211ffeeddccbbaa00') ON CONFLICT (device_id) DO UPDATE SET public_key = EXCLUDED.public_key;"
    ];

    for (const q of queries) {
      await fetch(`https://${cleanHost}/sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Neon-Connection-String': `postgresql://${user}:${password}@${cleanHost}/${database}?sslmode=require`
        },
        body: JSON.stringify({ query: q })
      });
    }

    const checkUsers = await fetch(`https://${cleanHost}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': `postgresql://${user}:${password}@${cleanHost}/${database}?sslmode=require`
      },
      body: JSON.stringify({ query: 'SELECT * FROM Users;' })
    });
    const usersData = await checkUsers.json();
    console.log('✅ Neon Users Table in Cloud:', usersData.rows);

    const checkKeys = await fetch(`https://${cleanHost}/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': `postgresql://${user}:${password}@${cleanHost}/${database}?sslmode=require`
      },
      body: JSON.stringify({ query: 'SELECT * FROM DeviceKeys;' })
    });
    const keysData = await checkKeys.json();
    console.log('✅ Neon DeviceKeys Table in Cloud:', keysData.rows);
  } catch (err) {
    console.error('❌ Neon Postgres test warning:', err);
  }
}

runTests();
