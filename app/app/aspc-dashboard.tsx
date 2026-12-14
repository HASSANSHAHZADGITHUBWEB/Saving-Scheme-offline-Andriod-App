import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Action, NetBadge, Screen, Stat, useOnline } from '../src/ui';
import { ContractCard } from '../src/ContractCard';
import { one, pendingCounts, today } from '../src/db';
import { checkContract, clearSession, getSession } from '../src/session';
import { syncAll } from '../src/sync';
import { C } from '../src/theme';

export default function ASPCDashboard() {
  const r = useRouter(); const on = useOnline();
  const [me, setMe] = useState<any>(null); const [days, setDays] = useState<number | null>(null); const [att, setAtt] = useState(false);
  const [n, setN] = useState(0); const [p, setP] = useState({ data: 0, media: 0 }); const [busy, setBusy] = useState(false);
  const out = async () => { await clearSession(); r.replace('/login'); };
  const load = useCallback(async () => {
    const s = await getSession(); if (!s || s.user.role !== 'ASPC') return r.replace('/login');
    const c = checkContract(s); if (!c.ok) { Alert.alert('Access blocked', c.message); return out(); }
    setMe(s.user); setDays(c.daysLeft); setAtt(!!one('SELECT 1 x FROM aspc_attendance WHERE aspc_cnic=? AND date=?', [s.user.cnic, today()]));
    setN(one('SELECT COUNT(*) c FROM beneficiaries WHERE aspc_cnic=?', [s.user.cnic]).c); setP(pendingCounts());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const sync = async () => { setBusy(true); const ok = await syncAll(); await load(); setBusy(false); Alert.alert('Sync', ok ? 'Sync finished. Check Sync queue for any failed item.' : 'Another sync is running or the server is unreachable.'); };
  return (
    <Screen back={false} gear title={me?.name ?? 'ASPC'} sub={`CNIC ${me?.cnic ?? ''}`} onForward={() => r.push('/register-bene')}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}><NetBadge on={on} />
        <Text onPress={out} style={{ color: C.red, fontWeight: '700' }}>Log out</Text></View>
      <ContractCard end={me?.contract_end_date} days={days} />
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
        <Stat icon={att ? 'checkmark-circle' : 'time'} label="Today's attendance" value={att ? 'Marked' : 'Pending'} />
        <Stat icon="people" label="Beneficiaries" value={n} delay={80} />
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
        <Stat icon="document-text" label="Records to sync" value={p.data} delay={160} />
        <Stat icon="videocam" label="Media to sync" value={p.media} delay={240} />
      </View>
      <Action icon="location" title="Mark daily attendance" sub="Captures GPS and time (works offline)" onPress={() => r.push('/attendance')} delay={300} />
      <Action icon="person-add" title="Register new beneficiary" sub="CNIC check, form, photo, 20s video" onPress={() => r.push('/register-bene')} delay={380} />
      <Action icon="ribbon" title="Record certificates" sub="SHA-256 hash, verify offline, share" onPress={() => r.push('/certificates')} delay={440} />
      <Action icon="list" title="Sync queue" sub="See what is waiting or failed" onPress={() => r.push('/queue')} delay={500} />
      <Action icon="sync" title={busy ? 'Syncing…' : 'Sync now'} sub={on ? 'Upload records, then videos' : 'Needs internet'} onPress={sync} delay={560} />
    </Screen>
  );
}
