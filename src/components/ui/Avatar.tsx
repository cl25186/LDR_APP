import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../theme/useTheme';
import { spacing } from '../../theme/tokens';

interface Props {
  name: string;
  size?: number;
  online?: boolean;
}

const AVATAR_COLORS = ['#D96C7B', '#C792EA', '#E8A0A8', '#7C8DB5', '#E9B872'];

export function Avatar({ name, size = 44, online }: Props) {
  const { colors } = useTheme();
  const initial = (name.trim()[0] ?? '?').toUpperCase();
  const bg = AVATAR_COLORS[(initial.charCodeAt(0) ?? 0) % AVATAR_COLORS.length];
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
        <Text style={[styles.initial, { fontSize: size * 0.42 }]}>{initial}</Text>
      </View>
      {online !== undefined && (
        <View
          style={[
            styles.dot,
            {
              width: size * 0.28,
              height: size * 0.28,
              borderRadius: size * 0.14,
              backgroundColor: online ? colors.success : colors.textMuted,
              borderColor: colors.card,
            },
          ]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  initial: { color: '#FFFFFF', fontWeight: '700' },
  dot: { position: 'absolute', right: 0, bottom: 0, borderWidth: 2 },
});
