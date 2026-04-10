import React, {useState} from 'react';
import {View, Text, TouchableOpacity, StyleSheet, Switch} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Settings} from '../storage';
import {setLanguage} from '../i18n';
import {Colors, Radius} from '../theme';

export default function SettingsScreen({navigation}: any) {
  const {t} = useTranslation();
  const [unit, setUnitState] = useState<'cm' | 'in'>(Settings.getUnit());
  const [haptics, setHapticsState] = useState(Settings.getHaptics());
  const [lang, setLangState] = useState(Settings.getLanguage());

  const handleUnit = (u: 'cm' | 'in') => {
    setUnitState(u);
    Settings.setUnit(u);
  };

  const handleHaptics = (v: boolean) => {
    setHapticsState(v);
    Settings.setHaptics(v);
  };

  const handleLang = (l: string) => {
    setLangState(l);
    Settings.setLanguage(l);
    setLanguage(l);
  };

  return (
    <View style={s.container}>
      <View style={s.header}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => navigation.goBack()}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.heading}>{t('settings.title')}</Text>
      </View>

      <View style={s.section}>
        {/* Units */}
        <View style={s.row}>
          <View style={s.rowLeft}>
            <Text style={s.rowLabel}>{t('settings.units')}</Text>
            <Text style={s.rowSub}>{t('settings.units_sub')}</Text>
          </View>
          <View style={s.segmented}>
            {(['cm', 'in'] as const).map(u => (
              <TouchableOpacity
                key={u}
                style={[s.seg, unit === u && s.segActive]}
                onPress={() => handleUnit(u)}>
                <Text style={[s.segTxt, unit === u && s.segTxtActive]}>
                  {u}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Haptics */}
        <View style={s.row}>
          <View style={s.rowLeft}>
            <Text style={s.rowLabel}>{t('settings.haptics')}</Text>
            <Text style={s.rowSub}>{t('settings.haptics_sub')}</Text>
          </View>
          <Switch
            value={haptics}
            onValueChange={handleHaptics}
            trackColor={{false: Colors.lightBorder, true: Colors.teal}}
            thumbColor="#fff"
          />
        </View>

        {/* Language */}
        <View style={[s.row, {borderBottomWidth: 0}]}>
          <View style={s.rowLeft}>
            <Text style={s.rowLabel}>{t('settings.language')}</Text>
          </View>
          <View style={s.segmented}>
            {['en', 'hi'].map(l => (
              <TouchableOpacity
                key={l}
                style={[s.seg, lang === l && s.segActive]}
                onPress={() => handleLang(l)}>
                <Text style={[s.segTxt, lang === l && s.segTxtActive]}>
                  {l === 'en' ? 'EN' : 'हि'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      <Text style={s.footer}>{t('settings.stored_local')}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.lightBg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {fontSize: 20, color: Colors.textPrimary},
  heading: {fontSize: 18, fontWeight: '500', color: Colors.textPrimary},
  section: {
    marginHorizontal: 16,
    backgroundColor: Colors.lightCard,
    borderRadius: Radius.lg,
    borderWidth: 0.5,
    borderColor: Colors.lightBorder,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.lightBorder,
    gap: 12,
  },
  rowLeft: {flex: 1},
  rowLabel: {fontSize: 14, fontWeight: '500', color: Colors.textPrimary},
  rowSub: {fontSize: 11, color: Colors.textMuted, marginTop: 2},
  segmented: {flexDirection: 'row', gap: 6},
  seg: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.lightBorderStrong,
  },
  segActive: {backgroundColor: Colors.teal, borderColor: Colors.teal},
  segTxt: {fontSize: 13, color: Colors.textSecondary},
  segTxtActive: {color: Colors.tealText, fontWeight: '500'},
  footer: {
    fontSize: 11,
    color: Colors.textMuted,
    textAlign: 'center',
    marginTop: 24,
    paddingHorizontal: 32,
    lineHeight: 16,
  },
});
