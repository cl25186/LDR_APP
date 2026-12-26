import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MoodEmoji, MOOD_EMOJIS } from '../../domain/models';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing } from '../../theme/tokens';

interface Props {
  value?: MoodEmoji;
  onChange: (mood: MoodEmoji) => void;
}

export function MoodPicker({ value, onChange }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.row}>
      {MOOD_EMOJIS.map((m) => {
        const selected = value === m;
        return (
          <Pressable
            key={m}
            onPress={() => onChange(m)}
            style={[
              styles.item,
              {
                backgroundColor: selected ? colors.rose : colors.card,
                borderColor: selected ? colors.rose : colors.border,
              },
            ]}
          >
            <Text style={styles.emoji}>{m}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  item: {
    width: 42,
    height: 42,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: { fontSize: 22 },
});
