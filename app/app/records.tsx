import React, { useCallback, useState } from 'react';
import { Alert, Modal, SafeAreaView, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Btn, Field, Screen, YesNo, useOnline } from '../src/ui';
import { FIELDS } from '../src/fields';
import { API, apiDelete, apiGet, apiPost, apiPut, apiUrl } from '../src/config/config';
import { C } from '../src/theme';

const toForm = (r: any) => FIELDS.reduce((o: any, [k, , t]) => ((o[k] = t === 'b' ? (r[k] === '' || r[k] == null ? undefined : Number(r[k])) : r[k] ?? ''), o), {});

export default function Records() {
  const on = useOnline(); const [rows, setRows] = useState<any[]>([]); const [msg, setMsg] = useState('Loading…');
  const [sel, setSel] = useState<any>(null); const [f, setF] = useState<any>({}); const [reason, setReason] = useState('');
  const load = useCallback(async () => { try { setRows(await apiGet(API.BENEFICIARIES)); setMsg(''); } catch (e: any) { setMsg(e.message === 'Network request failed' ? 'You are offline. This list needs internet.' : e.message); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const open = (r: any) => { setSel(r); setF(toForm(r)); setReason(''); };
  const save = async () => {
    if (!reason.trim()) return Alert.alert('Reason needed', 'Write why you are changing this record.');
    const body: any = { expected_version: sel.version, reason: reason.trim() }; let n = 0;
    FIELDS.forEach(([k, , t, show]) => { if (show && !show(f)) return; const nv = String(f[k] ?? ''), ov = String(sel[k] ?? ''); if (nv !== ov) { body[k] = nv; n++; } });
    if (!n) return Alert.alert('Nothing changed');
    try { await apiPut(apiUrl(`/api/beneficiaries/${sel.local_id}`), body); setSel(null); Alert.alert('Saved', 'New version and certificate created.'); load(); }
    catch (e: any) { if (e.code === 409) { Alert.alert('Conflict', 'Someone changed this record first. The latest version is loaded.'); setSel(null); load(); } else Alert.alert('Failed', e.message); }
  };
  const del = () => Alert.prompt ? Alert.prompt('Delete record', 'Reason for deleting:', (t) => doDel(t)) : doDel(reason);
  const doDel = async (why: string) => { if (!why?.trim()) return Alert.alert('Reason needed', 'Write the reason in the box first.');
    Alert.alert('Delete this record?', 'It is hidden and its certificate is revoked. History is kept.', [{ text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => { try { await apiDelete(apiUrl(`/api/beneficiaries/${sel.local_id}`), { reason: why.trim() }); setSel(null); load(); } catch (e: any) { Alert.alert('Failed', e.message); } } }]); };
  const history = async () => { try { const h = await apiGet(apiUrl(`/api/beneficiaries/${sel.local_id}/history`));
    Alert.alert('History', h.map((x: any) => `v${x.version} ${x.action} by ${x.changed_by}\n${x.changed_at.slice(0, 16).replace('T', ' ')}${x.reason ? ' — ' + x.reason : ''}`).join('\n\n')); } catch (e: any) { Alert.alert('Failed', e.message); } };
  const verify = async () => { try { const c = await apiGet(apiUrl(`/api/certificates/${sel.local_id}`)); const d = await apiPost(API.CERT_VERIFY, { cert_no: c[0].cert_no });
    Alert.alert('Certificate', `${c[0].cert_no}\nStatus: ${d.status}\nSignature valid: ${d.signature_valid}\nHash matches record: ${d.hash_matches_record}`); } catch (e: any) { Alert.alert('Failed', e.message); } };
  return (
    <Screen title="Beneficiary records" sub="Your ASPC team · edits are logged">
      {!!msg && <Text style={{ color: C.mute }}>{msg}</Text>}
      {rows.map((r) => (
        <Text key={r.local_id} onPress={() => open(r)} style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, marginBottom: 8, color: C.text, fontWeight: '700' }}>
          {r.bene_name}{'\n'}<Text style={{ fontWeight: '400', color: C.mute, fontSize: 12 }}>{r.bene_cnic} · ASPC {r.aspc_name} · v{r.version}</Text></Text>))}
      <Modal visible={!!sel} animationType="slide" onRequestClose={() => setSel(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
          <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>{sel?.bene_name}</Text>
            <Text style={{ color: C.mute, marginBottom: 14 }}>{sel?.bene_cnic} · version {sel?.version}</Text>
            {FIELDS.map(([k, label, t, show]) => (show && !show(f)) ? null : t === 'b'
              ? <YesNo key={k} label={label} value={f[k]} onChange={(v: number) => setF({ ...f, [k]: v })} />
              : <Field key={k} label={label} value={String(f[k] ?? '')} onChangeText={(v: string) => setF({ ...f, [k]: v })} />)}
            <Field label="Reason for change / delete (required)" value={reason} onChangeText={setReason} />
            <Btn title="Save changes" icon="checkmark" onPress={save} disabled={!on} bounce={false} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginVertical: 18 }}>
              <Text onPress={history} style={{ color: C.teal, fontWeight: '800' }}>History</Text><Text onPress={verify} style={{ color: C.teal, fontWeight: '800' }}>Verify certificate</Text>
              <Text onPress={del} style={{ color: C.red, fontWeight: '800' }}>Delete</Text><Text onPress={() => setSel(null)} style={{ color: C.mute, fontWeight: '800' }}>Close</Text>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </Screen>
  );
}
