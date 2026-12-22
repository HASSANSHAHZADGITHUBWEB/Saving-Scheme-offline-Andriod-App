export type ExtraFieldKey = 'a1' | 'a2' | 'a3' | 'a4' | 'a5';

export interface ExtraFieldsForm {
  a1: string; // Optional integer
  a2: string; // Optional integer
  a3: string; // Optional text
  a4: string; // Optional text
  a5: string; // Optional attachment / media reference
}

export interface ExtraFieldsPayload {
  a1: number | null;
  a2: number | null;
  a3: string | null;
  a4: string | null;
  a5: string | null;
}

export interface ExtraFieldsVisibility {
  a1?: boolean;
  a2?: boolean;
  a3?: boolean;
  a4?: boolean;
  a5?: boolean;
}

export const EXTRA_FIELD_KEYS: ExtraFieldKey[] = ['a1', 'a2', 'a3', 'a4', 'a5'];

export const createEmptyExtraFields = (): ExtraFieldsForm => ({
  a1: '',
  a2: '',
  a3: '',
  a4: '',
  a5: '',
});

// Strips control characters and trims; returns null when empty so unused values never become "" or dummy text.
export function sanitizeOptionalText(value: unknown, maxLength = 250): string | null {
  if (value === null || value === undefined) return null;
  const cleaned = String(value)
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLength);
}

// Parses optional integer strings; returns null when blank or invalid rather than 0.
export function parseOptionalInteger(value: unknown): number | null {
  if (value === null || value === undefined || typeof value === 'boolean') return null;
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value : null;
  }
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  if (!/^-?\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

export function validateExtraFields(
  input?: Partial<ExtraFieldsForm> | null,
  visible: ExtraFieldsVisibility = {}
): Record<string, string> {
  const errors: Record<string, string> = {};
  const data = input ?? {};

  const checkInt = (key: 'a1' | 'a2') => {
    if (visible[key] === false) return;
    const raw = String(data[key] ?? '').trim();
    if (!raw) return;
    if (!/^-?\d+$/.test(raw) || !Number.isSafeInteger(Number(raw))) {
      errors[key] = 'Must be a valid whole number or left blank';
    }
  };

  const checkText = (key: 'a3' | 'a4', maxLen: number) => {
    if (visible[key] === false) return;
    const raw = String(data[key] ?? '').trim();
    if (!raw) return;
    if (raw.length > maxLen) {
      errors[key] = `Must be ${maxLen} characters or fewer`;
    }
  };

  checkInt('a1');
  checkInt('a2');
  checkText('a3', 200);
  checkText('a4', 200);

  if (visible.a5 !== false) {
    const rawA5 = String(data.a5 ?? '').trim();
    if (rawA5.length > 400) {
      errors.a5 = 'Attachment reference is too long';
    }
  }

  return errors;
}

// Produces canonical NULL-safe values for SQLite storage, hashing, and sync payloads.
export function normalizeExtraFields(
  input?: Partial<ExtraFieldsForm> | null,
  visible: ExtraFieldsVisibility = {}
): ExtraFieldsPayload {
  const data = input ?? {};

  return {
    a1: visible.a1 === false ? null : parseOptionalInteger(data.a1),
    a2: visible.a2 === false ? null : parseOptionalInteger(data.a2),
    a3: visible.a3 === false ? null : sanitizeOptionalText(data.a3, 200),
    a4: visible.a4 === false ? null : sanitizeOptionalText(data.a4, 200),
    a5: visible.a5 === false ? null : sanitizeOptionalText(data.a5, 400),
  };
}

export function hydrateExtraFields(record?: Partial<Record<ExtraFieldKey, unknown>> | null): ExtraFieldsForm {
  const fmtInt = (v: unknown) => (v === null || v === undefined || v === '' ? '' : String(v));
  const fmtStr = (v: unknown) => (v === null || v === undefined ? '' : String(v));

  return {
    a1: fmtInt(record?.a1),
    a2: fmtInt(record?.a2),
    a3: fmtStr(record?.a3),
    a4: fmtStr(record?.a4),
    a5: fmtStr(record?.a5),
  };
}