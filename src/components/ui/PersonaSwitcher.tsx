import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { PersonaId } from '../../domain/models';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';

export function PersonaSwitcher() {
  const { colors } = useTheme();
  const activePersona = useAppStore((s) => s.activePersona);
  const setActivePersona = useAppStore((s) => s.setActivePersona);
  const profiles = useAppStore((s) => s.profiles);
  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');

  if (Platform.OS === 'web') return null; // desktop header has ViewingAsToggle

  const options: { id: PersonaId; label: string }[] = [
    { id: 'me', label: me?.name ?? 'Me' },
    { id: 'partner', label: partner?.name ?? 'Partner' },
  ];

  return (
    <View style={[styles.wrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {options.map((opt) => {
        const active = activePersona === opt.id;
        return (
          <Pressable
            key={opt.id}
            onPress={() => setActivePersona(opt.id)}
            style={[styles.segment, { backgroundColor: active ? colors.rose : 'transparent' }]}
          >
            <Text style={[styles.label, { color: active ? '#FFFFFF' : colors.textMuted }]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    borderRadius: radius.pill,
    borderWidth: 1,
    padding: 3,
    alignSelf: 'center',
  },
  segment: { borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  label: { ...type.caption, fontWeight: '700' },
});
