import * as FS from 'expo-file-system/legacy';
import { API, MAX_RETRIES, apiPost } from './config/config';
import { db, all, one } from './db';
import { getSession } from './session';
import { HASH_FIELDS, canonical } from './fields';

let running = false;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sid = (d: any) => d?.id ?? d?.data?.id ?? d?.server_id ?? null;
const pick = (r: any, keys: string[]) => keys.reduce((o: any, k) => ((o[k] = r[k]), o), {});

// what is sent for each table (local-only columns never leave the phone)
const payload: any = {
  users: (r: any) => pick(r, ['local_id', 'aspc_name', 'aspc_cnic', 'date', 'date_of_start', 'contract_end_date', 'login_id', 'password']),
  aspc_attendance: (r: any) => pick(r, ['local_id', 'date', 'latitude', 'longitude', 'village', 'uc', 'tehsil', 'start_time', 'form_start_time', 'form_end_time', 'device_info']),
  beneficiaries: (r: any) => ({ ...canonical(r.local_id, r), ...pick(r, ['form_start_time', 'form_end_time', 'device_info']) }),
};

async function pushJson(table: string, url: string, where = '1=1') {
  for (const r of all(`SELECT * FROM ${table} WHERE sync_status != 'SYNCED' AND ${where}`)) {
    try {
      const d = await apiPost(url, payload[table](r));
      db.runSync(`UPDATE ${table} SET sync_status='SYNCED', sync_error=NULL, server_id=? WHERE local_id=?`, [sid(d), r.local_id]);
      if (table === 'beneficiaries') {
        // integrity check: the server must have computed the same SHA-256 as the phone
        const bad = d?.record_hash && r.record_hash && d.record_hash !== r.record_hash;
        db.runSync(`UPDATE beneficiaries SET certificate_no=?, server_version=?, sync_error=? WHERE local_id=?`,
          [d?.certificate_no ?? null, d?.version ?? 1, bad ? 'HASH_MISMATCH' : null, r.local_id]);
      }
    } catch (e: any) {
      db.runSync(`UPDATE ${table} SET sync_status='FAILED', sync_error=? WHERE local_id=?`, [String(e.message || e).slice(0, 200), r.local_id]);
      if (e.code === 401 || e.data?.code === 'CONTRACT_ENDED') throw e;     // stop everything
    }
  }
}

async function pushMedia() {
  const s = await getSession();
  for (const m of all(`SELECT * FROM media_sync_queue WHERE sync_status != 'SYNCED' AND retry_count < ?`, [MAX_RETRIES])) {
    const b = one('SELECT server_id, sync_status FROM beneficiaries WHERE local_id=?', [m.beneficiary_local_id]);
    if (!b || b.sync_status !== 'SYNCED') continue;          // media only after its record is on the server
    try {
      const info = await FS.getInfoAsync(m.file_uri);
      if (!info.exists) throw new Error('File missing');
      const r = await FS.uploadAsync(API.UPLOAD_MEDIA, m.file_uri, { httpMethod: 'POST',
        uploadType: FS.FileSystemUploadType.MULTIPART, fieldName: 'file', mimeType: m.media_type === 'SAVING_VIDEO' ? 'video/mp4' : 'image/jpeg',
        headers: s?.token ? { Authorization: `Bearer ${s.token}` } : {},
        parameters: { beneficiary_local_id: m.beneficiary_local_id, beneficiary_server_id: String(b.server_id ?? ''), media_type: m.media_type,
          file_name: m.file_name || '', metadata: m.meta || '{}' } });
      if (r.status !== 200 && r.status !== 201) throw new Error(`HTTP ${r.status}`);
      let url = null; try { url = JSON.parse(r.body)?.url ?? null; } catch {}
      db.runSync(`UPDATE media_sync_queue SET sync_status='SYNCED', sync_error=NULL, remote_url=? WHERE id=?`, [url, m.id]);
    } catch (e: any) {
      db.runSync(`UPDATE media_sync_queue SET sync_status='FAILED', sync_error=?, retry_count=retry_count+1 WHERE id=?`, [String(e.message || e).slice(0, 200), m.id]);
      await sleep(500 * 2 ** m.retry_count);                  // backoff
    }
  }
}

export async function syncAll(): Promise<boolean> {
  if (running) return false; running = true;
  try {
    await pushJson('users', API.SYNC_ASPC, `role='ASPC'`);   // Phase 1: records
    await pushJson('aspc_attendance', API.SYNC_ATTENDANCE);
    await pushJson('beneficiaries', API.SYNC_BENEFICIARIES);
    await pushMedia();                                       // Phase 2: photos + videos
    return true;
  } catch { return false; } finally { running = false; }
}
export const retryFailed = async () => {
  for (const t of ['users', 'aspc_attendance', 'beneficiaries']) db.runSync(`UPDATE ${t} SET sync_status='PENDING' WHERE sync_status='FAILED'`);
  db.runSync(`UPDATE media_sync_queue SET sync_status='PENDING', retry_count=0 WHERE sync_status='FAILED'`);
  return syncAll();
};
