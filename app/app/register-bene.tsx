import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Modal, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import * as FS from 'expo-file-system/legacy';
import Animated, { FadeIn, FadeInDown, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Btn, Field, Footer, Screen, YesNo } from '../src/ui';
import { clearDraft, db, insert, loadDraft, lookupCitizen, nowIso, one, saveDraft, today, uuid } from '../src/db';
import { FIELDS, HASH_FIELDS, mediaBase, norm, recordHash } from '../src/fields';
import { deviceInfo } from '../src/device';
import { getGps, getSession } from '../src/session';
import { syncAll } from '../src/sync';
import { C } from '../src/theme';

// keep the file under its readable name: benename_cnic.jpg / benename_cnic_vid.mp4
async function persistNamed(uri: string, fileName: string, move = false) {
  const dir = FS.documentDirectory + 'media/'; await FS.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
  const to = dir + fileName; await FS.deleteAsync(to, { idempotent: true });
  move ? await FS.moveAsync({ from: uri, to }) : await FS.copyAsync({ from: uri, to });
  const info: any = await FS.getInfoAsync(to); return { uri: to, size: info.size ?? 0 };
}

export default function RegisterBene() {
  const r = useRouter(); const [me, setMe] = useState<any>(null);
  const [step, setStep] = useState(1); const [cnic, setCnic] = useState(''); const [cErr, setCErr] = useState(''); const [citizen, setCitizen] = useState<any>(null);
  const [f, setF] = useState<any>({}); const [err, setErr] = useState<any>({}); const [gps, setGps] = useState<any>(null); const [gerr, setGerr] = useState('');
  const [pic, setPic] = useState(''); const [picMeta, setPicMeta] = useState<any>(null);
  const [vid, setVid] = useState(''); const [vidMeta, setVidMeta] = useState<any>(null);
  const [rec, setRec] = useState(false); const [left, setLeft] = useState(20); const [camOpen, setCamOpen] = useState(false);
  const [formStart, setFormStart] = useState(nowIso()); const [ready, setReady] = useState(false); const [restored, setRestored] = useState(false);
  const cam = useRef<any>(null); const [cp, reqCam] = useCameraPermissions(); const [mp, reqMic] = useMicrophonePermissions();
  const pulse = useSharedValue(1);
  useEffect(() => { pulse.value = withRepeat(withTiming(1.25, { duration: 600 }), -1, true); }, []);
  const pulseSt = useAnimatedStyle(() => ({ transform: [{ scale: rec ? pulse.value : 1 }] }));

  const locate = () => { setGerr(''); setGps(null); getGps().then(setGps).catch((e) => setGerr(e.message)); };

  // ---- state recovery: restore an unfinished form after the app was closed or killed ----
  useEffect(() => { (async () => {
    setMe((await getSession())?.user);
    const d = loadDraft('bene_draft');
    if (d?.cnic) {
      const ok = async (u: string) => !u || (await FS.getInfoAsync(u)).exists;
      const picOk = await ok(d.pic), vidOk = await ok(d.vid);
      setStep(d.step); setCnic(d.cnic); setCitizen(d.citizen); setF(d.f || {}); setFormStart(d.formStart || nowIso());
      setPic(picOk ? d.pic : ''); setPicMeta(picOk ? d.picMeta : null); setVid(vidOk ? d.vid : ''); setVidMeta(vidOk ? d.vidMeta : null);
      setRestored(true); if (d.step === 2) locate();
    }
    setReady(true);
  })(); }, []);
  useEffect(() => { if (!ready || !cnic) return;
    const t = setTimeout(() => saveDraft('bene_draft', { step, cnic, citizen, f, pic, picMeta, vid, vidMeta, formStart }), 400); return () => clearTimeout(t);
  }, [ready, step, cnic, citizen, f, pic, picMeta, vid, vidMeta, formStart]);
  const discard = () => { clearDraft('bene_draft'); setStep(1); setCnic(''); setCitizen(null); setF({}); setPic(''); setVid(''); setPicMeta(null); setVidMeta(null); setRestored(false); setFormStart(nowIso()); };

  const fmt = (v: string) => { const d = v.replace(/\D/g, '').slice(0, 13); return [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join('-'); };
  const verify = async () => {
    if (cnic.replace(/\D/g, '').length !== 13) return setCErr('Enter all 13 digits');
    const c = await lookupCitizen(cnic);
    if (!c) return setCErr('Invalid CNIC or You are not eligible');
    if (one('SELECT 1 x FROM beneficiaries WHERE bene_cnic=?', [cnic.replace(/\D/g, '')])) return setCErr('This beneficiary is already registered');
    setCErr(''); setCitizen(c); setFormStart(nowIso()); setStep(2); locate();
  };

  const base = () => mediaBase(citizen.full_name, cnic);
  const gotPic = async (a: any, source: string) => {
    const name = `${base()}.jpg`; const p = await persistNamed(a.uri, name);
    setPic(p.uri); setPicMeta({ file_name: name, size_bytes: p.size, width: a.width, height: a.height, mime: 'image/jpeg', source, captured_at: nowIso(), latitude: gps?.latitude ?? null, longitude: gps?.longitude ?? null });
  };
  const takePic = () => Alert.alert('CNIC photo', 'Choose where the picture comes from', [
    { text: 'Camera', onPress: async () => { const p = await ImagePicker.requestCameraPermissionsAsync(); if (!p.granted) return Alert.alert('Camera permission needed');
        const x = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 }); if (!x.canceled) await gotPic(x.assets[0], 'camera'); } },
    { text: 'Gallery', onPress: async () => { const p = await ImagePicker.requestMediaLibraryPermissionsAsync(); if (!p.granted) return Alert.alert('Photo permission needed');
        const x = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 }); if (!x.canceled) await gotPic(x.assets[0], 'gallery'); } },
    { text: 'Cancel', style: 'cancel' }]);

  const openRec = async () => {
    if (!cp?.granted && !(await reqCam()).granted) return; if (!mp?.granted && !(await reqMic()).granted) return;
    setLeft(20); setRec(false); setCamOpen(true);
  };
  const start = async () => {
    setRec(true); setLeft(20); const t0 = Date.now(); const t = setInterval(() => setLeft((x) => x - 1), 1000);
    try {
      const v = await cam.current.recordAsync({ maxDuration: 20 });
      if (v?.uri) { const name = `${base()}_vid.mp4`; const p = await persistNamed(v.uri, name, true);
        setVid(p.uri); setVidMeta({ file_name: name, size_bytes: p.size, duration_seconds: Math.min(20, Math.round((Date.now() - t0) / 100) / 10), max_seconds: 20,
          quality: '720p', mime: 'video/mp4', recorded_at: nowIso(), latitude: gps?.latitude ?? null, longitude: gps?.longitude ?? null, device: deviceInfo() }); }
    } catch (e: any) { Alert.alert('Recording failed', e.message); } finally { clearInterval(t); setRec(false); setCamOpen(false); }
  };

  const save = async () => {
    const e: any = {};
    FIELDS.forEach(([k, , t, show]) => { if (show && !show(f)) return; const v = f[k]; if (t === 'b' ? v === undefined : !String(v ?? '').trim()) e[k] = 'Required'; });
    if (f.age && !/^\d{1,3}$/.test(String(f.age))) e.age = 'Enter age in digits';
    FIELDS.forEach(([k, , t]) => { if (t === 'n' && k !== 'age' && f[k] && isNaN(Number(f[k]))) e[k] = 'Numbers only'; });
    if (!pic) e.pic = 'Add the CNIC photo'; if (!vid) e.vid = 'Record the saving video'; if (!gps) e.gps = 'Waiting for GPS';
    setErr(e); if (Object.keys(e).length) return Alert.alert('Incomplete', 'Fill all highlighted fields.');
    const lid = uuid(); const row: any = { date: today(), bene_name: citizen.full_name, bene_cnic: cnic.replace(/\D/g, ''), phone_no: citizen.phone_no,
      aspc_name: me.name, aspc_cnic: me.cnic, latitude: gps.latitude, longitude: gps.longitude };
    FIELDS.forEach(([k, , , show]) => { if (!show || show(f)) row[k] = f[k]; });
    HASH_FIELDS.forEach((k) => (row[k] = norm(k, row[k])));                  // same text the server will hash
    try {
      const hash = await recordHash(lid, row);                                   // SHA-256 certificate hash, made offline
      insert('beneficiaries', { ...row, local_id: lid, form_start_time: formStart, form_end_time: nowIso(), device_info: deviceInfo(), record_hash: hash,
        bene_cnic_pic_uri: pic, saving_video_uri: vid, pic_meta: JSON.stringify(picMeta), video_meta: JSON.stringify(vidMeta) });
      [[pic, 'CNIC_PIC', picMeta], [vid, 'SAVING_VIDEO', vidMeta]].forEach(([uri, type, m]: any) =>
        db.runSync('INSERT INTO media_sync_queue (beneficiary_local_id,file_uri,file_name,meta,media_type) VALUES (?,?,?,?,?)', [lid, uri, m.file_name, JSON.stringify(m), type]));
    } catch (x: any) { return Alert.alert('Could not save', String(x.message).includes('UNIQUE') ? 'This beneficiary is already registered.' : x.message); }
    clearDraft('bene_draft'); syncAll(); Alert.alert('Saved', 'Beneficiary saved. Data and video will sync when internet is available.', [{ text: 'OK', onPress: () => r.back() }]);
  };

  const footer = <Footer>{step === 1 ? <Btn title="Verify CNIC" icon="shield-checkmark" onPress={verify} /> : <Btn title="Save beneficiary" icon="checkmark" onPress={save} />}</Footer>;
  return (
    <Screen title="Register beneficiary" sub={step === 1 ? 'Step 1 of 2 · Verify CNIC' : 'Step 2 of 2 · Details and media'} footer={footer}
      onBack={step === 2 ? () => setStep(1) : undefined} onForward={step === 1 ? verify : undefined}>
      <View style={{ height: 6, backgroundColor: C.line, borderRadius: 3, marginBottom: 18, overflow: 'hidden' }}>
        <Animated.View layout={LinearTransition} style={{ height: '100%', width: step === 1 ? '50%' : '100%', backgroundColor: C.teal }} />
      </View>
      {restored && (
        <Animated.View entering={FadeIn} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FEF9C3', borderRadius: 10, padding: 10, marginBottom: 14 }}>
          <Ionicons name="refresh-circle" size={20} color="#A16207" /><Text style={{ flex: 1, fontSize: 12, color: '#713F12' }}>Your unfinished form was restored.</Text>
          <Text onPress={discard} style={{ color: C.red, fontWeight: '800', fontSize: 12 }}>Discard</Text>
        </Animated.View>)}
      {step === 1 ? (
        <Animated.View entering={FadeInDown}>
          <Field label="Beneficiary CNIC" value={cnic} onChangeText={(v: string) => { setCnic(fmt(v)); setCErr(''); }} keyboardType="number-pad" placeholder="XXXXX-XXXXXXX-X" error={cErr} />
          <Text style={{ color: C.mute, fontSize: 12 }}>Checked offline against the DFLT-trained women list.</Text>
        </Animated.View>
      ) : citizen && (
        <>
          <Animated.View entering={FadeIn} style={{ backgroundColor: C.tealBg, borderColor: C.tealLine, borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 14 }}>
            <Text style={{ color: C.teal, fontWeight: '800' }}><Ionicons name="shield-checkmark" /> Eligible citizen verified</Text>
          </Animated.View>
          <Field label="Date" value={today()} locked /><Field label="Form start time" value={formStart.replace('T', ' ').slice(0, 19)} locked />
          <Field label="Beneficiary name" value={citizen.full_name} locked /><Field label="CNIC" value={cnic} locked /><Field label="Phone no." value={citizen.phone_no} locked />
          <Field label="ASPC name" value={me?.name} locked /><Field label="ASPC CNIC" value={me?.cnic} locked />
          <Field label="GPS (latitude, longitude)" value={gps ? `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}` : gerr || 'Getting GPS…'} locked error={err.gps} />
          {!!gerr && <View style={{ marginBottom: 14 }}><Btn title="Retry GPS" onPress={locate} bounce={false} /></View>}
          {FIELDS.map(([k, label, t, show]) => (show && !show(f)) ? null : t === 'b'
            ? <YesNo key={k} label={label} value={f[k]} onChange={(v: number) => setF({ ...f, [k]: v })} />
            : <Field key={k} label={label} value={String(f[k] ?? '')} onChangeText={(v: string) => setF({ ...f, [k]: v })} keyboardType={t === 'n' ? 'number-pad' : 'default'} error={err[k]} />)}
          <Text style={{ fontWeight: '800', color: C.text, marginVertical: 8 }}>CNIC photo</Text>
          {!!pic && <><Image source={{ uri: pic }} style={{ width: '100%', height: 170, borderRadius: 12, marginBottom: 6 }} />
            <Text style={{ fontSize: 11, color: C.mute, marginBottom: 8 }}>{picMeta?.file_name} · {Math.round((picMeta?.size_bytes ?? 0) / 1024)} KB · {picMeta?.width}×{picMeta?.height}</Text></>}
          <Btn title={pic ? 'Change CNIC photo' : 'Add CNIC photo (camera / gallery)'} icon="camera" onPress={takePic} bounce={false} />
          {!!err.pic && <Text style={{ color: C.red, fontSize: 11, marginTop: 4 }}>{err.pic}</Text>}
          <Text style={{ fontWeight: '800', color: C.text, marginTop: 18, marginBottom: 8 }}>Saving video (max 20 seconds)</Text>
          {!!vid && <Text style={{ color: C.teal, fontWeight: '700', marginBottom: 8 }}><Ionicons name="checkmark-circle" /> {vidMeta?.file_name} · {vidMeta?.duration_seconds}s · {(vidMeta?.size_bytes / 1048576).toFixed(1)} MB</Text>}
          <Btn title={vid ? 'Record again' : 'Record video'} icon="videocam" onPress={openRec} bounce={false} />
          {!!err.vid && <Text style={{ color: C.red, fontSize: 11, marginTop: 4 }}>{err.vid}</Text>}
        </>
      )}
      <Modal visible={camOpen} animationType="slide" onRequestClose={() => !rec && setCamOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <CameraView ref={cam} style={{ flex: 1 }} mode="video" facing="back" videoQuality="720p" />
          <View style={{ position: 'absolute', bottom: 40, width: '100%', alignItems: 'center' }}>
            {rec && <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800', marginBottom: 12 }}>0:{String(Math.max(left, 0)).padStart(2, '0')}</Text>}
            <Animated.View style={pulseSt}>
              <TouchableOpacity onPress={() => (rec ? cam.current?.stopRecording() : start())}
                style={{ width: 76, height: 76, borderRadius: 38, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: rec ? 28 : 56, height: rec ? 28 : 56, borderRadius: rec ? 6 : 28, backgroundColor: C.red }} />
              </TouchableOpacity>
            </Animated.View>
            {!rec && <Text onPress={() => setCamOpen(false)} style={{ color: '#fff', marginTop: 16, fontWeight: '700' }}>Cancel</Text>}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
