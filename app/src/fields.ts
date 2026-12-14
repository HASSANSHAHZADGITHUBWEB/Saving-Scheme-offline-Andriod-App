import * as Crypto from 'expo-crypto';

// [key, label, type(t|n|b), showIf]
export const FIELDS: any[] = [
  ['husband_or_guardian_name', 'Husband / guardian name', 't'], ['age', 'Age', 'n'], ['religion', 'Religion', 't'],
  ['occupation', 'Occupation', 't'], ['household_income', 'Household income (PKR)', 'n'],
  ['saving_karti_ha', 'Does she save?', 'b'], ['saving_khud_kar_rahi_hoo', 'Is she saving herself?', 'b'],
  ['saving_relation_if_not_self', 'Who saves for her, and relation?', 't', (f: any) => f.saving_khud_kar_rahi_hoo === 0],
  ['saving_plan_konsa', 'Which saving plan?', 't'], ['avg_saving', 'Average saving (PKR)', 'n'],
  ['has_bank_account', 'Has bank account?', 'b'], ['taken_loan', 'Has taken a loan?', 'b'],
  ['loan_source', 'Loan source', 't', (f: any) => f.taken_loan === 1],
  ['sim_milli_kia_agent_sa', 'Got SIM from agent?', 'b'], ['sim_number', 'SIM number', 't', (f: any) => f.sim_milli_kia_agent_sa === 1],
  ['digital_wallet_no', 'Digital wallet no.', 't'], ['relation_with_digital_wallet_owner', 'Relation with wallet owner', 't'],
  ['village', 'Village', 't'], ['uc', 'UC', 't'], ['tehsil', 'Tehsil', 't'], ['district', 'District', 't'],
];
// must match BENE_FIELDS in the server (this is what the SHA-256 certificate covers)
export const HASH_FIELDS = ['date','bene_name','bene_cnic','phone_no','husband_or_guardian_name','age','religion','occupation',
  'household_income','aspc_name','aspc_cnic','saving_karti_ha','saving_khud_kar_rahi_hoo','saving_relation_if_not_self',
  'saving_plan_konsa','avg_saving','has_bank_account','taken_loan','loan_source','sim_milli_kia_agent_sa','sim_number',
  'digital_wallet_no','relation_with_digital_wallet_owner','village','uc','tehsil','district','longitude','latitude'];
const BOOLS = new Set(['saving_karti_ha', 'saving_khud_kar_rahi_hoo', 'has_bank_account', 'taken_loan', 'sim_milli_kia_agent_sa']);

// Same normalisation as the server, so phone and server compute the same hash.
export function norm(f: string, v: any): string {
  if (v === null || v === undefined || String(v).trim() === '') return '';
  if (f === 'latitude' || f === 'longitude') return Number(v).toFixed(6);
  if (f === 'age') return String(parseInt(String(v), 10));
  if (BOOLS.has(f)) return v === 1 || v === true || v === '1' || v === 'true' || v === 'Yes' ? '1' : v === 0 || v === false || v === '0' || v === 'false' || v === 'No' ? '0' : '';
  return String(v).trim().slice(0, 200);
}
export function canonical(localId: string, rec: any) {
  const o: any = { local_id: localId };
  HASH_FIELDS.forEach((f) => (o[f] = norm(f, rec[f])));
  return Object.keys(o).sort().reduce((a: any, k) => ((a[k] = o[k]), a), {});
}
export const recordHash = (localId: string, rec: any) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, JSON.stringify(canonical(localId, rec)));

// file names: benename_cnic.jpg  /  benename_cnic_vid.mp4
export const slug = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
export const mediaBase = (name: string, cnic: string) => `${slug(name) || 'bene'}_${cnic.replace(/\D/g, '')}`;
