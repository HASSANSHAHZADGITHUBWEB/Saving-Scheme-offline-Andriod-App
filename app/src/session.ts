import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import * as Crypto from 'expo-crypto';
import { API, SESSION_KEY, TIMEOUT_MS } from './config/config';
import { one, getMeta, setMeta } from './db';

export type Session = { token: string | null; pwHash: string; loginId: string;
  user: { id: any; name: string; cnic: string; role: 'IC' | 'ASPC'; email?: string; contract_end_date?: string | null } };

const sha = (s: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, s);
export async function getSession(): Promise<Session | null> {
  const r = await SecureStore.getItemAsync(SESSION_KEY); return r ? JSON.parse(r) : null;
}
export const clearSession = () => SecureStore.deleteItemAsync(SESSION_KEY);

export async function login(loginId: string, password: string, role: 'IC' | 'ASPC'): Promise<Session> {
  const id = loginId.trim().toLowerCase(); const pwHash = await sha(password);
  try {
    const ctl = new AbortController(); setTimeout(() => ctl.abort(), TIMEOUT_MS);
    const res = await fetch(API.LOGIN, { method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: id, login_id: id, password, role }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(d.message || 'Wrong login ID or password'), { code: res.status });
    const u = d.user || d.data?.user || d;
    const s: Session = { token: d.token || d.data?.token, pwHash, loginId: id,
      user: { id: u.id, name: u.name || u.aspc_name, cnic: u.cnic || u.aspc_cnic, role, email: u.email, contract_end_date: u.contract_end_date ?? null } };
    await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(s)); return s;
  } catch (e: any) {
    if (e.code) throw e;                                   // server answered: real auth failure
    const cached = await getSession();                      // no network: offline re-entry
    if (cached && cached.loginId === id && cached.pwHash === pwHash && cached.user.role === role) {
      const c = checkContract(cached); if (!c.ok) throw new Error(c.message);
      return cached;
    }
    if (role === 'ASPC') {                                  // ASPC created offline on this device by an IC
      const u = one(`SELECT * FROM users WHERE lower(login_id)=? AND password=? AND role='ASPC'`, [id, password]);
      if (u) { const s: Session = { token: null, pwHash, loginId: id,
        user: { id: u.server_id ?? u.local_id, name: u.aspc_name, cnic: u.aspc_cnic, role, contract_end_date: u.contract_end_date } };
        const c = checkContract(s); if (!c.ok) throw new Error(c.message);
        await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(s)); return s; }
    }
    throw new Error('No internet. Log in online once on this device first.');
  }
}

// Contract guard that also works offline. A phone clock set backwards is detected.
export function checkContract(s: Session): { ok: boolean; daysLeft: number | null; message?: string } {
  const nowMs = Date.now(); const last = Number(getMeta('last_seen') || 0);
  if (last && nowMs < last - 86400000) return { ok: false, daysLeft: null, message: 'Phone date/time looks wrong. Turn on automatic date & time.' };
  setMeta('last_seen', String(Math.max(last, nowMs)));
  const end = s.user.contract_end_date; if (!end) return { ok: true, daysLeft: null };
  const d = Math.ceil((new Date(end + 'T23:59:59').getTime() - nowMs) / 86400000);
  return d < 0 ? { ok: false, daysLeft: d, message: `Your contract ended on ${end}. Contact your IC / SSPA.` } : { ok: true, daysLeft: d };
}

// GPS works without internet (satellite fix) but Location must be switched ON in the phone.
export async function getGps() {
  const p = await Location.requestForegroundPermissionsAsync();
  if (p.status !== 'granted') throw new Error('Location permission is required.');
  if (!(await Location.hasServicesEnabledAsync())) throw new Error('Turn ON phone Location (GPS). Internet is not needed.');
  try {
    const l: any = await Promise.race([Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 25000))]);
    return { latitude: l.coords.latitude as number, longitude: l.coords.longitude as number };
  } catch {
    const l = await Location.getLastKnownPositionAsync();
    if (!l) throw new Error('No GPS fix yet. Go outside or near a window and tap Retry GPS.');
    return { latitude: l.coords.latitude, longitude: l.coords.longitude };
  }
}
