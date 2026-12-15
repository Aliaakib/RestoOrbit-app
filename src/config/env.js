import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { HTTP_CONFIG } from './constants';

/**
 * Parses a positive integer environment value safely, falling back on invalid input.
 */
function parsePositiveInt(rawValue, fallback) {
  const parsed = Number.parseInt(rawValue, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Extracts a LAN IPv4 / local host from a Metro / Expo URI string
 * (e.g. "192.168.1.5:8081", "exp://192.168.1.5:8081", "http://192.168.1.5:8081/index.bundle").
 */
function extractLanHost(rawUri) {
  if (!rawUri || typeof rawUri !== 'string') return '';
  const withoutScheme = rawUri.trim().replace(/^[a-zA-Z+.-]+:\/\//, '');
  const hostPort = withoutScheme.split('/')[0] || '';
  const host = hostPort.split(':')[0] || '';

  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return '';
  }

  // Only rewrite localhost using LAN IPv4 / .local hosts (avoid Expo tunnel domains like *.exp.direct).
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.endsWith('.local')) {
    return host;
  }

  return '';
}

/**
 * Discovers the development machine's LAN IP when running in Expo Go / React Native dev mode.
 */
function resolveExpoDevHost() {
  const candidates = [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.__unsafeNoWarnManifest2?.extra?.expoGo?.debuggerHost,
    Constants.experienceUrl,
    Constants.linkingUri,
    NativeModules?.SourceCode?.getConstants?.()?.scriptURL,
    NativeModules?.SourceCode?.scriptURL,
  ];

  for (const candidate of candidates) {
    const host = extractLanHost(candidate);
    if (host) return host;
  }

  return '';
}

/**
 * Strips trailing slashes and resolves localhost / 127.0.0.1 in development
 * to the Metro dev machine's LAN IP (for physical iOS/Android Expo Go devices)
 * or 10.0.2.2 (for Android emulators).
 */
function normalizeBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return '';
  }

  let normalized = rawUrl.trim().replace(/\/+$/, '');
  if (__DEV__ && Platform.OS !== 'web') {
    const isLocalhostUrl = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(normalized);
    if (isLocalhostUrl) {
      const lanHost = resolveExpoDevHost();
      if (lanHost) {
        normalized = normalized.replace(
          /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i,
          `$1${lanHost}$3$4`
        );
      } else if (Platform.OS === 'android') {
        normalized = normalized.replace(
          /^(https?:\/\/)(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i,
          '$110.0.2.2$3$4'
        );
      }
    }
  }
  return normalized;
}

const rawEnv = process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? 'development' : 'production');
const apiUrl = normalizeBaseUrl(process.env.EXPO_PUBLIC_API_URL);

/**
 * Validated runtime configuration exposed to the app.
 * Note: Only non-secret EXPO_PUBLIC_* values belong in client code.
 */
export const env = Object.freeze({
  appName: Constants.expoConfig?.extra?.appName || Constants.expoConfig?.name || 'RestoOrbit',
  appVersion: Constants.expoConfig?.version || '1.0.0',
  appEnv: rawEnv,
  isDev: __DEV__ || rawEnv === 'development',
  apiUrl,
  // Runs local demo auth flow until a real backend URL is configured in .env.
  isDemoApiMode: !apiUrl || apiUrl.includes('example.com'),
  apiTimeoutMs: parsePositiveInt(
    process.env.EXPO_PUBLIC_API_TIMEOUT_MS,
    HTTP_CONFIG.DEFAULT_TIMEOUT_MS
  ),
});
