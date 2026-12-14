import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Btn, Field, Footer, Screen } from '../src/ui';
import { clearDraft, insert, loadDraft, one, saveDraft, today } from '../src/db';
import { getSession } from '../src/session';
import { syncAll } from '../src/sync';

const iso = /^\d{4}-\d{2}-\d{2}$/;
export default function AddAspc() {
  const r = useRouter(); const [ic, setIc] = useState<any>(null); const [ready, setReady] = useState(false);
  const [f, setF] = useState<any>({ aspc_name: '', aspc_cnic: '', date: today(), date_of_start: today(), contract_end_date: '', login_id: '', password: '' });
  const [err, setErr] = useState<any>({}); const set = (k: string) => (v: string) => setF((o: any) => ({ ...o, [k]: v }));
  useEffect(() => { (async () => { const s = await getSession(); setIc(s?.user);
    const d = loadDraft('aspc_draft'); setF(d ?? ((o: any) => ({ ...o, contract_end_date: s?.user.contract_end_date ?? '' }))); setReady(true); })(); }, []);
  useEffect(() => { if (!ready) return; const t = setTimeout(() => saveDraft('aspc_draft', f), 400); return () => clearTimeout(t); }, [f, ready]);
  const save = async () => {
    const e: any = {}; const end = ic?.contract_end_date;
    if (f.aspc_name.trim().length < 3) e.aspc_name = 'Enter full name';
    if (f.aspc_cnic.replace(/\D/g, '').length !== 13) e.aspc_cnic = 'CNIC must be 13 digits';
    if (!iso.test(f.date_of_start)) e.date_of_start = 'Use YYYY-MM-DD';
    if (!iso.test(f.contract_end_date)) e.contract_end_date = 'Use YYYY-MM-DD';
    else if (iso.test(f.date_of_start) && f.contract_end_date <= f.date_of_start) e.contract_end_date = 'Must be after the start date';
    else if (end && f.contract_end_date > end) e.contract_end_date = `Cannot be after your own contract end (${end})`;
    if (f.login_id.trim().length < 3) e.login_id = 'Enter a login ID';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) e.password = 'At least 8 characters with letters and numbers';
    if (one(`SELECT 1 x FROM users WHERE lower(login_id)=? AND role='ASPC'`, [f.login_id.trim().toLowerCase()])) e.login_id = 'Login ID already used';
    if (one(`SELECT 1 x FROM users WHERE aspc_cnic=? AND role='ASPC'`, [f.aspc_cnic.replace(/\D/g, '')])) e.aspc_cnic = 'This CNIC is already registered';
    setErr(e); if (Object.keys(e).length) return;
    insert('users', { ...f, aspc_name: f.aspc_name.trim(), login_id: f.login_id.trim().toLowerCase(), aspc_cnic: f.aspc_cnic.replace(/\D/g, ''), assigned_ic_id: String(ic?.id ?? ''), role: 'ASPC' });
    clearDraft('aspc_draft'); syncAll(); Alert.alert('Saved', 'ASPC saved. It will sync when internet is available.', [{ text: 'OK', onPress: () => r.back() }]);
  };
  return (
    <Screen title="Add ASPC trainer" sub="Saved on this phone first · draft is kept automatically" onForward={save}
      footer={<Footer><Btn title="Save ASPC" icon="checkmark" onPress={save} /></Footer>}>
      <Field label="ASPC name" value={f.aspc_name} onChangeText={set('aspc_name')} error={err.aspc_name} />
      <Field label="ASPC CNIC" value={f.aspc_cnic} onChangeText={set('aspc_cnic')} keyboardType="number-pad" maxLength={15} placeholder="XXXXX-XXXXXXX-X" error={err.aspc_cnic} />
      <Field label="Date" value={f.date} locked />
      <Field label="Assigned IC" value={ic?.name ?? ''} locked />
      <Field label="Date of start (YYYY-MM-DD)" value={f.date_of_start} onChangeText={set('date_of_start')} error={err.date_of_start} />
      <Field label="Contract end date (YYYY-MM-DD)" value={f.contract_end_date} onChangeText={set('contract_end_date')} error={err.contract_end_date} />
      <Field label="Login ID" value={f.login_id} onChangeText={set('login_id')} autoCapitalize="none" error={err.login_id} />
      <Field label="Password" value={f.password} onChangeText={set('password')} secureTextEntry error={err.password} />
    </Screen>
  );
}
