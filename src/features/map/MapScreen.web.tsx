import React from 'react';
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

  const nowIso = new Date().toISOString();
  const sharing = locations.find((l) => l.userId === activePersona)?.sharingEnabled ?? false;
  const precision = locations.find((l) => l.userId === activePersona)?.precision ?? 'city';

  return (
    <Screen scroll>
      <PersonaSwitcher />
      <SectionHeader title="Where we are" />

      {/* Stylized map-like preview */}
      <View style={[styles.fakeMap, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.mapLine, { backgroundColor: colors.border }]} />
        <MapPin emoji="📍" label={me?.name ?? 'Me'} city={meLoc?.city} top="18%" left="18%" color={colors.rose} />
        <MapPin emoji="📍" label={partner?.name ?? 'Partner'} city={partnerLoc?.city} top="62%" left="62%" color={colors.asleep} />
        <View style={[styles.mapNote, { backgroundColor: colors.background }]}>
          <Text style={[styles.muted, { color: colors.textMuted }]}>
            Web preview — native maps appear in the iOS/Android build
          </Text>
        </View>
      </View>

      <Card>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {distanceKm ? `${Math.round(distanceKm)} km apart` : 'Distance unavailable'}
            </Text>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              {meLoc?.city ?? '?'} → {partnerLoc?.city ?? '?'}
            </Text>
          </View>
          <Text style={styles.big}>📍</Text>
        </View>
      </Card>

      <SectionHeader title="Local times" />
      <Card>
        <TimeRow name={me?.name ?? 'Me'} time={me ? clock(nowIso, me.timeZone) : '--'} zone={me ? shortZone(me.timeZone) : ''} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <TimeRow name={partner?.name ?? 'Partner'} time={partner ? clock(nowIso, partner.timeZone) : '--'} zone={partner ? shortZone(partner.timeZone) : ''} />
      </Card>

      <SectionHeader title="Location sharing" />
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[styles.title, { color: colors.text }]}>Share my location</Text>
          <Text onPress={() => setLocationSharing(!sharing)} style={{ fontSize: 28 }}>
            {sharing ? '🟢' : '⚪'}
          </Text>
        </View>
        <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
          <Text style={[styles.title, { color: colors.text }]}>Precision</Text>
          <View style={styles.precisionRow}>
            {(['city', 'precise'] as Precision[]).map((p) => (
              <Text
                key={p}
                onPress={() => setPrecision(p)}
                style={[
                  styles.precisionPill,
                  {
                    backgroundColor: precision === p ? colors.rose : colors.card,
                    color: precision === p ? '#FFF' : colors.text,
                    borderColor: colors.border,
                  },
                ]}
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
      <Text style={[styles.title, { color: colors.text }]}>{name}</Text>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.time, { color: colors.text }]}>{time}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{zone}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fakeMap: {
    borderRadius: radius.lg,
    borderWidth: 1,
    height: 280,
    marginBottom: spacing.md,
    overflow: 'hidden',
    position: 'relative',
  },
  mapLine: { position: 'absolute', width: 1, height: '62%', transform: [{ rotate: '28deg' }], top: '22%', left: '52%' },
  pinWrap: { position: 'absolute', alignItems: 'center' },
  pinEmoji: { fontSize: 26 },
  pinLabel: { borderRadius: radius.sm, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: 2, marginTop: 2 },
  pinTitle: { ...type.caption, fontWeight: '700' },
  mapNote: { position: 'absolute', bottom: spacing.sm, left: spacing.sm, right: spacing.sm, borderRadius: radius.sm, padding: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...type.heading },
  muted: { ...type.caption, marginTop: 2 },
  big: { fontSize: 28 },
  time: { fontSize: 22, fontWeight: '700' },
  divider: { height: 1, marginVertical: spacing.md },
  precisionRow: { flexDirection: 'row', gap: spacing.sm },
  precisionPill: {
    borderRadius: radius.pill,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    overflow: 'hidden',
    fontWeight: '700',
  },
});
