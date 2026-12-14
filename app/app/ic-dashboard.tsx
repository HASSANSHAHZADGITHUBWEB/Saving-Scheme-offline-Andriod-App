import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Action, Btn, Footer, NetBadge, Screen, Stat, useOnline } from '../src/ui';
import { ContractCard } from '../src/ContractCard';
import { all, pendingCounts } from '../src/db';
import { checkContract, clearSession, getSession } from '../src/session';
import { syncAll } from '../src/sync';
import { C } from '../src/theme';

export default function ICDashboard() {
  const r = useRouter(); const on = useOnline();
  const [me, setMe] = useState<any>(null); const [days, setDays] = useState<number | null>(null); const [list, setList] = useState<any[]>([]);
  const [p, setP] = useState({ data: 0, media: 0 }); const [busy, setBusy] = useState(false);
  const out = async () => { await clearSession(); r.replace('/login'); };
  const load = useCallback(async () => {
    const s = await getSession(); if (!s || s.user.role !== 'IC') return r.replace('/login');
    const c = checkContract(s); if (!c.ok) { Alert.alert('Access blocked', c.message); return out(); }
    setMe(s.user); setDays(c.daysLeft); setList(all(`SELECT * FROM users WHERE role='ASPC' ORDER BY created_at DESC`)); setP(pendingCounts());
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const sync = async () => { setBusy(true); const ok = await syncAll(); await load(); setBusy(false); if (!ok) Alert.alert('Sync', 'Could not finish. Check internet or open Sync queue.'); };
  return (
    <Screen back={false} gear title={`Hello, ${me?.name ?? 'IC'}`} sub="Implementation Coordinator" onForward={() => r.push('/add-aspc')}
      footer={<Footer><Btn title="Sync now" icon="sync" onPress={sync} loading={busy} disabled={!on} /></Footer>}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}><NetBadge on={on} />
        <Text onPress={out} style={{ color: C.red, fontWeight: '700' }}>Log out</Text></View>
      <ContractCard end={me?.contract_end_date} days={days} />
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
        <Stat icon="people" label="ASPCs registered" value={list.length} />
        <Stat icon="cloud-upload" label="Waiting to sync" value={p.data} delay={100} />
      </View>
      <Action icon="person-add" title="Add ASPC trainer" sub="Works offline, syncs later" onPress={() => r.push('/add-aspc')} delay={150} />
      <Action icon="folder-open" title="Beneficiary records" sub="Edit, delete, history, certificates (online)" onPress={() => r.push('/records')} delay={220} />
      <Action icon="list" title="Sync queue" sub="See what is waiting or failed" onPress={() => r.push('/queue')} delay={290} />
      <Text style={{ fontWeight: '800', marginVertical: 8, color: C.text }}>Registered ASPCs</Text>
      {list.length === 0 && <Text style={{ color: C.mute }}>No ASPC yet. Tap “Add ASPC trainer”.</Text>}
      {list.map((u, i) => (
        <Animated.View key={u.local_id} entering={FadeInDown.delay(i * 60)} style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderWidth: 1, borderColor: C.line, borderRadius: 12, marginBottom: 8 }}>
          <View><Text style={{ fontWeight: '700', color: C.text }}>{u.aspc_name}</Text><Text style={{ color: C.mute, fontSize: 12 }}>{u.aspc_cnic} · until {u.contract_end_date}</Text></View>
          <Text style={{ fontSize: 11, fontWeight: '800', color: u.sync_status === 'SYNCED' ? C.teal : u.sync_status === 'FAILED' ? C.red : C.mute }}>{u.sync_status}</Text>
        </Animated.View>))}
    </Screen>
  );
}
