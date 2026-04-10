import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  PermissionsAndroid,
  Platform,
  Alert,
} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Settings} from '../storage';
import {setLanguage} from '../i18n';
import {Colors, Radius} from '../theme';

type Props = {navigation: any};

export default function OnboardingScreen({navigation}: Props) {
  const {t} = useTranslation();
  const [step, setStep] = useState(0);
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const [lang, setLang] = useState('en');

  const pickLang = (l: string) => {
    setLang(l);
    setLanguage(l);
  };

  const requestCamera = async () => {
    if (Platform.OS === 'android') {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: 'Camera needed',
          message: t('onboarding.slide2_body'),
          buttonPositive: t('onboarding.slide2_allow'),
          buttonNegative: t('onboarding.slide2_skip'),
        },
      );
      if (result !== PermissionsAndroid.RESULTS.GRANTED) {
        Alert.alert(
          'Camera needed',
          'Please allow camera in phone settings to use this app.',
          [{text: 'OK'}],
        );
        return;
      }
    }
    setStep(2);
  };

  const finish = () => {
    Settings.setUnit(unit);
    Settings.setOnboarded();
    navigation.replace('Measure');
  };

  const Dots = ({active}: {active: number}) => (
    <View style={s.dots}>
      {[0, 1, 2].map(i => (
        <View key={i} style={[s.dot, i === active && s.dotActive]} />
      ))}
    </View>
  );

  // ── Step 0: Welcome + language pick ──────────────────────────
  if (step === 0) {
    return (
      <View style={s.container}>
        <View style={s.center}>
          <View style={s.iconBox}>
            <Text style={s.iconEmoji}>📐</Text>
          </View>
          <Text style={s.title}>{t('onboarding.slide1_title')}</Text>
          <Text style={s.body}>{t('onboarding.slide1_body')}</Text>
        </View>

        <Dots active={0} />

        <View style={s.langRow}>
          {['en', 'hi'].map(l => (
            <TouchableOpacity
              key={l}
              style={[s.langBtn, lang === l && s.langBtnActive]}
              onPress={() => pickLang(l)}
              activeOpacity={0.75}>
              <Text style={[s.langTxt, lang === l && s.langTxtActive]}>
                {l === 'en' ? 'English' : 'हिंदी'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={s.primaryBtn}
          onPress={() => setStep(1)}
          activeOpacity={0.85}>
          <Text style={s.primaryTxt}>{t('onboarding.next')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Step 1: Camera permission ─────────────────────────────────
  if (step === 1) {
    return (
      <View style={s.container}>
        <View style={s.center}>
          <View style={s.iconBox}>
            <Text style={s.iconEmoji}>📷</Text>
          </View>
          <Text style={s.title}>{t('onboarding.slide2_title')}</Text>
          <Text style={s.body}>{t('onboarding.slide2_body')}</Text>
        </View>

        <Dots active={1} />

        <TouchableOpacity
          style={s.primaryBtn}
          onPress={requestCamera}
          activeOpacity={0.85}>
          <Text style={s.primaryTxt}>{t('onboarding.slide2_allow')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.ghostBtn}
          onPress={() => setStep(2)}
          activeOpacity={0.75}>
          <Text style={s.ghostTxt}>{t('onboarding.slide2_skip')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Step 2: Unit preference ───────────────────────────────────
  return (
    <View style={s.container}>
      <View style={s.center}>
        <Text style={s.title}>{t('onboarding.slide3_title')}</Text>
        <View style={s.unitRow}>
          {(['cm', 'in'] as const).map(u => (
            <TouchableOpacity
              key={u}
              style={[s.unitBtn, unit === u && s.unitBtnActive]}
              onPress={() => setUnit(u)}
              activeOpacity={0.8}>
              <Text style={[s.unitTxt, unit === u && s.unitTxtActive]}>
                {u === 'cm'
                  ? t('onboarding.slide3_cm')
                  : t('onboarding.slide3_in')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={s.hint}>{t('onboarding.slide3_auto')}</Text>
      </View>

      <Dots active={2} />

      <TouchableOpacity
        style={s.primaryBtn}
        onPress={finish}
        activeOpacity={0.85}>
        <Text style={s.primaryTxt}>{t('onboarding.start')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.lightBg,
    padding: 24,
    paddingBottom: 52,
    justifyContent: 'flex-end',
  },
  center: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  iconBox: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: Colors.tealGhost,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  iconEmoji: {fontSize: 36},
  title: {
    fontSize: 24,
    fontWeight: '500',
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  body: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  hint: {fontSize: 12, color: Colors.textMuted, marginTop: 12, textAlign: 'center'},
  dots: {flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 28},
  dot: {width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.lightBorder},
  dotActive: {width: 18, borderRadius: 3, backgroundColor: Colors.teal},
  primaryBtn: {
    backgroundColor: Colors.teal,
    borderRadius: Radius.lg,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  primaryTxt: {color: Colors.tealText, fontWeight: '500', fontSize: 16},
  ghostBtn: {
    borderWidth: 0.5,
    borderColor: Colors.lightBorderStrong,
    borderRadius: Radius.lg,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ghostTxt: {color: Colors.textSecondary, fontSize: 15},
  langRow: {flexDirection: 'row', gap: 10, marginBottom: 24},
  langBtn: {
    flex: 1,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.lightBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langBtnActive: {backgroundColor: Colors.teal, borderColor: Colors.teal},
  langTxt: {fontSize: 14, color: Colors.textSecondary},
  langTxtActive: {color: Colors.tealText, fontWeight: '500'},
  unitRow: {flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 8},
  unitBtn: {
    flex: 1,
    height: 50,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.lightBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unitBtnActive: {backgroundColor: Colors.teal, borderColor: Colors.teal},
  unitTxt: {fontSize: 14, color: Colors.textSecondary},
  unitTxtActive: {color: Colors.tealText, fontWeight: '500'},
});
