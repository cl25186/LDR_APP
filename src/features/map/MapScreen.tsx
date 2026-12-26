import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { PrimaryButton } from '../../components/ui/Buttons';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { Precision } from '../../domain/models';
import { clock, shortZone } from '../../services/time';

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

export function MapScreen() {
  const { colors } = useTheme();
  const [mapFailed, setMapFailed] = useState(false);
  const [locError, setLocError] = useState(false);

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

      <SectionHeader title="Where we are" />
      {mapFailed ? (
        <Card>
          <Text style={[styles.title, { color: colors.text }]}>Map unavailable</Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>
            Native maps need a development build (EAS). Here is the same info as a card:
          </Text>
        </Card>
      ) : region && meLoc && partnerLoc ? (
        <View style={[styles.mapWrap, { borderColor: colors.border }]}>
          <MapErrorBoundary onFail={() => setMapFailed(true)}>
            <MapView style={styles.map} initialRegion={region}>
              <Marker
                coordinate={{ latitude: meLoc.lat, longitude: meLoc.lon }}
                title={me?.name}
                description={meLoc.city}
                pinColor={colors.rose}
              />
              <Marker
                coordinate={{ latitude: partnerLoc.lat, longitude: partnerLoc.lon }}
                title={partner?.name}
                description={partnerLoc.city}
                pinColor={colors.asleep}
              />
              <Polyline
                coordinates={[
                  { latitude: meLoc.lat, longitude: meLoc.lon },
                  { latitude: partnerLoc.lat, longitude: partnerLoc.lon },
                ]}
                strokeColor={colors.rose}
                strokeWidth={2}
              />
            </MapView>
          </MapErrorBoundary>
        </View>
      ) : (
        <Card>
          <Text style={[styles.muted, { color: colors.textMuted }]}>Loading map…</Text>
        </Card>
      )}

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
        <TimeRow name={partner?.name ?? 'Partner'} time={partner ? clock(nowIso, partner.timeZone) : '--'} zone={partner ? shortZone(partner.timeZone) : ''} />
      </Card>

      <SectionHeader title="Location sharing" />
      <Card>
        <View style={styles.rowBetween}>
          <Text style={[styles.title, { color: colors.text }]}>Share my location</Text>
          <Toggle value={sharing} onChange={(v) => setLocationSharing(v)} />
        </View>
        <View style={[styles.rowBetween, { marginTop: spacing.md }]}>
          <Text style={[styles.title, { color: colors.text }]}>Precision</Text>
          <View style={styles.precisionRow}>
            {(['city', 'precise'] as Precision[]).map((p) => (
              <PrecisionPill key={p} label={p === 'city' ? 'City' : 'Precise'} active={precision === p} onPress={() => setPrecision(p)} />
            ))}
          </View>
        </View>
        {locError && (
          <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.sm }]}>
            Location permission is off — showing seeded cities. Grant permission to update your real position.
          </Text>
        )}
      </Card>

      {locError && (
        <PrimaryButton
          title="Grant location permission"
          style={{ marginTop: spacing.md }}
          onPress={() => setLocError(false)}
        />
      )}
    </Screen>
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

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <Text onPress={() => onChange(!value)} style={{ fontSize: 28 }}>
      {value ? '🟢' : '⚪'}
    </Text>
  );
}

function PrecisionPill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Text
      onPress={onPress}
      style={[
        styles.precisionPill,
        { backgroundColor: active ? colors.rose : colors.card, color: active ? '#FFF' : colors.text, borderColor: colors.border },
      ]}
    >
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  mapWrap: { borderRadius: radius.lg, borderWidth: 1, overflow: 'hidden', height: 280, marginBottom: spacing.md },
  map: { flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...type.heading },
  muted: { ...type.caption, marginTop: 2 },
  big: { fontSize: 28 },
  time: { fontSize: 22, fontWeight: '700' },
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
