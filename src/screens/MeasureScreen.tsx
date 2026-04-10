import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Pressable,
  Vibration,
  TextInput,
} from 'react-native';
import {
  ViroARScene,
  ViroNode,
  ViroSphere,
  ViroPolyline,
  ViroMaterials,
  ViroARPlane,
  ViroARSceneNavigator,
} from '@reactvision/react-viro';
import { useTranslation } from 'react-i18next';
import { MeasurementStore, Settings } from '../storage';
import { Colors, Radius } from '../theme';
import { PermissionsAndroid, Platform, Alert } from 'react-native';

type ARState = 'scanning' | 'ready' | 'placing' | 'done' | 'lost';
type Accuracy = 'good' | 'fair' | 'low';
type Vec3 = [number, number, number];

function dist(a: Vec3, b: Vec3): number {
  return (
    Math.sqrt(
      Math.pow(b[0] - a[0], 2) +
        Math.pow(b[1] - a[1], 2) +
        Math.pow(b[2] - a[2], 2),
    ) * 100
  ); // metres → cm
}

// ── AR Scene component (must be defined outside render) ──────────
function MeasureARScene({
  onReady,
  onPlace,
  arState,
}: {
  onReady: () => void;
  onPlace: (pos: Vec3) => void;
  arState: ARState;
}) {
  const [startPt, setStartPt] = useState<Vec3 | null>(null);
  const planeFound = useRef(false);

  const handlePlaneTap = useCallback(
    (_planePos: Vec3, source: any) => {
      if (arState !== 'ready' && arState !== 'placing') return;
      const pos: Vec3 = source?.position ?? [0, 0, -0.5];
      onPlace(pos);
      setStartPt(prev => (prev ? prev : pos));
    },
    [arState, onPlace],
  );

  return (
    <ViroARScene
      onTrackingUpdated={(state: any) => {
        // state 3 = TRACKING_NORMAL
        if (state === 3 && !planeFound.current) {
          planeFound.current = true;
          onReady();
        }
      }}
    >
      <ViroARPlane
        minHeight={0.05}
        minWidth={0.05}
        alignment="Horizontal"
        onClick={handlePlaneTap}
      >
        {startPt && (
          <ViroNode position={startPt}>
            <ViroSphere
              radius={0.012}
              materials={['tealMat']}
              position={[0, 0, 0]}
            />
          </ViroNode>
        )}
      </ViroARPlane>
    </ViroARScene>
  );
}
const makeScene = (
  onReady: () => void,
  onPlace: (pos: Vec3) => void,
  arState: ARState,
) =>
  function ARSceneWrapper() {
    return (
      <MeasureARScene onReady={onReady} onPlace={onPlace} arState={arState} />
    );
  };
