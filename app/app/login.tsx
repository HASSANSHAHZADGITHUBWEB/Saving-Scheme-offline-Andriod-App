import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Btn, Field, Footer, NetBadge, Screen, useOnline } from '../src/ui';
import { login } from '../src/session';
import { C } from '../src/theme';

export default function Login() {
  const r = useRouter(); const on = useOnline();
  const [id, setId] = useState(''); const [pw, setPw] = useState(''); const [role, setRole] = useState<'IC' | 'ASPC'>('ASPC');
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const pos = useSharedValue(1); const pill = useAnimatedStyle(() => ({ left: `${pos.value * 50}%` }));
  const pick = (x: 'IC' | 'ASPC') => { setRole(x); pos.value = withSpring(x === 'IC' ? 0 : 1, { damping: 14 }); };
  const go = async () => {
    if (!id.trim() || !pw) return setErr('Enter login ID and password');
    setErr(''); setBusy(true);
    try { const s = await login(id, pw, role); r.replace(s.user.role === 'IC' ? '/ic-dashboard' : '/aspc-dashboard'); }
    catch (e: any) { setErr(e.message); Alert.alert('Login failed', e.message); } finally { setBusy(false); }
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen back={false} gear title="Welcome back" sub="Sign in to continue field work"
        footer={<Footer><Btn title="Sign in" icon="arrow-forward" onPress={go} loading={busy} kind="dark" /></Footer>}>
        <View style={{ alignItems: 'flex-end', marginBottom: 14 }}><NetBadge on={on} /></View>
        <View style={{ flexDirection: 'row', backgroundColor: C.line, borderRadius: 12, height: 46, marginBottom: 20 }}>
          <Animated.View style={[{ position: 'absolute', width: '50%', height: '100%', borderRadius: 12, backgroundColor: C.teal }, pill]} />
          {(['IC', 'ASPC'] as const).map((x) => (
            <TouchableOpacity key={x} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onPress={() => pick(x)}>
              <Text style={{ fontWeight: '800', color: role === x ? C.white : C.mute }}>{x === 'IC' ? 'IC' : 'ASPC Trainer'}</Text>
            </TouchableOpacity>))}
        </View>
        <Field label="Email / Login ID" value={id} onChangeText={setId} autoCapitalize="none" keyboardType="email-address" error={err && !id ? err : ''} />
        <Field label="Password" value={pw} onChangeText={setPw} secureTextEntry error={err && id ? err : ''} />
        <Text onPress={() => r.push('/settings')} style={{ color: C.teal, fontWeight: '800', marginTop: 18, textAlign: 'center' }}>Settings · FAQ · Privacy policy</Text>
        {!on && <Text style={{ color: C.mute, fontSize: 12 }}><Ionicons name="information-circle" /> Offline: only accounts already used on this device can sign in.</Text>}
      </Screen>
    </KeyboardAvoidingView>
  );
}
