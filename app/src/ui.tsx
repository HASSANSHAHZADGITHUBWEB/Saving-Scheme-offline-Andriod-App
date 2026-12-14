import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
import Animated, { FadeInDown, FadeInUp, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { C } from './theme';
import { SwipeNav } from './gesture';

export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => NetInfo.addEventListener((s) => setOn(!!(s.isConnected && s.isInternetReachable !== false))), []);
  return on;
}

export function NetBadge({ on, dark }: { on: boolean; dark?: boolean }) {
  const o = useSharedValue(1);
  useEffect(() => { o.value = withRepeat(withSequence(withTiming(0.3, { duration: 700 }), withTiming(1, { duration: 700 })), -1); }, []);
  const dot = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <View style={[s.net, { borderColor: on ? C.mint : C.red, backgroundColor: dark ? 'rgba(255,255,255,0.08)' : C.white }]}>
      <Animated.View style={[s.dot, { backgroundColor: on ? C.mint : C.red }, dot]} />
      <Text style={{ color: dark ? C.white : C.text, fontSize: 11, fontWeight: '800' }}>{on ? 'ONLINE' : 'OFFLINE'}</Text>
    </View>
  );
}

export function Screen({ title, sub, back = true, children, footer, onForward, onBack, gear = false }: any) {
  const r = useRouter(); const goBack = onBack ?? (back ? () => r.back() : undefined);
  return (
    <SafeAreaView style={s.screen}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Animated.View entering={FadeInDown.duration(350)} style={s.head}>
        {back && <TouchableOpacity style={s.back} onPress={goBack}><Ionicons name="chevron-back" size={20} color={C.text} /></TouchableOpacity>}
        <View style={{ flex: 1 }}><Text style={s.title}>{title}</Text>{!!sub && <Text style={s.sub}>{sub}</Text>}</View>
        {gear && <TouchableOpacity onPress={() => r.push('/settings')} hitSlop={10}><Ionicons name="settings-outline" size={24} color={C.text} /></TouchableOpacity>}
      </Animated.View>
      <SwipeNav onBack={goBack} onForward={onForward}>
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      </SwipeNav>
      {footer}
    </SafeAreaView>
  );
}

export function Field({ label, value, onChangeText, locked, error, ...p }: any) {
  const [f, setF] = useState(false); const x = useSharedValue(0);
  useEffect(() => { if (error) x.value = withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(0, { duration: 50 })); }, [error]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={[{ marginBottom: 14 }, st]} layout={LinearTransition} entering={FadeInDown}>
      <Text style={s.label}>{label}</Text>
      <View style={[s.input, f && { borderColor: C.teal, backgroundColor: C.tealBg }, !!error && { borderColor: C.red }, locked && { backgroundColor: C.line }]}>
        <TextInput style={s.inputText} value={value ?? ''} onChangeText={onChangeText} editable={!locked} placeholderTextColor={C.grey}
          onFocus={() => setF(true)} onBlur={() => setF(false)} {...p} />
        {locked ? <Ionicons name="lock-closed" size={15} color={C.mute} /> : null}
      </View>
      {!!error && <Text style={{ color: C.red, fontSize: 11, marginTop: 4 }}>{error}</Text>}
    </Animated.View>
  );
}

export function YesNo({ label, value, onChange }: any) {
  return (
    <Animated.View style={{ marginBottom: 14 }} layout={LinearTransition} entering={FadeInDown}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[[1, 'Yes'], [0, 'No']].map(([v, t]: any) => (
          <TouchableOpacity key={t} onPress={() => onChange(v)} style={[s.seg, value === v && { backgroundColor: C.teal, borderColor: C.teal }]}>
            <Text style={{ fontWeight: '800', color: value === v ? C.white : C.text }}>{t}</Text>
          </TouchableOpacity>))}
      </View>
    </Animated.View>
  );
}

export function Btn({ title, onPress, disabled, loading, icon, bounce = true, kind }: any) {
  const y = useSharedValue(0); const sc = useSharedValue(1);
  useEffect(() => { if (bounce) y.value = withRepeat(withSequence(withTiming(-5, { duration: 900 }), withTiming(0, { duration: 900 })), -1); }, []);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { scale: sc.value }] }));
  return (
    <Animated.View style={st}>
      <TouchableOpacity activeOpacity={0.9} disabled={disabled || loading} onPress={onPress}
        onPressIn={() => (sc.value = withTiming(0.96, { duration: 90 }))} onPressOut={() => (sc.value = withTiming(1, { duration: 120 }))}
        style={[s.btn, kind === 'dark' && { backgroundColor: C.dark }, (disabled || loading) && { backgroundColor: C.grey }]}>
        {loading ? <ActivityIndicator color={C.white} /> : <><Text style={s.btnText}>{title}</Text>{icon && <Ionicons name={icon} size={18} color={C.white} style={{ marginLeft: 6 }} />}</>}
      </TouchableOpacity>
    </Animated.View>
  );
}
export const Footer = ({ children }: any) => <Animated.View entering={FadeInUp.delay(250)} style={{ paddingHorizontal: 20, paddingBottom: 16 }}>{children}</Animated.View>;

export function Stat({ icon, label, value, delay = 0 }: any) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()} style={s.stat}>
      <Ionicons name={icon} size={20} color={C.teal} />
      <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, marginTop: 6 }}>{value}</Text>
      <Text style={{ fontSize: 11, color: C.mute }}>{label}</Text>
    </Animated.View>
  );
}

export function Action({ icon, title, sub, onPress, delay = 0 }: any) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify()}>
      <TouchableOpacity style={s.action} onPress={onPress} activeOpacity={0.85}>
        <View style={s.actIcon}><Ionicons name={icon} size={22} color={C.teal} /></View>
        <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: C.text, fontSize: 15 }}>{title}</Text><Text style={{ color: C.mute, fontSize: 12 }}>{sub}</Text></View>
        <Ionicons name="chevron-forward" size={18} color={C.grey} />
      </TouchableOpacity>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.white },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  back: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: '800', color: C.text }, sub: { fontSize: 12, color: C.mute, marginTop: 2 },
  label: { fontSize: 12, fontWeight: '600', color: '#334155', marginBottom: 6 },
  input: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderColor: C.line, borderRadius: 10, paddingHorizontal: 14, height: 48, backgroundColor: C.white },
  inputText: { flex: 1, fontSize: 14, fontWeight: '600', color: C.text },
  seg: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  btn: { backgroundColor: C.teal, height: 52, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', elevation: 3 },
  btnText: { color: C.white, fontSize: 15, fontWeight: '800' },
  net: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  stat: { flex: 1, backgroundColor: C.tealBg, borderWidth: 1, borderColor: C.tealLine, borderRadius: 14, padding: 14 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.soft, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, marginBottom: 12 },
  actIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.tealLine, alignItems: 'center', justifyContent: 'center' },
});
