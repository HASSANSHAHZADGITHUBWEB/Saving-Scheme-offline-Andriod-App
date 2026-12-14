import React, { useEffect, useState } from 'react';
import { Linking, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import * as Application from 'expo-application';
import { Screen, useOnline } from '../src/ui';
import { cipherVersion, getMeta, setMeta } from '../src/db';
import { getPref, setPref, Pref } from '../src/settings';
import { API, apiGet } from '../src/config/config';
import { getSession } from '../src/session';
import { C } from '../src/theme';

const FAQS = [
  { q: 'Who can be registered in the Saving Scheme?', a: 'Only women who have completed DFLT (Digital Financial Literacy Training). The app checks her CNIC offline against the approved list. If it is not on the list, registration is blocked.' },
  { q: 'Can I work without internet?', a: 'Yes. Attendance, registration, CNIC photo, video and GPS all work offline. Everything is saved on the phone and sent automatically when internet returns. GPS needs phone Location switched ON, not internet.' },
  { q: 'What if my data does not sync?', a: 'Open Sync queue to see the reason, then tap Retry. Keep the app installed until every item shows SYNCED. An ended contract also blocks syncing.' },
];
const PRIVACY = [
  ['What we collect', 'Beneficiary name, CNIC, phone number, family and income details, saving details, CNIC photo, a short saving video, GPS location, form times and basic device information (model, Android version). For staff: name, CNIC, login ID and attendance.'],
  ['Why', 'Only to register eligible women in the SSPA Saving Scheme, verify attendance and keep an auditable record of each submission.'],
  ['How it is protected', 'Data is stored on the phone in an encrypted database (in the installed app), sent only over a secure connection, and every record gets a SHA-256 certificate so changes can be detected. Passwords are never stored in readable form on the server.'],
  ['Who can see it', 'Only authorised SSPA officials, your IC, and you for your own records. Data is not sold or shared with third parties.'],
  ['Your responsibility', 'Never share your login. Collect data only with the woman\'s consent and only from eligible beneficiaries.'],
];
const PREFS: { k: Pref; title: string; sub: string; icon: any }[] = [
  { k: 'back', title: 'Back gesture', sub: 'Swipe right to go to the previous screen', icon: 'arrow-back-circle' },
  { k: 'forward', title: 'Forward gesture', sub: 'Swipe left to go to the next step', icon: 'arrow-forward-circle' },
  { k: 'autosync', title: 'Auto sync', sub: 'Sync automatically when internet returns', icon: 'sync-circle' },
];

export default function Settings() {
  const on = useOnline();
  const [prefs, setPrefs] = useState<any>({ back: getPref('back'), forward: getPref('forward'), autosync: getPref('autosync') });
  const [faqs, setFaqs] = useState<any[]>(() => { try { const c = JSON.parse(getMeta('faqs_json') || '[]'); return c.length ? c : FAQS; } catch { return FAQS; } });
  const [open, setOpen] = useState<number | null>(0);
  const cipher = cipherVersion();
  useEffect(() => { // pick up FAQs set by the IC on the server (cached for offline use)
    (async () => { if (!on || !(await getSession())) return;
      try { const d = await apiGet(API.SETTINGS); const f = (d.faqs || []).map((x: any) => ({ q: x.question, a: x.answer }));
        if (f.length) { setMeta('faqs_json', JSON.stringify(f)); setFaqs(f); } } catch {} })();
  }, [on]);
  const toggle = (k: Pref) => (v: boolean) => { setPref(k, v); setPrefs({ ...prefs, [k]: v }); };
  const H = ({ t }: any) => <Text style={{ fontSize: 13, fontWeight: '800', color: C.teal, letterSpacing: 0.5, marginTop: 22, marginBottom: 10 }}>{t}</Text>;

  return (
    <Screen title="Settings" sub="Help, privacy and preferences">
      <H t="PREFERENCES" />
      {PREFS.map((p, i) => (
        <Animated.View key={p.k} entering={FadeInDown.delay(i * 70)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 10 }}>
          <Ionicons name={p.icon} size={28} color={C.teal} />
          <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: C.text }}>{p.title}</Text><Text style={{ fontSize: 12, color: C.mute }}>{p.sub}</Text></View>
          <Switch value={prefs[p.k]} onValueChange={toggle(p.k)} trackColor={{ true: C.teal, false: C.line }} thumbColor="#fff" />
        </Animated.View>))}

      <H t="FAQ" />
      {faqs.map((f, i) => (
        <TouchableOpacity key={i} activeOpacity={0.85} onPress={() => setOpen(open === i ? null : i)}
          style={{ borderWidth: 1, borderColor: open === i ? C.teal : C.line, backgroundColor: open === i ? C.tealBg : C.white, borderRadius: 12, padding: 14, marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ flex: 1, fontWeight: '700', color: C.text }}>{f.q}</Text>
            <Ionicons name={open === i ? 'chevron-up' : 'chevron-down'} size={18} color={C.mute} />
          </View>
          {open === i && <Animated.Text entering={FadeInDown} style={{ color: '#475569', fontSize: 13, lineHeight: 20, marginTop: 8 }}>{f.a}</Animated.Text>}
        </TouchableOpacity>))}

      <H t="PRIVACY POLICY" />
      <View style={{ borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14 }}>
        {PRIVACY.map(([t, b]) => (<View key={t} style={{ marginBottom: 10 }}><Text style={{ fontWeight: '800', color: C.text }}>{t}</Text><Text style={{ color: '#475569', fontSize: 13, lineHeight: 19 }}>{b}</Text></View>))}
      </View>

      <H t="SECURITY" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: cipher ? C.tealLine : C.line, backgroundColor: cipher ? C.tealBg : C.soft, borderRadius: 12, padding: 14 }}>
        <Ionicons name={cipher ? 'lock-closed' : 'lock-open'} size={20} color={cipher ? C.teal : C.mute} />
        <Text style={{ flex: 1, color: C.text, fontSize: 13 }}>{cipher ? `Database encrypted with SQLCipher ${cipher}` : 'Database encryption is active in the installed app (not in Expo Go).'}</Text>
      </View>

      <H t="DEVELOPER" />
      <View style={{ backgroundColor: C.dark, borderRadius: 16, padding: 18 }}>
        <Text style={{ color: C.mint, fontSize: 11, fontWeight: '800' }}>DEVELOPED BY</Text>
        <Text style={{ color: '#fff', fontSize: 18, fontWeight: '800', marginTop: 4 }}>Muhammad Hassan Shahzad</Text>
        <TouchableOpacity onPress={() => Linking.openURL('mailto:hassanraja1267@gmail.com')} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
          <Ionicons name="mail" size={16} color={C.gold} /><Text style={{ color: C.gold, fontWeight: '700' }}>hassanraja1267@gmail.com</Text>
        </TouchableOpacity>
        <Text style={{ color: '#A7F3D0', fontSize: 11, marginTop: 12 }}>Saving Scheme · version {Application.nativeApplicationVersion ?? 'dev'}</Text>
      </View>
    </Screen>
  );
}
