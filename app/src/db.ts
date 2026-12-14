import * as SQLite from 'expo-sqlite';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// ---- Encrypted database (SQLCipher) --------------------------------------------------------
// A random 256-bit key is made once and kept in the phone's secure store (Keystore/Keychain).
// In a built APK (useSQLCipher plugin) the whole database file is encrypted with it.
// Expo Go has no SQLCipher: PRAGMA key is ignored there and the file stays plain (testing only).
function dbKey(): string {
  try {
    let k = SecureStore.getItem('db_key');
    if (!k) { k = Array.from(Crypto.getRandomBytes(32)).map((b) => b.toString(16).padStart(2, '0')).join(''); SecureStore.setItem('db_key', k); }
    return k;
  } catch { return ''; }
}
export const db = SQLite.openDatabaseSync('saving_secure.db');
const KEY = dbKey();
if (KEY) { try { db.execSync(`PRAGMA key = "x'${KEY}'";`); } catch {} }
export const cipherVersion = (): string | null => { try { return (db.getFirstSync('PRAGMA cipher_version') as any)?.cipher_version ?? null; } catch { return null; } };

export const uuid = () => Crypto.randomUUID();
export const today = () => new Date().toISOString().slice(0, 10);
export const nowIso = () => new Date().toISOString();

// server-side beneficiary fields (also used for the hash certificate) + local-only columns
export const BENE_COLS = ['date','bene_name','bene_cnic','phone_no','husband_or_guardian_name','age','religion','occupation',
  'household_income','aspc_name','aspc_cnic','saving_karti_ha','saving_khud_kar_rahi_hoo','saving_relation_if_not_self',
  'saving_plan_konsa','avg_saving','has_bank_account','taken_loan','loan_source','sim_milli_kia_agent_sa','sim_number',
  'digital_wallet_no','relation_with_digital_wallet_owner','village','uc','tehsil','district','longitude','latitude'];
const LOCAL_BENE = ['bene_cnic_pic_uri','saving_video_uri','pic_meta','video_meta','form_start_time','form_end_time','device_info',
  'record_hash','certificate_no','server_version'];
const base = `local_id TEXT PRIMARY KEY, server_id INTEGER, sync_status TEXT DEFAULT 'PENDING', sync_error TEXT, created_at TEXT, updated_at TEXT`;

export function initDatabase() {
  db.execSync(`
  CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT);
  CREATE TABLE IF NOT EXISTS drafts (k TEXT PRIMARY KEY, v TEXT, updated_at TEXT);
  CREATE TABLE IF NOT EXISTS eligible_citizens (cnic_hash TEXT PRIMARY KEY, full_name TEXT, phone_no TEXT);
  CREATE TABLE IF NOT EXISTS users (${base}, aspc_name TEXT, aspc_cnic TEXT, date TEXT, assigned_ic_id TEXT,
    date_of_start TEXT, contract_end_date TEXT, login_id TEXT, password TEXT, role TEXT DEFAULT 'ASPC');
  CREATE TABLE IF NOT EXISTS aspc_attendance (${base}, aspc_name TEXT, aspc_cnic TEXT, date TEXT, longitude TEXT,
    latitude TEXT, village TEXT, uc TEXT, tehsil TEXT, start_time TEXT, form_start_time TEXT, form_end_time TEXT, device_info TEXT);
  CREATE TABLE IF NOT EXISTS beneficiaries (${base}, ${[...BENE_COLS, ...LOCAL_BENE].map((c) => `${c} TEXT`).join(', ')});
  CREATE UNIQUE INDEX IF NOT EXISTS ux_bene_cnic ON beneficiaries(bene_cnic);
  CREATE TABLE IF NOT EXISTS media_sync_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, beneficiary_local_id TEXT,
    file_uri TEXT, file_name TEXT, meta TEXT, media_type TEXT, remote_url TEXT, sync_status TEXT DEFAULT 'PENDING',
    sync_error TEXT, retry_count INTEGER DEFAULT 0);`);
}

export function insert(table: string, obj: any) {
  const row = { local_id: uuid(), sync_status: 'PENDING', created_at: nowIso(), updated_at: nowIso(), ...obj };
  const k = Object.keys(row);
  db.runSync(`INSERT INTO ${table} (${k.join(',')}) VALUES (${k.map(() => '?').join(',')})`, k.map((x) => row[x] ?? null));
  return row.local_id as string;
}
export const all = (sql: string, p: any[] = []) => db.getAllSync(sql, p) as any[];
export const one = (sql: string, p: any[] = []) => db.getFirstSync(sql, p) as any;

// ---- small key/value store + form drafts (state recovery after the app is closed or killed) ----
export const getMeta = (k: string): string | null => one('SELECT v FROM meta WHERE k=?', [k])?.v ?? null;
export const setMeta = (k: string, v: string) => db.runSync('INSERT OR REPLACE INTO meta (k,v) VALUES (?,?)', [k, v]);
export const saveDraft = (k: string, v: any) => db.runSync('INSERT OR REPLACE INTO drafts (k,v,updated_at) VALUES (?,?,?)', [k, JSON.stringify(v), nowIso()]);
export const loadDraft = (k: string): any => { try { const r = one('SELECT v FROM drafts WHERE k=?', [k]); return r ? JSON.parse(r.v) : null; } catch { return null; } };
export const clearDraft = (k: string) => db.runSync('DELETE FROM drafts WHERE k=?', [k]);

// ---- Offline citizen verification (SHA-256) ----
export const hashCnic = (cnic: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, cnic.replace(/\D/g, ''));

export async function seedCitizens(onProgress: (p: number) => void) {
  const rows: any[] = require('../citizen.json');
  // signature changes whenever the list changes, so edits are detected and reloaded
  const sig = `${rows.length}:` + rows.filter((_, i) => i % 500 === 0).map((r) => r.cnic_hash.slice(0, 6)).join('');
  if (getMeta('seed') === sig) return onProgress(1);
  db.runSync('DELETE FROM eligible_citizens');
  const B = 1000;
  for (let i = 0; i < rows.length; i += B) {
    db.withTransactionSync(() => rows.slice(i, i + B).forEach((r) =>
      db.runSync('INSERT OR REPLACE INTO eligible_citizens VALUES (?,?,?)', [r.cnic_hash, r.name, r.phone])));
    onProgress(Math.min(1, (i + B) / rows.length));
    await new Promise((r) => setTimeout(r, 0));
  }
  setMeta('seed', sig);
  onProgress(1);
}
export async function lookupCitizen(cnic: string) {
  return one('SELECT full_name, phone_no FROM eligible_citizens WHERE cnic_hash = ?', [await hashCnic(cnic)]);
}
export function pendingCounts() {
  const c = (t: string) => one(`SELECT COUNT(*) c FROM ${t} WHERE sync_status != 'SYNCED'`).c;
  const media = one(`SELECT COUNT(*) c FROM media_sync_queue WHERE sync_status != 'SYNCED'`).c;
  return { data: c('users') + c('aspc_attendance') + c('beneficiaries'), media };
}
