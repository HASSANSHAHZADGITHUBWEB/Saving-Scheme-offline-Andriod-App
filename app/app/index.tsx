import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeInUp, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { seedCitizens } from '../src/db';
import { getSession } from '../src/session';

export default function SplashScreen() {
  const router = useRouter();
  const pulse = useSharedValue(1);
  const r1s = useSharedValue(1), r1o = useSharedValue(0.6), r2s = useSharedValue(1), r2o = useSharedValue(0.6);
  const badge = useSharedValue(1), bar = useSharedValue(0);

  useEffect(() => {
    const loop = (to: number, ms: number) => withRepeat(withTiming(to, { duration: ms, easing: Easing.out(Easing.ease) }), -1, false);
    pulse.value = withRepeat(withSequence(withTiming(1.08, { duration: 1100, easing: Easing.inOut(Easing.ease) }), withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) })), -1, true);
    r1s.value = loop(1.8, 2000); r1o.value = loop(0, 2000);
    r2s.value = withDelay(600, loop(2.1, 2000)); r2o.value = withDelay(600, loop(0, 2000));
    badge.value = withRepeat(withSequence(withTiming(1.05, { duration: 800 }), withTiming(0.97, { duration: 800 })), -1, true);
    bar.value = withTiming(100, { duration: 3200, easing: Easing.inOut(Easing.quad) });

    let alive = true;
    (async () => {
      const wait = new Promise((res) => setTimeout(res, 3400));              // keep the splash visible
      await Promise.all([seedCitizens(() => {}), wait]);                      // offline citizen list is ready
      const s = await getSession();
      if (alive) router.replace(s ? (s.user.role === 'IC' ? '/ic-dashboard' : '/aspc-dashboard') : '/login');
    })();
    return () => { alive = false; };
  }, []);

  const shield = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const ring1 = useAnimatedStyle(() => ({ transform: [{ scale: r1s.value }], opacity: r1o.value }));
  const ring2 = useAnimatedStyle(() => ({ transform: [{ scale: r2s.value }], opacity: r2o.value }));
  const offer = useAnimatedStyle(() => ({ transform: [{ scale: badge.value }] }));
  const progress = useAnimatedStyle(() => ({ width: `${bar.value}%` }));

  return (
    <SafeAreaView style={s.container}>
      <StatusBar barStyle="light-content" backgroundColor="#04382A" />

      <Animated.View entering={FadeInDown.duration(600)} style={s.topHeader}>
        <View style={s.sspaBadge}>
          <Ionicons name="shield-checkmark" size={14} color="#34D399" />
          <Text style={s.sspaBadgeText}>SSPA APPROVED SCHEME</Text>
        </View>
        <Text style={s.govTagline}>Govt of Pakistan • National Financial Portal</Text>
      </Animated.View>

      <View style={s.center}>
        <View style={s.iconWrapper}>
          <Animated.View style={[s.pulseRing, ring1]} />
          <Animated.View style={[s.pulseRing, ring2]} />
          <Animated.View style={[s.iconCircle, shield]}>
            <Image source={require('../assets/logo.png')} style={s.logo} resizeMode="contain" />
          </Animated.View>
        </View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)} style={s.textContainer}>
          <Text style={s.urduTitle}>قومی بچت پروگرام</Text>
          <Text style={s.mainTitle}>National Welfare Savings Scheme</Text>
          <Text style={s.subSubtitle}>SSPA Verified Social Inclusion Portal</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(400).duration(600)} style={[s.incentiveCard, offer]}>
          <View style={s.badgeHighlight}>
            <Ionicons name="sparkles" size={16} color="#064E3B" />
            <Text style={s.badgeHighlightText}>GOVERNMENT MATCH INCENTIVE</Text>
          </View>
          <Text style={s.incentiveUrdu}>۳ ماہ مسلسل بچت کریں اور ۴۰٪ اضافی رقم حاصل کریں</Text>
          <Text style={s.incentiveEnglish}>
            Save 3 months regularly to get <Text style={s.gold}>+40% Extra Bonus</Text> guaranteed.
          </Text>
        </Animated.View>
      </View>

      <Animated.View entering={FadeInUp.delay(500).duration(600)} style={s.bottom}>
        <View style={{ width: '100%', gap: 8 }}>
          <View style={s.track}><Animated.View style={[s.fill, progress]} /></View>
          <View style={s.loadRow}>
            <Text style={s.loadText}>Connecting NADRA & SSPA records...</Text>
            <Ionicons name="checkmark-done-circle" size={16} color="#34D399" />
          </View>
        </View>
        <View style={s.trust}>
          <Ionicons name="lock-closed" size={12} color="#6EE7B7" />
          <Text style={s.trustText}>256-Bit Encrypted • Verified Welfare System</Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#04382A', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 20 },
  topHeader: { alignItems: 'center', gap: 6, paddingTop: 8 },
  sspaBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(52,211,153,0.15)', borderWidth: 1, borderColor: '#34D399', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, gap: 6 },
  sspaBadgeText: { color: '#34D399', fontSize: 11, fontWeight: '800', letterSpacing: 0.5 },
  govTagline: { color: '#A7F3D0', fontSize: 11, fontWeight: '500' },
  center: { alignItems: 'center', width: '100%' },
  iconWrapper: { width: 140, height: 140, justifyContent: 'center', alignItems: 'center', marginBottom: 20 },
  pulseRing: { position: 'absolute', width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(52,211,153,0.35)' },
  iconCircle: { width: 94, height: 94, borderRadius: 47, backgroundColor: '#ECFDF5', justifyContent: 'center', alignItems: 'center', elevation: 8 },
  logo: { width: 58, height: 58 },
  textContainer: { alignItems: 'center', marginBottom: 20 },
  urduTitle: { fontSize: 22, fontWeight: '700', color: '#FCD34D', marginBottom: 4, textAlign: 'center' },
  mainTitle: { fontSize: 21, fontWeight: '800', color: '#FFFFFF', textAlign: 'center', lineHeight: 28 },
  subSubtitle: { fontSize: 12, color: '#99F6E4', marginTop: 4 },
  incentiveCard: { width: '100%', backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(52,211,153,0.4)', padding: 16, alignItems: 'center' },
  badgeHighlight: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FCD34D', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12, gap: 4, marginBottom: 10 },
  badgeHighlightText: { color: '#064E3B', fontSize: 10, fontWeight: '900' },
  incentiveUrdu: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', textAlign: 'center', lineHeight: 22, marginBottom: 6 },
  incentiveEnglish: { color: '#D1FAE5', fontSize: 12, textAlign: 'center', fontWeight: '500' },
  gold: { color: '#FCD34D', fontWeight: '800' },
  bottom: { width: '100%', alignItems: 'center', gap: 12, paddingBottom: 10 },
  track: { width: '100%', height: 6, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 3, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#34D399', borderRadius: 3 },
  loadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 2 },
  loadText: { color: '#A7F3D0', fontSize: 11, fontWeight: '500' },
  trust: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  trustText: { color: '#6EE7B7', fontSize: 11 },
});
