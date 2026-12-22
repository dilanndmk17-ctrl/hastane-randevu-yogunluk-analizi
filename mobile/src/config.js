import { NativeModules, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

function resolveApiUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (Platform.OS !== 'web') {
    const scriptURL = NativeModules?.SourceCode?.scriptURL || '';
    const match = scriptURL.match(/^https?:\/\/([^:/]+)/);
    if (match && match[1]) {
      return `http://${match[1]}:8000`;
    }
  }
  return 'http://127.0.0.1:8000';
}

export const API_URL = resolveApiUrl();

const SESSION_KEY = 'hastane_session_v1';

export async function saveSession(sessionObj) {
  const raw = JSON.stringify(sessionObj);
  if (Platform.OS === 'web') {
    try { localStorage.setItem(SESSION_KEY, raw); } catch {}
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, raw);
}

export async function loadSession() {
  try {
    const raw =
      Platform.OS === 'web'
        ? localStorage.getItem(SESSION_KEY)
        : await SecureStore.getItemAsync(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function clearSession() {
  try {
    if (Platform.OS === 'web') {
      localStorage.removeItem(SESSION_KEY);
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  } catch {}
}

export const TIME_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30',
];

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.lang = 'tr';
  document.documentElement.setAttribute('translate', 'no');
}

export const getNextDays = (count = 15) => {
  const days = [];
  const gunAdlari = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')} ${gunAdlari[d.getDay()]}`;
    days.push({ iso, label });
  }
  return days;
};

export const getDensityStyle = (pct = 0) => {
  if (pct >= 80) return { bg: '#EF4444', text: '#FFFFFF', label: 'Çok Yoğun' };
  if (pct >= 50) return { bg: '#F97316', text: '#FFFFFF', label: 'Orta Yoğun' };
  return { bg: '#FACC15', text: '#1E293B', label: 'Az Yoğun' };
};

export const calcEstimatedTime = (saatStr = '09:00', diffMin = 0) => {
  const [h, m] = saatStr.split(':').map(Number);
  const total = h * 60 + m + (diffMin || 0);
  const nh = Math.floor((((total % 1440) + 1440) % 1440) / 60);
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
};

export const authHeaders = (token) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});
