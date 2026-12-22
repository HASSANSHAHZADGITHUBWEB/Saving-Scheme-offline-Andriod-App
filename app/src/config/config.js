import * as SecureStore from 'expo-secure-store';

export const SESSION_KEY = 'session';

// Testing ke liye local Flask HTTP IP use karein (https:// na likhein jab tak SSL na ho),
// ya PythonAnywhere / production HTTPS URL set karein.
export const BASE_URL = 'http://192.168.1.62:5000';

const u = (path) => BASE_URL.replace(/\/$/, '') + path;

export const API = {
  // Normal / Production APIs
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

  // Testing /api1/... routes (print JSON on server_test.py)
  TEST_HEALTH: u('/api1/health'),
  TEST_LOGIN: u('/api1/auth/login'),
  TEST_SYNC_ATTENDANCE: u('/api1/sync/attendance'),
  TEST_SYNC_BENEFICIARIES: u('/api1/sync/beneficiaries'),
};

export const apiUrl = u;
export const TIMEOUT_MS = 20000;
export const MAX_RETRIES = 5;

function extractToken(raw) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') return parsed;
    return parsed?.token ?? parsed?.data?.token ?? parsed?.access_token ?? null;
  } catch {
    return raw;
  }
}

// Shared fetch wrapper: JWT injection, timeout, error codes.
async function call(method, url, body) {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  const token = extractToken(raw);
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method,
      signal: ctl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const e = new Error(data.message || data.error || `HTTP ${res.status}`);
      e.code = res.status;
      e.data = data;
      throw e;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export const apiPost = (url, body) => call('POST', url, body);
export const apiGet = (url) => call('GET', url);
export const apiPut = (url, body) => call('PUT', url, body);
export const apiDelete = (url, body) => call('DELETE', url, body);