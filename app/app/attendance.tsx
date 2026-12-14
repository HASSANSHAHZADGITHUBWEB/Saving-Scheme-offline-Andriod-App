import React, { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Btn, Field, Footer, Screen } from '../src/ui';
import { insert, nowIso, one, today } from '../src/db';
import { getGps, getSession } from '../src/session';
import { deviceInfo } from '../src/device';
import { syncAll } from '../src/sync';

export default function Attendance() {
  const r = useRouter(); const [me, setMe] = useState<any>(null); const [gps, setGps] = useState<any>(null); const [gerr, setGerr] = useState('');
  const [f, setF] = useState({ village: '', uc: '', tehsil: '' }); const [err, setErr] = useState<any>({});
  const [formStart] = useState(nowIso);                                   // form start time = when this screen opened
  const [now] = useState(() => new Date().toTimeString().slice(0, 8));
  const locate = () => { setGerr(''); setGps(null); getGps().then(setGps).catch((e) => setGerr(e.message)); };
  useEffect(() => { getSession().then((s) => setMe(s?.user)); locate(); }, []);
  const save = () => {
    const e: any = {}; (Object.keys(f) as (keyof typeof f)[]).forEach((k) => { if (!f[k].trim()) e[k] = 'Required'; });
    if (!gps) e.gps = 'GPS not captured'; setErr(e); if (Object.keys(e).length) return;
    if (one('SELECT 1 x FROM aspc_attendance WHERE aspc_cnic=? AND date=?', [me.cnic, today()])) return Alert.alert('Already marked', 'Attendance for today is done.');
    insert('aspc_attendance', { aspc_name: me.name, aspc_cnic: me.cnic, date: today(), start_time: now, latitude: gps.latitude.toFixed(6), longitude: gps.longitude.toFixed(6),
      ...f, form_start_time: formStart, form_end_time: nowIso(), device_info: deviceInfo() });   // form end time = at submit
    syncAll(); Alert.alert('Attendance saved', 'It will sync when internet is available.', [{ text: 'OK', onPress: () => r.back() }]);
  };
  return (
    <Screen title="Daily attendance" sub="Auto-filled · GPS works offline" onForward={save}
      footer={<Footer><Btn title="Submit attendance" icon="checkmark" onPress={save} /></Footer>}>
      <Field label="Name" value={me?.name} locked /><Field label="CNIC" value={me?.cnic} locked />
      <Field label="Date" value={today()} locked /><Field label="Start time" value={now} locked />
      <Field label="Form start time" value={formStart.replace('T', ' ').slice(0, 19)} locked />
      <Field label="Location" value={gps ? `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}` : gerr || 'Getting GPS…'} locked error={err.gps} />
      {!!gerr && <Btn title="Retry GPS" onPress={locate} bounce={false} />}
      <Field label="Village" value={f.village} onChangeText={(v: string) => setF({ ...f, village: v })} error={err.village} />
      <Field label="UC" value={f.uc} onChangeText={(v: string) => setF({ ...f, uc: v })} error={err.uc} />
      <Field label="Tehsil" value={f.tehsil} onChangeText={(v: string) => setF({ ...f, tehsil: v })} error={err.tehsil} />
    </Screen>
  );
}
