import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'react-native';
import { MMKV } from 'react-native-mmkv';

// Import i18n before any screen that uses translations
import './src/i18n';

import OnboardingScreen from './src/screens/OnboardingScreen';
import MeasureScreen from './src/screens/MeasureScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const storage = new MMKV({ id: 'ar-measure-store' });
const Stack = createNativeStackNavigator();

export default function App() {
  const [ready, setReady] = useState(false);
  const [hasOnboarded, setHasOnboarded] = useState(false);

  useEffect(() => {
    setHasOnboarded(storage.getBoolean('onboarding_done') ?? false);
    setReady(true);
  }, []);

  if (!ready) return null;

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#0A0F14" />
      <Stack.Navigator
        screenOptions={{ headerShown: false, animation: 'fade' }}
      >
        {!hasOnboarded && (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        )}
        <Stack.Screen name="Measure" component={MeasureScreen} />
        <Stack.Screen name="History" component={HistoryScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
