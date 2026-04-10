import {MMKV} from 'react-native-mmkv';

// react-native-mmkv v3: constructor takes optional config object
const storage = new MMKV({id: 'ar-measure-store'});

export interface Measurement {
  id: string;
  value: number;
  unit: 'cm' | 'in';
  label: string;
  accuracy: 'good' | 'fair' | 'low';
  timestamp: number;
}

const KEY = 'measurements_v1';

const load = (): Measurement[] => {
  try {
    const raw = storage.getString(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const persist = (list: Measurement[]) =>
  storage.set(KEY, JSON.stringify(list));

export const MeasurementStore = {
  getAll: (): Measurement[] =>
    load().sort((a, b) => b.timestamp - a.timestamp),

  add(m: Omit<Measurement, 'id' | 'timestamp'>): Measurement {
    const item: Measurement = {
      ...m,
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    const list = load();
    list.push(item);
    persist(list);
    return item;
  },

  updateLabel(id: string, label: string) {
    persist(load().map(m => (m.id === id ? {...m, label} : m)));
  },

  delete(id: string) {
    persist(load().filter(m => m.id !== id));
  },

  clear() {
    storage.delete(KEY);
  },

  toCSV(): string {
    const header = 'Label,Value,Unit,Accuracy,Date\n';
    const rows = load()
      .sort((a, b) => b.timestamp - a.timestamp)
      .map(m => {
        const d = new Date(m.timestamp).toLocaleDateString('en-IN');
        const label = (m.label || 'No name').replace(/"/g, '""');
        return `"${label}",${m.value.toFixed(1)},${m.unit},${m.accuracy},${d}`;
      })
      .join('\n');
    return header + rows;
  },
};

export const Settings = {
  getUnit: (): 'cm' | 'in' =>
    (storage.getString('unit') as 'cm' | 'in') ?? 'cm',
  setUnit: (u: 'cm' | 'in') => storage.set('unit', u),
  getHaptics: (): boolean => storage.getBoolean('haptics') ?? true,
  setHaptics: (v: boolean) => storage.set('haptics', v),
  getLanguage: (): string => storage.getString('app_language') ?? 'en',
  setLanguage: (l: string) => storage.set('app_language', l),
  isOnboarded: (): boolean =>
    storage.getBoolean('onboarding_done') ?? false,
  setOnboarded: () => storage.set('onboarding_done', true),
};
