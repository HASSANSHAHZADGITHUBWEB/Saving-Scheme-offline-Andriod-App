import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import NetInfo from '@react-native-community/netinfo';
import { initDatabase } from '../src/db';
import { getPref } from '../src/settings';
import { syncAll } from '../src/sync';

initDatabase();

export default function RootLayout() {
  useEffect(() => { // auto-sync whenever the internet comes back (can be switched off in Settings)
    let was = false;
    return NetInfo.addEventListener((s) => {
      const on = !!(s.isConnected && s.isInternetReachable !== false);
      if (on && !was && getPref('autosync')) syncAll();
      was = on;
    });
  }, []);
  // native swipe is off: our own swipe (Settings -> back / forward gesture) works the same on every phone
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', gestureEnabled: false }} />
    </GestureHandlerRootView>
  );
}
