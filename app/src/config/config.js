// >>> The ONLY place you type the backend address. Every endpoint below is built from it. <<<
export const BASE_URL = 'https://ajmalkhan321.pythonanywhere.com/';

const u = (path) => BASE_URL.replace(/\/$/, '') + path;
export const API = {
  LOGIN: u('/api/auth/login'),
  IC_REGISTER_ASPC: u('/api/ic/register-aspc'),
  ASPC_ATTENDANCE: u('/api/aspc/attendance'),
  SYNC_ASPC: u('/api/sync/aspc'),
  SYNC_ATTENDANCE: u('/api/sync/attendance'),
  SYNC_BENEFICIARIES: u('/api/sync/beneficiaries'),
  UPLOAD_MEDIA: u('/api/sync/media'),
  BENEFICIARIES: u('/api/beneficiaries'),
  CERT_VERIFY: u('/api/certificates/verify'),
  SETTINGS: u('/api/settings'),
};
export const apiUrl = u;
export const TIMEOUT_MS = 20000;
export const MAX_RETRIES = 5;

import * as SecureStore from 'expo-secure-store';
export const SESSION_KEY = 'session';

// Shared fetch wrapper: JWT injection, timeout, error codes.
async function call(method, url, body) {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  const token = raw ? JSON.parse(raw).token : null;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method, signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.message || `HTTP ${res.status}`); e.code = res.status; e.data = data; throw e; }
    return data;
  } finally { clearTimeout(timer); }
}
export const apiPost = (url, body) => call('POST', url, body);
export const apiGet = (url) => call('GET', url);
export const apiPut = (url, body) => call('PUT', url, body);
export const apiDelete = (url, body) => call('DELETE', url, body);
