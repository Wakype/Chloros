import { router } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FloatingTabBar, TabKey } from '@/components/FloatingTabBar';
import { Palette } from '@/constants/theme';
import { HistoriScreen } from '@/screens/HistoriScreen';
import { HomeScreen } from '@/screens/HomeScreen';
import { PenyakitScreen } from '@/screens/PenyakitScreen';
import { captureLeafFromCamera } from '@/utils/imagePicker';

export default function MainAppRoute() {
  const [activeTab, setActiveTab] = useState<TabKey>('beranda');

  const handleStartScan = async () => {
    const picked = await captureLeafFromCamera();
    if (!picked) return;

    router.push({
      pathname: '/scanning',
      params: {
        imageUri: encodeURIComponent(picked.finalUri),
        originalUri: encodeURIComponent(picked.originalUri),
      },
    });
  };

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.screenWrapper,
          activeTab !== 'beranda' && styles.screenHidden,
        ]}
      >
        <HomeScreen onSelectTab={setActiveTab} onStartScan={handleStartScan} />
      </View>

      <View
        style={[
          styles.screenWrapper,
          activeTab !== 'penyakit' && styles.screenHidden,
        ]}
      >
        <PenyakitScreen />
      </View>

      <View
        style={[
          styles.screenWrapper,
          activeTab !== 'histori' && styles.screenHidden,
        ]}
      >
        <HistoriScreen onStartScan={handleStartScan} />
      </View>

      <FloatingTabBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onPressScan={handleStartScan}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.bg,
  },
  screenWrapper: {
    flex: 1,
  },
  screenHidden: {
    display: 'none',
  },
});
