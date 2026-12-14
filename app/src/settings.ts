import { getMeta, setMeta } from './db';
export type Pref = 'back' | 'forward' | 'autosync';
export const getPref = (k: Pref): boolean => (getMeta('pref_' + k) ?? '1') === '1';
export const setPref = (k: Pref, v: boolean) => setMeta('pref_' + k, v ? '1' : '0');
