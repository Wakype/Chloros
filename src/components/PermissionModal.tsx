import React from 'react';
import {
  Linking,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';
import { PrimaryButton } from './PrimaryButton';

export interface PermissionModalProps {
  visible: boolean;
  type: 'camera' | 'gallery';
  onClose: () => void;
}

export function PermissionModal({ visible, type, onClose }: PermissionModalProps) {
  const isCamera = type === 'camera';
  const title = isCamera ? 'Izin Kamera Diperlukan' : 'Izin Galeri Diperlukan';
  const description = isCamera
    ? 'Aplikasi DaunSehat memerlukan izin akses kamera agar Anda dapat memotret daun tanaman yang akan dianalisis kesehatannya.'
    : 'Aplikasi DaunSehat memerlukan izin akses galeri foto agar Anda dapat memilih foto daun dari penyimpanan perangkat.';

  const handleOpenSettings = async () => {
    onClose();
    try {
      if (Platform.OS === 'ios') {
        await Linking.openURL('app-settings:');
      } else {
        await Linking.openSettings();
      }
    } catch {
      // Fallback
      await Linking.openSettings();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={isCamera ? 'camera-outline' : 'images-outline'}
              size={32}
              color={Colors.light.warning}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>

          <View style={styles.infoBox}>
            <Ionicons
              name="information-circle"
              size={18}
              color="#0284C7"
              style={styles.infoIcon}
            />
            <Text style={styles.infoText}>
              Buka Pengaturan perangkat Anda, pilih DaunSehat, lalu aktifkan izin{' '}
              {isCamera ? 'Kamera' : 'Foto/Media'}.
            </Text>
          </View>

          <View style={styles.buttonContainer}>
            <PrimaryButton
              title="Buka Pengaturan"
              onPress={handleOpenSettings}
              iconName="settings-outline"
              size="medium"
              style={styles.settingsButton}
            />
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Nanti Saja</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.light.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.light.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.light.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    marginBottom: 20,
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginRight: 8,
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: '#0369A1',
  },
  buttonContainer: {
    width: '100%',
    gap: 8,
  },
  settingsButton: {
    backgroundColor: Colors.light.primary,
  },
  closeButton: {
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    fontWeight: '600',
  },
});
