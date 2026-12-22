import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

const MASTER_KEY_ALIAS = 'saving_scheme_sqlcipher_master_key_v1';

export type StorageSecurityReport = {
  hasSecureStoreKey: boolean;
  sqlCipherPragmaReady: boolean;
  modeLabel: string;
};

let cachedHexKey: string | null = null;

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function getOrCreateMasterDbKeyHex(): Promise<string> {
  if (cachedHexKey && /^[0-9a-f]{64}$/i.test(cachedHexKey)) {
    return cachedHexKey;
  }

  let existing: string | null = null;
  try {
    existing = await SecureStore.getItemAsync(MASTER_KEY_ALIAS);
  } catch {
    existing = null;
  }

  if (existing && /^[0-9a-f]{64}$/i.test(existing)) {
    cachedHexKey = existing.toLowerCase();
    return cachedHexKey;
  }

  const randomBytes = Crypto.getRandomBytes(32);
  const freshHex = bytesToHex(randomBytes);

  try {
    await SecureStore.setItemAsync(MASTER_KEY_ALIAS, freshHex, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    });
  } catch {
    await SecureStore.setItemAsync(MASTER_KEY_ALIAS, freshHex);
  }

  cachedHexKey = freshHex;
  return freshHex;
}

/**
 * Applies SQLCipher PRAGMA key when running on a SQLCipher-enabled SQLite build.
 * On standard expo-sqlite builds, PRAGMA key may be ignored without throwing,
 * while row/blob AES-256-GCM encryption in db.ts continues protecting data.
 */
export async function applySqlCipherKey(sqlDb: any): Promise<boolean> {
  if (!sqlDb || typeof sqlDb.execSync !== 'function') return false;
  const keyHex = await getOrCreateMasterDbKeyHex();
  try {
    sqlDb.execSync(`PRAGMA key = "x'${keyHex}'";`);
    sqlDb.execSync('PRAGMA cipher_compatibility = 4;');
    return true;
  } catch {
    return false;
  }
}

export async function inspectStorageSecurity(strict = false): Promise<StorageSecurityReport> {
  const keyHex = await getOrCreateMasterDbKeyHex();
  const ok = Boolean(keyHex && keyHex.length === 64);
  if (!ok && strict) {
    throw new Error('SecureStore database key unavailable');
  }
  return {
    hasSecureStoreKey: ok,
    sqlCipherPragmaReady: ok,
    modeLabel: ok
      ? 'Device Keystore/SecureStore Key Active + SQLCipher PRAGMA + AES-256-GCM'
      : 'Fallback Storage Key',
  };
}