import React from 'react';
import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/theme';

export interface PrimaryButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  size?: 'small' | 'medium' | 'large';
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export function PrimaryButton({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  iconName,
  iconPosition = 'left',
  size = 'large',
  fullWidth = true,
  style,
  textStyle,
}: PrimaryButtonProps) {
  const isInteractive = !disabled && !loading;

  const getContainerStyle = (): ViewStyle[] => {
    const list: ViewStyle[] = [styles.base];

    if (fullWidth) {
      list.push(styles.fullWidth);
    }

    // Size
    if (size === 'small') list.push(styles.sizeSmall);
    else if (size === 'medium') list.push(styles.sizeMedium);
    else list.push(styles.sizeLarge);

    // Variant
    switch (variant) {
      case 'primary':
        list.push(styles.variantPrimary);
        break;
      case 'secondary':
        list.push(styles.variantSecondary);
        break;
      case 'outline':
        list.push(styles.variantOutline);
        break;
      case 'ghost':
        list.push(styles.variantGhost);
        break;
      case 'danger':
        list.push(styles.variantDanger);
        break;
    }

    if (disabled) {
      list.push(styles.disabled);
    }

    return list;
  };

  const getTextColor = (): string => {
    if (disabled) {
      return '#94A3B8';
    }
    switch (variant) {
      case 'primary':
        return '#FFFFFF';
      case 'secondary':
        return Colors.light.primaryDark;
      case 'outline':
        return Colors.light.primary;
      case 'ghost':
        return Colors.light.textSecondary;
      case 'danger':
        return '#FFFFFF';
      default:
        return '#FFFFFF';
    }
  };

  const textColor = getTextColor();
  const iconSize = size === 'small' ? 16 : size === 'medium' ? 18 : 20;

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      onPress={onPress}
      disabled={!isInteractive}
      style={[getContainerStyle(), style]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !isInteractive }}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor}
          style={styles.spinner}
        />
      ) : (
        <View style={styles.contentRow}>
          {iconName && iconPosition === 'left' && (
            <Ionicons
              name={iconName}
              size={iconSize}
              color={textColor}
              style={styles.iconLeft}
            />
          )}
          <Text
            style={[
              styles.textBase,
              size === 'small' && styles.textSmall,
              size === 'large' && styles.textLarge,
              { color: textColor },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconName && iconPosition === 'right' && (
            <Ionicons
              name={iconName}
              size={iconSize}
              color={textColor}
              style={styles.iconRight}
            />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  fullWidth: {
    width: '100%',
  },
  sizeSmall: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  sizeMedium: {
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
  },
  sizeLarge: {
    paddingVertical: 15,
    paddingHorizontal: 22,
    borderRadius: 14,
  },
  variantPrimary: {
    backgroundColor: Colors.light.primary,
    shadowColor: Colors.light.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  variantSecondary: {
    backgroundColor: Colors.light.primaryLight,
  },
  variantOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.light.primary,
  },
  variantGhost: {
    backgroundColor: 'transparent',
  },
  variantDanger: {
    backgroundColor: Colors.light.danger,
    shadowColor: Colors.light.danger,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  disabled: {
    backgroundColor: '#E2E8F0',
    borderColor: '#E2E8F0',
    shadowOpacity: 0,
    elevation: 0,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
  textBase: {
    fontWeight: '600',
    fontSize: 15,
    textAlign: 'center',
  },
  textSmall: {
    fontSize: 13,
  },
  textLarge: {
    fontSize: 16,
    letterSpacing: 0.2,
  },
  spinner: {
    paddingVertical: 2,
  },
});
