import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Palette, Radius, Space } from '@/constants/theme';

import { AppText } from './AppText';
import { Card } from './Card';
import type { IoniconName } from './Chip';

export interface EmptyStateProps {
  icon: IoniconName;
  title: string;
  body: string;
  actions?: ReactNode;
}

export function EmptyState({ icon, title, body, actions }: Readonly<EmptyStateProps>) {
  return (
    <Card style={styles.card}>
      <View style={styles.iconOuter}>
        <View style={styles.iconInner}>
          <Ionicons name={icon} size={26} color={Palette.green} />
        </View>
      </View>
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      <AppText variant="body" style={[styles.center, styles.body]}>
        {body}
      </AppText>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: Space.xxl,
    paddingHorizontal: Space.xl,
  },
  iconOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Palette.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Space.lg,
  },
  iconInner: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    backgroundColor: Palette.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  body: {
    marginTop: 6,
    maxWidth: 290,
  },
  actions: {
    marginTop: Space.xl,
    flexDirection: 'row',
    gap: Space.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
