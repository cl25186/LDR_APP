import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { Precision } from '../../domain/models';
import { clock, shortZone } from '../../services/time';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Web preview of the Map tab — no native react-native-maps on web. */
export function MapScreen() {
  const { colors } = useTheme();
  const [unit, setUnit] = useState<'mi' | 'km'>('mi');
  const profiles = useAppStore((s) => s.profiles);
  const locations = useAppStore((s) => s.locations);
  const activePersona = useAppStore((s) => s.activePersona);
  const setLocationSharing = useAppStore((s) => s.setLocationSharing);
  const setPrecision = useAppStore((s) => s.setPrecision);

  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');
  const meLoc = locations.find((l) => l.userId === 'me');
  const partnerLoc = locations.find((l) => l.userId === 'partner');
  const distanceKm =
    meLoc && partnerLoc ? haversineKm(meLoc.lat, meLoc.lon, partnerLoc.lat, partnerLoc.lon) : null;
  const distance = distanceKm ? (unit === 'mi' ? distanceKm * 0.621371 : distanceKm) : null;

  const nowIso = new Date().toISOString();
  const sharing = locations.find((l) => l.userId === activePersona)?.sharingEnabled ?? false;
  const precision = locations.find((l) => l.userId === activePersona)?.precision ?? 'city';

  return (
    <Screen scroll>
      <PersonaSwitcher />
      <Text style={[styles.overline, { color: colors.textMuted, marginTop: spacing.lg }]}>Your space</Text>
      <Text style={[styles.title, { color: colors.text }]}>Where we are</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>Two places, one little world.</Text>

      <Card style={{ marginTop: spacing.xl, padding: 0, overflow: 'hidden' }}>
        <View style={styles.mapHeader}>
          <Text style={[styles.mapTitle, { color: colors.text }]}>Between us</Text>
          <View style={styles.unitRow}>
            {(['mi', 'km'] as const).map((u) => (
              <Text
                key={u}
                onPress={() => setUnit(u)}
                style={[styles.unitPill, { color: unit === u ? '#FFFFFF' : colors.textMuted, backgroundColor: unit === u ? colors.rose : colors.background }]}
              >
                {u}
              </Text>
            ))}
          </View>
        </View>

        <View style={[styles.fakeMap, { backgroundColor: colors.blush }]}>
          <View style={[styles.mapLine, { backgroundColor: colors.rose }]} />
          <MapPin emoji="📍" label={me?.name ?? 'Alex'} city={meLoc?.city} top="16%" left="16%" color={colors.roseDeep} />
          <MapPin emoji="📍" label={partner?.name ?? 'Maya'} city={partnerLoc?.city} top="64%" left="62%" color={colors.asleep} />
          <View style={[styles.mapNote, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              Web preview — native maps appear in the iOS/Android build
            </Text>
          </View>
        </View>

        <View style={[styles.mapFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.distance, { color: colors.text }]}>
            {distance ? `${Math.round(distance).toLocaleString()} ${unit} apart` : 'Distance unavailable'}
          </Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>
            {meLoc?.city ?? '?'} → {partnerLoc?.city ?? '?'}
          </Text>
        </View>
      </Card>

      <SectionHeader title="Local times" />
      <Card>
        <TimeRow name={`${me?.name ?? 'Alex'} (you)`} time={me ? clock(nowIso, me.timeZone) : '--'} zone={me ? shortZone(me.timeZone) : ''} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <TimeRow name={partner?.name ?? 'Maya'} time={partner ? clock(nowIso, partner.timeZone) : '--'} zone={partner ? shortZone(partner.timeZone) : ''} />
      </Card>

      <SectionHeader title="Location sharing" />
      <Card>
        <Text style={[styles.muted, { color: colors.textMuted, marginBottom: spacing.md }]}>
          These settings only affect the demo on this browser.
        </Text>
        <View style={styles.rowBetween}>
          <Text style={[styles.heading, { color: colors.text }]}>Share my location: {sharing ? 'On' : 'Off'}</Text>
          <Text onPress={() => setLocationSharing(!sharing)} style={{ fontSize: 26 }}>
            {sharing ? '🟢' : '⚪'}
          </Text>
        </View>
        <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
          <Text style={[styles.heading, { color: colors.text }]}>Precision</Text>
          <View style={styles.precisionRow}>
            {(['city', 'precise'] as Precision[]).map((p) => (
              <Text
                key={p}
                onPress={() => setPrecision(p)}
                style={[styles.precisionPill, { backgroundColor: precision === p ? colors.rose : colors.background, color: precision === p ? '#FFFFFF' : colors.text, borderColor: colors.border }]}
              >
                {p === 'city' ? 'City' : 'Precise'}
              </Text>
            ))}
          </View>
        </View>
      </Card>
    </Screen>
  );
}

function MapPin({ emoji, label, city, top, left, color }: { emoji: string; label: string; city?: string; top: string; left: string; color: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pinWrap, { top, left }]}>
      <Text style={styles.pinEmoji}>{emoji}</Text>
      <View style={[styles.pinLabel, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.pinTitle, { color }]}>{label}</Text>
        {city ? <Text style={[styles.muted, { color: colors.textMuted }]}>{city}</Text> : null}
      </View>
    </View>
  );
}

function TimeRow({ name, time, zone }: { name: string; time: string; zone: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rowBetween}>
      <View>
        <Text style={[styles.heading, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{zone} · ☀️</Text>
      </View>
      <Text style={[styles.time, { color: colors.text }]}>{time}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  overline: { ...type.overline },
  title: { ...type.title, marginTop: spacing.xs },
  subtitle: { ...type.body, marginTop: spacing.xs },
  mapHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, paddingBottom: spacing.md },
  mapTitle: { ...type.heading },
  unitRow: { flexDirection: 'row', gap: 4 },
  unitPill: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4, fontWeight: '700', fontSize: 12, overflow: 'hidden' },
  fakeMap: { height: 260, position: 'relative', overflow: 'hidden' },
  mapLine: { position: 'absolute', width: 1.5, height: '58%', transform: [{ rotate: '26deg' }], top: '22%', left: '52%' },
  pinWrap: { position: 'absolute', alignItems: 'center' },
  pinEmoji: { fontSize: 24 },
  pinLabel: { borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: 2, marginTop: 2 },
  pinTitle: { ...type.caption, fontWeight: '700' },
  mapNote: { position: 'absolute', bottom: spacing.sm, left: spacing.sm, right: spacing.sm, borderRadius: radius.sm, borderWidth: 1, padding: spacing.sm },
  mapFooter: { borderTopWidth: 1, padding: spacing.lg },
  distance: { ...type.title },
  muted: { ...type.caption, marginTop: 2 },
  divider: { height: 1, marginVertical: spacing.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heading: { ...type.heading },
  time: { fontSize: 22, fontWeight: '700' },
  precisionRow: { flexDirection: 'row', gap: spacing.sm },
  precisionPill: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, overflow: 'hidden', fontWeight: '700' },
});
