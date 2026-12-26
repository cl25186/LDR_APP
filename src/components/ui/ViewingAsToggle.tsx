import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PersonaId } from '../../domain/models';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { Avatar } from './Avatar';

/** Header-style "Viewing as" toggle used by the desktop web shell. */
export function ViewingAsToggle() {
  const { colors } = useTheme();
  const activePersona = useAppStore((s) => s.activePersona);
  const setActivePersona = useAppStore((s) => s.setActivePersona);
  const profiles = useAppStore((s) => s.profiles);
  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');

  const options: { id: PersonaId; label: string; name: string }[] = [
    { id: 'me', label: 'Me', name: me?.name ?? 'Me' },
    { id: 'partner', label: 'Maya', name: partner?.name ?? 'Maya' },
  ];

  return (
    <View style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Text style={[styles.viewing, { color: colors.textMuted }]}>Viewing as</Text>
      {options.map((opt) => {
        const active = activePersona === opt.id;
        return (
          <Pressable
            key={opt.id}
            onPress={() => setActivePersona(opt.id)}
            style={[styles.segment, { backgroundColor: active ? colors.blush : 'transparent' }]}
          >
            <Avatar name={opt.name} size={20} />
            <Text style={[styles.label, { color: active ? colors.text : colors.textMuted }]}>{opt.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, padding: 3, gap: 2 },
  viewing: { ...type.caption, marginHorizontal: spacing.sm, fontWeight: '600' },
  segment: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 6 },
  label: { ...type.caption, fontWeight: '700' },
});
