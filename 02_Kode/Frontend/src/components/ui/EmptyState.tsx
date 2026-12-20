import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Space } from '@/constants/theme';

import { AppText } from './AppText';
import { Card } from './Card';
import type { IoniconName } from './Chip';
import { IconCircle } from './IconCircle';

export interface EmptyStateProps {
  icon: IoniconName;
  title: string;
  body: string;
  actions?: ReactNode;
}

export function EmptyState({ icon, title, body, actions }: Readonly<EmptyStateProps>) {
  return (
    <Card style={styles.card}>
      <IconCircle icon={icon} size={56} />
      <AppText variant="heading" style={[styles.center, styles.title]}>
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
    paddingVertical: Space.xxl + 4,
    paddingHorizontal: Space.xl,
  },
  center: {
    textAlign: 'center',
  },
  title: {
    marginTop: Space.lg,
  },
  body: {
    marginTop: 4,
    maxWidth: 280,
  },
  actions: {
    marginTop: Space.xl,
    flexDirection: 'row',
    gap: Space.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
});
