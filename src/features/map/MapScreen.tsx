import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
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

class MapErrorBoundary extends React.Component<{ onFail: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function MapScreen() {
  const { colors } = useTheme();
  const [mapFailed, setMapFailed] = useState(false);
  const [locError, setLocError] = useState(false);
  const [unit, setUnit] = useState<'mi' | 'km'>('mi');

  const profiles = useAppStore((s) => s.profiles);
  const locations = useAppStore((s) => s.locations);
  const activePersona = useAppStore((s) => s.activePersona);
  const updateMyLocation = useAppStore((s) => s.updateMyLocation);
  const setLocationSharing = useAppStore((s) => s.setLocationSharing);
  const setPrecision = useAppStore((s) => s.setPrecision);

  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');
  const meLoc = locations.find((l) => l.userId === 'me');
  const partnerLoc = locations.find((l) => l.userId === 'partner');

  const distanceKm =
    meLoc && partnerLoc ? haversineKm(meLoc.lat, meLoc.lon, partnerLoc.lat, partnerLoc.lon) : null;
  const distance = distanceKm ? (unit === 'mi' ? distanceKm * 0.621371 : distanceKm) : null;

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocError(true);
        return;
      }
      try {
        const pos = await Location.getCurrentPositionAsync({});
        updateMyLocation(pos.coords.latitude, pos.coords.longitude, undefined);
      } catch {
        setLocError(true);
      }
    })();
  }, []);

  const nowIso = new Date().toISOString();
  const region = meLoc
    ? { latitude: meLoc.lat, longitude: meLoc.lon, latitudeDelta: 50, longitudeDelta: 50 }
    : undefined;

  const sharing = locations.find((l) => l.userId === activePersona)?.sharingEnabled ?? false;
  const precision = locations.find((l) => l.userId === activePersona)?.precision ?? 'city';

  return (
    <Screen scroll>
      <PersonaSwitcher />
      <Text style={[styles.overline, { color: colors.textMuted, marginTop: spacing.lg }]}>Your space</Text>
      <Text style={[styles.title, { color: colors.text }]}>Where we are</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>Two places, one little world.</Text>

      {/* Map card */}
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
        {mapFailed ? (
          <View style={styles.mapFallback}>
            <Text style={[styles.title, { color: colors.text }]}>Map unavailable</Text>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              Native maps need a development build (EAS). Locations and distance are shown below.
            </Text>
          </View>
        ) : region && meLoc && partnerLoc ? (
          <View style={[styles.mapWrap, { borderColor: colors.border }]}>
            <MapErrorBoundary onFail={() => setMapFailed(true)}>
              <MapView style={styles.map} initialRegion={region}>
                <Marker coordinate={{ latitude: meLoc.lat, longitude: meLoc.lon }} title={me?.name} description={meLoc.city} pinColor={colors.rose} />
                <Marker coordinate={{ latitude: partnerLoc.lat, longitude: partnerLoc.lon }} title={partner?.name} description={partnerLoc.city} pinColor={colors.asleep} />
                <Polyline
                  coordinates={[
                    { latitude: meLoc.lat, longitude: meLoc.lon },
                    { latitude: partnerLoc.lat, longitude: partnerLoc.lon },
                  ]}
                  strokeColor={colors.rose}
                  strokeWidth={2}
                  lineDashPattern={[6, 4]}
                />
              </MapView>
            </MapErrorBoundary>
          </View>
        ) : (
          <View style={styles.mapFallback}>
            <Text style={[styles.muted, { color: colors.textMuted }]}>Loading map…</Text>
          </View>
        )}
        <View style={[styles.mapFooter, { borderTopColor: colors.border }]}>
          <Text style={[styles.distance, { color: colors.text }]}>
            {distance ? `${Math.round(distance).toLocaleString()} ${unit} apart` : 'Distance unavailable'}
          </Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>
            {meLoc?.city ?? '?'} → {partnerLoc?.city ?? '?'}
          </Text>
        </View>
      </Card>

      {/* Local times */}
      <SectionHeader title="Local times" />
      <Card>
        <TimeRow name={`${me?.name ?? 'Me'} (you)`} time={me ? clock(nowIso, me.timeZone) : '--'} zone={me ? shortZone(me.timeZone) : ''} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <TimeRow name={partner?.name ?? 'Partner'} time={partner ? clock(nowIso, partner.timeZone) : '--'} zone={partner ? shortZone(partner.timeZone) : ''} />
      </Card>

      {/* Location sharing */}
      <SectionHeader title="Location sharing" />
      <Card>
        <Text style={[styles.muted, { color: colors.textMuted, marginBottom: spacing.md }]}>
          These settings only affect the demo on this {Platform.OS === 'web' ? 'browser' : 'device'}.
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
                style={[
                  styles.precisionPill,
                  { backgroundColor: precision === p ? colors.rose : colors.background, color: precision === p ? '#FFFFFF' : colors.text, borderColor: colors.border },
                ]}
              >
                {p === 'city' ? 'City' : 'Precise'}
              </Text>
            ))}
          </View>
        </View>
        {locError && (
          <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.sm }]}>
            Location permission is off — showing seeded cities.
          </Text>
        )}
      </Card>
    </Screen>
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
  unitRow: { flexDirection: 'row', gap: 4, backgroundColor: 'transparent' },
  unitPill: { borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 4, fontWeight: '700', fontSize: 12, overflow: 'hidden' },
  mapWrap: { height: 260, borderTopWidth: 1, borderBottomWidth: 1 },
  map: { flex: 1 },
  mapFallback: { height: 200, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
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
