import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {NativeModules, Platform} from 'react-native';
import {MMKV} from 'react-native-mmkv';
import en from './en.json';
import hi from './hi.json';

const storage = new MMKV({id: 'ar-measure-store'});

const deviceLocale: string =
  Platform.OS === 'android'
    ? NativeModules.I18nManager?.localeIdentifier ?? 'en'
    : NativeModules.SettingsManager?.settings?.AppleLocale ?? 'en';

const savedLang = storage.getString('app_language');
const defaultLang =
  savedLang ?? (deviceLocale.startsWith('hi') ? 'hi' : 'en');

i18n.use(initReactI18next).init({
  resources: {
    en: {translation: en},
    hi: {translation: hi},
  },
  lng: defaultLang,
  fallbackLng: 'en',
  interpolation: {escapeValue: false},
  compatibilityJSON: 'v4',
});

export const setLanguage = (lang: string) => {
  storage.set('app_language', lang);
  i18n.changeLanguage(lang);
};

export default i18n;
