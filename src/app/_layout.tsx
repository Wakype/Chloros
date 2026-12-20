import '@/utils/installLocalStorage';

import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AnimatedSplash } from '@/components/AnimatedSplash';
import { Palette } from '@/constants/theme';
import { installImageStorageAdapter } from '@/utils/imageStorage';

installImageStorageAdapter();
SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ duration: 200, fade: true });

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    });
  const [splashDone, setSplashDone] = useState(false);

  // The animated overlay is drawn over the app; once it is on screen the
  // native (static) splash can go — both show the same leaf at the same spot.
  const handleOverlayReady = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  // Keep the native splash until fonts resolve (or fail — never block forever).
  if (!fontsLoaded && !fontError) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <StatusBar style={splashDone ? 'dark' : 'light'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Palette.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Beranda' }} />
        <Stack.Screen
          name="scanning"
          options={{ title: 'Memindai', gestureEnabled: false, animation: 'fade' }}
        />
        <Stack.Screen
          name="camera"
          options={{ title: 'Kamera', animation: 'fade', contentStyle: { backgroundColor: Palette.night } }}
        />
        <Stack.Screen name="result" options={{ title: 'Hasil Analisis' }} />
        <Stack.Screen name="settings" options={{ title: 'Pengaturan' }} />
      </Stack>
      {splashDone ? null : (
        <AnimatedSplash onReady={handleOverlayReady} onFinish={handleSplashFinish} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Palette.night,
  },
});
