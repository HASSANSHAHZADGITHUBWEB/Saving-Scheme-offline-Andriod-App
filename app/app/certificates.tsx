import React, { useCallback, useState } from 'react';
import { Alert, Share, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Screen, useOnline } from '../src/ui';
import { all } from '../src/db';
import { recordHash } from '../src/fields';
import { getSession } from '../src/session';
import { API, apiPost } from '../src/config/config';
import { C } from '../src/theme';

export default function Certificates() {
  const on = useOnline(); const [rows, setRows] = useState<any[]>([]); const [status, setStatus] = useState<any>({});
  useFocusEffect(useCallback(() => { (async () => { const s = await getSession();
    setRows(all('SELECT * FROM beneficiaries WHERE aspc_cnic=? ORDER BY created_at DESC', [s?.user.cnic])); })(); }, []));
  const verifyOffline = async (r: any) => {           // recompute SHA-256 from the stored record and compare with the certificate hash
    const h = await recordHash(r.local_id, r); setStatus((o: any) => ({ ...o, [r.local_id]: h === r.record_hash ? 'VALID (offline check)' : 'TAMPERED' })); };
  const verifyOnline = async (r: any) => { try { const d = await apiPost(API.CERT_VERIFY, { cert_no: r.certificate_no });
    setStatus((o: any) => ({ ...o, [r.local_id]: `${d.status} (server check)` })); } catch (e: any) { Alert.alert('Server check failed', e.message); } };
  const share = (r: any) => Share.share({ message: ['SSPA SAVING SCHEME - RECORD CERTIFICATE', `Certificate no: ${r.certificate_no || 'pending sync'}`, `Record ID: ${r.local_id}`,
    `Beneficiary: ${r.bene_name} (${r.bene_cnic})`, `ASPC: ${r.aspc_name}`, `Created: ${r.created_at}`, `SHA-256: ${r.record_hash}`, `Status: ${status[r.local_id] || 'not verified yet'}`].join('\n') });
  const Btn2 = ({ t, onPress, off }: any) => <Text onPress={off ? undefined : onPress} style={{ color: off ? C.grey : C.teal, fontWeight: '800', fontSize: 13 }}>{t}</Text>;
  return (
    <Screen title="Record certificates" sub="SHA-256 proof for every submitted record">
      {!rows.length && <Text style={{ color: C.mute }}>No records yet.</Text>}
      {rows.map((r) => {
        const st = status[r.local_id]; const bad = st?.startsWith('TAMPERED') || r.sync_error === 'HASH_MISMATCH';
        return (
          <View key={r.local_id} style={{ borderWidth: 1, borderColor: bad ? C.red : C.line, borderRadius: 14, padding: 14, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Ionicons name={bad ? 'alert-circle' : 'ribbon'} size={20} color={bad ? C.red : C.teal} />
              <Text style={{ flex: 1, fontWeight: '800', color: C.text }}>{r.bene_name}</Text>
              <Text style={{ fontSize: 11, fontWeight: '800', color: r.sync_status === 'SYNCED' ? C.teal : C.mute }}>{r.sync_status}</Text>
            </View>
            <Text style={{ fontSize: 12, color: C.mute, marginTop: 4 }}>Certificate: {r.certificate_no || 'issued after sync'}</Text>
            <Text selectable style={{ fontSize: 10, color: '#475569', marginTop: 4 }}>SHA-256: {r.record_hash}</Text>
            {r.sync_error === 'HASH_MISMATCH' && <Text style={{ color: C.red, fontSize: 12, marginTop: 4 }}>Server hash differs from this phone's hash!</Text>}
            {!!st && <Text style={{ fontWeight: '800', marginTop: 6, color: bad ? C.red : C.teal }}>{st}</Text>}
            <View style={{ flexDirection: 'row', gap: 18, marginTop: 10 }}>
              <Btn2 t="Verify offline" onPress={() => verifyOffline(r)} /><Btn2 t="Verify online" off={!on || !r.certificate_no} onPress={() => verifyOnline(r)} /><Btn2 t="Share" onPress={() => share(r)} />
            </View>
          </View>);
      })}
    </Screen>
  );
}
