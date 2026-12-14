import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Btn, Footer, Screen, useOnline } from '../src/ui';
import { all } from '../src/db';
import { retryFailed } from '../src/sync';
import { C } from '../src/theme';

export default function Queue() {
  const on = useOnline(); const [items, setItems] = useState<any[]>([]); const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    const rows: any[] = [];
    all(`SELECT aspc_name n, sync_status s, sync_error e FROM users WHERE sync_status!='SYNCED' AND role='ASPC'`).forEach((x) => rows.push({ t: 'ASPC account', ...x }));
    all(`SELECT village n, sync_status s, sync_error e FROM aspc_attendance WHERE sync_status!='SYNCED'`).forEach((x) => rows.push({ t: 'Attendance', ...x }));
    all(`SELECT bene_name n, sync_status s, sync_error e FROM beneficiaries WHERE sync_status!='SYNCED'`).forEach((x) => rows.push({ t: 'Beneficiary', ...x }));
    all(`SELECT file_name n, sync_status s, sync_error e FROM media_sync_queue WHERE sync_status!='SYNCED'`).forEach((x) => rows.push({ t: 'Media', ...x }));
    setItems(rows);
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const retry = async () => { setBusy(true); await retryFailed(); load(); setBusy(false); };
  return (
    <Screen title="Sync queue" sub={items.length ? `${items.length} item(s) waiting` : 'Everything is synced'}
      footer={<Footer><Btn title="Retry all" icon="refresh" onPress={retry} loading={busy} disabled={!on || !items.length} /></Footer>}>
      {items.map((x, i) => (
        <View key={i} style={{ borderWidth: 1, borderColor: x.s === 'FAILED' ? C.red : C.line, borderRadius: 12, padding: 12, marginBottom: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontWeight: '800', color: C.text }}>{x.t} · {x.n}</Text>
            <Text style={{ fontSize: 11, fontWeight: '800', color: x.s === 'FAILED' ? C.red : C.mute }}>{x.s}</Text></View>
          {!!x.e && <Text style={{ color: C.red, fontSize: 12, marginTop: 4 }}>{x.e}</Text>}
        </View>))}
      {!items.length && <Text style={{ color: C.mute }}>Nothing is waiting. 🎉</Text>}
    </Screen>
  );
}
