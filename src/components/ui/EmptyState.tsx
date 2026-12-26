import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { spacing, type } from '../../theme/tokens';

interface Props {
  emoji: string;
  title: string;
  body: string;
  action?: React.ReactNode;
}

export function EmptyState({ emoji, title, body, action }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <Text style={styles.emoji}>{emoji}</Text>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>{body}</Text>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xl, paddingHorizontal: spacing.lg },
  emoji: { fontSize: 40, marginBottom: spacing.sm },
  title: { ...type.title, marginBottom: spacing.xs, textAlign: 'center' },
  body: { ...type.body, textAlign: 'center' },
});
