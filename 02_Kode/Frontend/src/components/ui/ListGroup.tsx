import { Children, Fragment, ReactNode, isValidElement } from 'react';
import { StyleSheet, View, ViewStyle, StyleProp } from 'react-native';

import { Palette, Radius } from '@/constants/theme';

export interface ListGroupProps {
  children: ReactNode;
  /** Left inset of the dividers (aligns with row text when rows have a leading icon) */
  dividerInset?: number;
  style?: StyleProp<ViewStyle>;
}

/** White rounded group that puts hairline dividers between its rows. */
export function ListGroup({ children, dividerInset = 16, style }: Readonly<ListGroupProps>) {
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[styles.group, style]}>
      {items.map((child, i) => (
        <Fragment key={child.key ?? i}>
          {i > 0 ? <View style={[styles.divider, { marginLeft: dividerInset }]} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: Palette.surface,
    borderRadius: Radius.lg,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Palette.line,
  },
});