// ── Main screen ──────────────────────────────────────────────────
export default function MeasureScreen({ navigation }: any) {
  const { t } = useTranslation();
  const [arState, setArState] = useState<ARState>('scanning');
  const [points, setPoints] = useState<Vec3[]>([]);
  const [value, setValue] = useState<number | null>(null);
  const [accuracy] = useState<Accuracy>('good');
  const [showSnack, setShowSnack] = useState(false);
  const [showLabel, setShowLabel] = useState(false);
  const [labelText, setLabelText] = useState('');
  const [savedId, setSavedId] = useState<string | null>(null);

  const snackAnim = useRef(new Animated.Value(0)).current;
  const snackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const unit = Settings.getUnit();

  useEffect(() => {
    const requestCamera = async () => {
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'This app needs camera access for AR measurement.',
            buttonPositive: 'Allow',
            buttonNegative: 'Deny',
          },
        );

        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(
            'Camera Required',
            'Please enable camera permission in your phone settings to use AR.',
            [{ text: 'OK', onPress: () => navigation.goBack() }],
          );
        }
      }
    };

    requestCamera();
  }, []);
  const onReady = useCallback(() => {
    setArState('ready');
  }, []);

  const onPlace = useCallback(
    (pos: Vec3) => {
      setPoints(prev => {
        if (prev.length === 0) {
          setArState('placing');
          if (Settings.getHaptics()) Vibration.vibrate(40);
          return [pos];
        }
        if (prev.length === 1) {
          const cm = dist(prev[0], pos);
          const display =
            unit === 'cm'
              ? parseFloat(cm.toFixed(1))
              : parseFloat((cm / 2.54).toFixed(1));
          setValue(display);
          setArState('done');
          if (Settings.getHaptics()) Vibration.vibrate([0, 40, 60, 60]);

          // Auto-save
          const saved = MeasurementStore.add({
            value: display,
            unit,
            label: '',
            accuracy: 'good',
          });
          setSavedId(saved.id);
          showSnackbar();
          return [...prev, pos];
        }
        return prev;
      });
    },
    [unit],
  );
  const sceneRef = useRef(makeScene(onReady, onPlace, arState));

  // Update when callbacks change
  useEffect(() => {
    sceneRef.current = makeScene(onReady, onPlace, arState);
  }, [onReady, onPlace, arState]);

  useEffect(() => {
    // Register the teal material once at module level
    ViroMaterials.createMaterials({
      tealMat: {
        diffuseColor: '#00C9A7',
      },
    });
  }, []);
  const showSnackbar = () => {
    setShowSnack(true);
    Animated.spring(snackAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
    snackTimer.current = setTimeout(() => dismissSnack(), 4000);
  };

  const dismissSnack = () => {
    if (snackTimer.current) clearTimeout(snackTimer.current);
    Animated.timing(snackAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setShowSnack(false));
  };
  console.log(sceneRef.current);
  const saveLabel = () => {
    if (savedId && labelText.trim()) {
      MeasurementStore.updateLabel(savedId, labelText.trim());
    }
    setShowLabel(false);
    setLabelText('');
  };

  const reset = () => {
    setPoints([]);
    setValue(null);
    setShowSnack(false);
    setShowLabel(false);
    setArState('scanning');
  };

  const accColor =
    accuracy === 'good'
      ? Colors.teal
      : accuracy === 'fair'
      ? Colors.amber
      : Colors.red;
  const accBg =
    accuracy === 'good'
      ? Colors.tealGhost
      : accuracy === 'fair'
      ? Colors.amberBg
      : Colors.redBg;
  const accLabel =
    accuracy === 'good'
      ? t('camera.good')
      : accuracy === 'fair'
      ? t('camera.fair')
      : t('camera.low');

  const altValue =
    value !== null
      ? unit === 'cm'
        ? `${parseFloat((value / 2.54).toFixed(1))} in`
        : `${parseFloat((value * 2.54).toFixed(1))} cm`
      : null;
  console.log(arState);
  return (
    <View style={s.container}>
      {/* AR View fills entire screen */}
      <ViroARSceneNavigator
        autofocus
        initialScene={{ scene: sceneRef.current }}
        style={StyleSheet.absoluteFill}
      />

      {/* Top navigation bar */}
      <View style={s.topBar}>
        <TouchableOpacity
          style={s.navBtn}
          onPress={() => navigation.navigate('History')}
        >
          <Text style={s.navIcon}>☰</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={s.navBtn}
          onPress={() => navigation.navigate('Settings')}
        >
          <Text style={s.navIcon}>⚙</Text>
        </TouchableOpacity>
      </View>

      {/* Scanning state overlay */}
      {arState === 'scanning' && (
        <View style={s.centreHint} pointerEvents="none">
          <View style={s.scanRing} />
          <Text style={s.hintText}>{t('camera.move_phone')}</Text>
        </View>
      )}

      {/* Ready — tap hint */}
      {arState === 'ready' && (
        <Pressable
          style={s.centreHint}
          pointerEvents="none"
          onPress={() => onReady()}
        >
          <View style={s.readyRing} />
          <Text style={[s.hintText, { color: Colors.teal }]}>
            {t('camera.ready')}
          </Text>
        </Pressable>
      )}

      {/* Placing second point */}
      {arState === 'placing' && (
        <View style={s.bottomHint} pointerEvents="none">
          <Text style={[s.hintText, { color: Colors.teal }]}>
            {t('camera.tap_end')}
          </Text>
        </View>
      )}

      {/* Result card */}
      {arState === 'done' && value !== null && (
        <View style={s.resultCard}>
          <View style={s.resultRow}>
            <Text style={s.resultValue}>{value}</Text>
            <Text style={s.resultUnit}>{unit}</Text>
            <View
              style={[
                s.accBadge,
                {
                  backgroundColor: accBg,
                  borderColor: accColor + '55',
                },
              ]}
            >
              <View style={[s.accDot, { backgroundColor: accColor }]} />
              <Text style={[s.accText, { color: accColor }]}>{accLabel}</Text>
            </View>
          </View>
          {altValue && <Text style={s.resultAlt}>= {altValue}</Text>}
          <TouchableOpacity style={s.primaryBtn} onPress={reset}>
            <Text style={s.primaryTxt}>{t('result.measure_again')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Auto-save snackbar */}
      {showSnack && (
        <Animated.View
          style={[
            s.snackbar,
            {
              transform: [
                {
                  translateY: snackAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [80, 0],
                  }),
                },
              ],
              opacity: snackAnim,
            },
          ]}
        >
          {!showLabel ? (
            <>
              <Text style={s.snackTitle}>{t('result.saved')}</Text>
              <View style={s.snackBtns}>
                <TouchableOpacity
                  style={s.snackBtnPrimary}
                  onPress={() => {
                    dismissSnack();
                    setShowLabel(true);
                  }}
                >
                  <Text style={s.snackBtnPrimaryTxt}>
                    {t('result.add_name')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.snackBtnGhost}
                  onPress={dismissSnack}
                >
                  <Text style={s.snackBtnGhostTxt}>{t('result.ok')}</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <TextInput
                style={s.labelInput}
                placeholder="e.g. Sofa, Door..."
                placeholderTextColor={Colors.textMuted}
                value={labelText}
                onChangeText={setLabelText}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={saveLabel}
              />
              <TouchableOpacity style={s.primaryBtn} onPress={saveLabel}>
                <Text style={s.primaryTxt}>Save name</Text>
              </TouchableOpacity>
            </>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.cameraBg },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 52,
    paddingBottom: 8,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.cardDark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: { color: Colors.textMuted, fontSize: 17 },
  centreHint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  bottomHint: {
    position: 'absolute',
    bottom: 180,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  scanRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: Colors.cardDarkBorder,
    borderStyle: 'dashed',
  },
  readyRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2.5,
    borderColor: Colors.teal,
  },
  hintText: {
    color: Colors.textMuted,
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  resultCard: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.cardDark,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 40,
    borderTopWidth: 0.5,
    borderColor: Colors.cardDarkBorder,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 40,
    fontWeight: '500',
    color: Colors.textOnCamera,
  },
  resultUnit: { fontSize: 20, color: Colors.textMuted },
  accBadge: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 0.5,
  },
  accDot: { width: 7, height: 7, borderRadius: 4 },
  accText: { fontSize: 12, fontWeight: '500' },
  resultAlt: { fontSize: 13, color: Colors.textMuted, marginBottom: 16 },
  primaryBtn: {
    backgroundColor: Colors.teal,
    borderRadius: Radius.lg,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryTxt: { color: Colors.tealText, fontWeight: '500', fontSize: 16 },
  snackbar: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 16,
    backgroundColor: Colors.cardDark,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 0.5,
    borderColor: Colors.cardDarkBorder,
    gap: 10,
  },
  snackTitle: {
    color: Colors.textOnCamera,
    fontSize: 13,
    fontWeight: '500',
  },
  snackBtns: { flexDirection: 'row', gap: 8 },
  snackBtnPrimary: {
    flex: 1,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: Colors.tealGhost,
    borderWidth: 0.5,
    borderColor: Colors.tealGhostBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snackBtnPrimaryTxt: { color: Colors.teal, fontSize: 12, fontWeight: '500' },
  snackBtnGhost: {
    flex: 1,
    height: 34,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.cardDarkBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snackBtnGhostTxt: { color: Colors.textMuted, fontSize: 12 },
  labelInput: {
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 0.5,
    borderColor: Colors.teal,
    paddingHorizontal: 12,
    color: Colors.textOnCamera,
    fontSize: 14,
  },
});
