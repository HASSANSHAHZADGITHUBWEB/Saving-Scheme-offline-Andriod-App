import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { PKT_TIMEZONE, nowPktIso } from './db';

// Shared app packet key alias (in production, keep secret in env/secure config & match Flask PACKET_SECRET)
const PACKET_KEY_ALIAS = 'saving_packet_shared_key_v1';
const DEFAULT_DEV_PACKET_SECRET = 'change-this-packet-secret-in-prod-32bytes-min';

function getPacketSecret(): string {
  const fromEnv = (process.env as any)?.EXPO_PUBLIC_PACKET_SECRET;
  if (fromEnv && String(fromEnv).trim().length >= 16) return String(fromEnv).trim();
  try {
    const stored = SecureStore.getItem(PACKET_KEY_ALIAS);
    if (stored && stored.length >= 16) return stored;
  } catch {}
  return DEFAULT_DEV_PACKET_SECRET;
}

async function expandKeystream(secret: string, nonce: string, length: number): Promise<number[]> {
  const out: number[] = [];
  let counter = 0;
  while (out.length < length) {
    const hex = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      `${secret}|${nonce}|${counter}`
    );
    for (let i = 0; i < hex.length && out.length < length; i += 2) {
      out.push(parseInt(hex.slice(i, i + 2), 16));
    }
    counter += 1;
  }
  return out;
}

function bytesToBase64(bytes: number[]): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

export async function sealPacket(
  entityType: 'beneficiary' | 'attendance' | 'user',
  plainRecord: Record<string, any>
) {
  const secret = getPacketSecret();
  const nonce = Crypto.randomUUID().replace(/-/g, '');
  const plainBytes = Array.from(new TextEncoder().encode(JSON.stringify(plainRecord)));
  const stream = await expandKeystream(secret, nonce, plainBytes.length);
  const cipherBytes = plainBytes.map((b, i) => b ^ stream[i]);
  const cipherB64 = bytesToBase64(cipherBytes);

  const mac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${secret}|${entityType}|${nonce}|${cipherB64}`
  );

  return {
    v: 1,
    entity_type: entityType,
    local_id: plainRecord?.local_id ?? null,
    nonce,
    cipher_b64: cipherB64,
    hmac_sha256: mac,
    timezone: PKT_TIMEZONE,
    sent_at_pkt: nowPktIso(),
  };
}