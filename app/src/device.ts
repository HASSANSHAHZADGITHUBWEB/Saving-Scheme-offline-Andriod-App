import * as Device from 'expo-device';
import * as Application from 'expo-application';
import { Platform } from 'react-native';

// Collected automatically and attached to every attendance / registration form.
export function deviceInfo(): string {
  let id = '';
  try { if (Platform.OS === 'android') id = Application.getAndroidId() ?? ''; } catch {}
  return JSON.stringify({ brand: Device.brand, model: Device.modelName, os: `${Device.osName ?? Platform.OS} ${Device.osVersion ?? ''}`.trim(),
    app_version: Application.nativeApplicationVersion ?? 'dev', device_id: id });
}
