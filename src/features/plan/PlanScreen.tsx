import { useState } from 'react';
import { Alert, Modal, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { Pill } from '../../components/ui/Pill';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { PrimaryButton, GhostButton } from '../../components/ui/Buttons';
import { TextField } from '../../components/ui/TextField';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { ScheduleCategory, SCHEDULE_CATEGORIES } from '../../domain/models';
import {
  busyStateNow,
  dayLabel,
  dayOfWeekInZone,
  findOverlapsByZone,
  minuteOfDayInZone,
  minutesToClock,
} from '../../services/availability';

type Segment = 'schedule' | 'availability' | 'flights';

export function PlanScreen() {
  const { colors } = useTheme();
  const [segment, setSegment] = useState<Segment>('schedule');

  return (
    <Screen scroll>
      <PersonaSwitcher />
      <Text style={[styles.overline, { color: colors.textMuted, marginTop: spacing.lg }]}>Your space</Text>
      <Text style={[styles.title, { color: colors.text }]}>Time together</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>Schedules, availability, and the next flight.</Text>
      <View style={styles.segmentRow}>
        {(['schedule', 'availability', 'flights'] as Segment[]).map((s) => (
          <Pill
            key={s}
            label={s === 'schedule' ? 'Schedule' : s === 'availability' ? 'Availability' : 'Flights'}
            active={segment === s}
            onPress={() => setSegment(s)}
          />
        ))}
      </View>
      {segment === 'schedule' && <ScheduleSection />}
      {segment === 'availability' && <AvailabilitySection />}
      {segment === 'flights' && <FlightsSection />}
    </Screen>
  );
}

function ScheduleSection() {
  const { colors } = useTheme();
  const activePersona = useAppStore((s) => s.activePersona);
  const profiles = useAppStore((s) => s.profiles);
  const blocks = useAppStore((s) => s.scheduleBlocks);
  const deleteBlock = useAppStore((s) => s.deleteScheduleBlock);
  const addBlock = useAppStore((s) => s.addScheduleBlock);
  const [modal, setModal] = useState(false);

  const person = profiles.find((p) => p.id === activePersona);
  const mine = blocks.filter((b) => b.userId === activePersona).sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startMinute - b.startMinute);

  return (
    <View>
      <Text style={[styles.cardTitle, { color: colors.text, marginTop: spacing.xl }]}>
        {person?.name ?? 'My'} weekly schedule
      </Text>
      <Text style={[styles.muted, { color: colors.textMuted, marginBottom: spacing.md }]}>
        Repeating blocks in {person?.timeZone ?? 'local'} time.
      </Text>
      {mine.length === 0 ? (
        <Card>
          <Text style={[styles.muted, { color: colors.textMuted }]}>No schedule yet — add work, classes, sleep, or commitments.</Text>
        </Card>
      ) : (
        mine.map((b) => (
          <Card key={b.id}>
            <View style={styles.rowBetween}>
              <Ionicons name="time-outline" size={18} color={colors.roseDeep} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={[styles.title, { color: colors.text }]}>{b.label}</Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  {dayLabel(b.dayOfWeek)} · {minutesToClock(b.startMinute)} – {minutesToClock(b.endMinute)} · {SCHEDULE_CATEGORIES.find((c) => c.key === b.category)?.label}
                </Text>
              </View>
              <Text style={[styles.deleteLink, { color: colors.textMuted }]} onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); deleteBlock(b.id); }}>
                Delete
              </Text>
            </View>
          </Card>
        ))
      )}
      <PrimaryButton title="+ Add block" onPress={() => setModal(true)} style={{ marginTop: spacing.sm }} />
      <ScheduleBlockModal visible={modal} onClose={() => setModal(false)} onSubmit={(block) => { addBlock(block); setModal(false); }} />
    </View>
  );
}

function ScheduleBlockModal({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (block: { userId: string; dayOfWeek: number; startMinute: number; endMinute: number; category: ScheduleCategory; label: string }) => void;
}) {
  const { colors } = useTheme();
  const activePersona = useAppStore((s) => s.activePersona);
  const [day, setDay] = useState(1);
  const [category, setCategory] = useState<ScheduleCategory>('work');
  const [start, setStart] = useState('9');
  const [end, setEnd] = useState('17');
  const [label, setLabel] = useState('');

  const submit = () => {
    const s = Number(start);
    const e = Number(end);
    if (Number.isNaN(s) || Number.isNaN(e) || s < 0 || e > 24 || s >= e) {
      Alert.alert('Check times', 'Use 24h hours, e.g. 9 and 17 (9am–5pm).');
      return;
    }
    onSubmit({
      userId: activePersona,
      dayOfWeek: day,
      startMinute: Math.round(s * 60),
      endMinute: Math.round(e * 60),
      category,
      label: label.trim() || SCHEDULE_CATEGORIES.find((c) => c.key === category)?.label || 'Block',
    });
    setLabel('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: colors.card }]}>
          <Text style={[styles.title, { color: colors.text }]}>Add schedule block</Text>
          <View style={styles.wrapRow}>
            {Array.from({ length: 7 }, (_, i) => (
              <Pill key={i} label={dayLabel(i)} active={day === i} onPress={() => setDay(i)} />
            ))}
          </View>
          <View style={styles.wrapRow}>
            {SCHEDULE_CATEGORIES.map((c) => (
              <Pill key={c.key} label={c.label} active={category === c.key} onPress={() => setCategory(c.key)} />
            ))}
          </View>
          <TextField placeholder="Start hour (24h)" value={start} onChangeText={setStart} keyboardType="number-pad" />
          <TextField placeholder="End hour (24h)" value={end} onChangeText={setEnd} keyboardType="number-pad" />
          <TextField placeholder="Label (optional)" value={label} onChangeText={setLabel} />
          <PrimaryButton title="Save" onPress={submit} />
          <GhostButton title="Cancel" onPress={onClose} style={{ marginTop: spacing.sm }} />
        </View>
      </View>
    </Modal>
  );
}

function AvailabilitySection() {
  const { colors } = useTheme();
  const profiles = useAppStore((s) => s.profiles);
  const blocks = useAppStore((s) => s.scheduleBlocks);

  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');
  const meBlocks = blocks.filter((b) => b.userId === 'me');
  const partnerBlocks = blocks.filter((b) => b.userId === 'partner');
  const meZone = me?.timeZone ?? 'America/New_York';
  const partnerZone = partner?.timeZone ?? 'America/Los_Angeles';

  const meState = busyStateNow(meBlocks, dayOfWeekInZone(meZone), minuteOfDayInZone(meZone));
  const partnerState = busyStateNow(partnerBlocks, dayOfWeekInZone(partnerZone), minuteOfDayInZone(partnerZone));
  const overlaps = findOverlapsByZone(meBlocks, partnerBlocks, meZone, partnerZone);
  const best = overlaps.slice(-3).reverse();

  return (
    <View>
      <SectionHeader title="Free now?" />
      <Card>
        <StatusRow name={me?.name ?? 'Me'} state={meState} />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <StatusRow name={partner?.name ?? 'Partner'} state={partnerState} />
      </Card>

      <SectionHeader title="Best call times" />
      {best.length === 0 ? (
        <Card>
          <Text style={[styles.muted, { color: colors.textMuted }]}>No 30+ minute overlaps yet — add schedules for both of you.</Text>
        </Card>
      ) : (
        best.map((o, i) => (
          <Card key={`${o.dayOfWeek}_${o.startLabel}_${i}`}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.title, { color: colors.text }]}>{dayLabel(o.dayOfWeek)}</Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  {o.startLabel} – {o.endLabel} · {Math.round(o.durationMin / 60)}h overlap
                </Text>
              </View>
              <Text style={styles.emoji}>{i === 0 ? '⭐' : i === 1 ? '🌟' : '💬'}</Text>
            </View>
          </Card>
        ))
      )}
      <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.sm }]}>
        Times shown in {me?.name ?? 'your'} local time ({meZone}).
      </Text>
    </View>
  );
}

function StatusRow({ name, state }: { name: string; state: { freeNow: boolean; busyUntilLabel?: string } }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rowBetween}>
      <Text style={[styles.title, { color: colors.text }]}>{name}</Text>
      <Text style={[styles.status, { color: state.freeNow ? colors.success : colors.warning }]}>
        {state.freeNow ? 'Free now' : `Busy until ${state.busyUntilLabel}`}
      </Text>
    </View>
  );
}

function FlightsSection() {
  const { colors } = useTheme();
  const flights = useAppStore((s) => s.flights);
  const deleteFlight = useAppStore((s) => s.deleteFlight);
  const addFlight = useAppStore((s) => s.addFlight);
  const [modal, setModal] = useState(false);

  return (
    <View>
      <SectionHeader title="Flights" />
      {flights.length === 0 ? (
        <Card>
          <Text style={[styles.muted, { color: colors.textMuted }]}>No flights yet — add the next trip and the countdown updates automatically.</Text>
        </Card>
      ) : (
        flights.map((f) => (
          <Card key={f.id}>
            <View style={styles.rowBetween}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.text }]}>
                  {f.airline} {f.flightNumber}
                </Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  {f.origin} → {f.destination}
                </Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>
                  Departs {new Date(f.departAt).toLocaleString()} · Arrives {new Date(f.arriveAt).toLocaleString()}
                </Text>
              </View>
              <Ionicons
                name="trash-outline"
                size={18}
                color={colors.textMuted}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  deleteFlight(f.id);
                }}
              />
            </View>
          </Card>
        ))
      )}
      <PrimaryButton title="+ Add flight" onPress={() => setModal(true)} />
      <FlightModal visible={modal} onClose={() => setModal(false)} onSubmit={(f) => { addFlight(f); setModal(false); }} />
    </View>
  );
}

function FlightModal({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (f: { airline: string; flightNumber: string; origin: string; destination: string; departAt: string; arriveAt: string }) => void;
}) {
  const { colors } = useTheme();
  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [departDays, setDepartDays] = useState('14');
  const [arriveDays, setArriveDays] = useState('14');

  const submit = () => {
    if (!airline.trim() || !flightNumber.trim() || !origin.trim() || !destination.trim()) {
      Alert.alert('Missing info', 'Fill in airline, flight number, and airports.');
      return;
    }
    const dep = Number(departDays);
    const arr = Number(arriveDays);
    if (Number.isNaN(dep) || Number.isNaN(arr) || dep < 0 || arr < dep) {
      Alert.alert('Check dates', 'Days until arrival should be later than departure.');
      return;
    }
    const atNoon = (days: number) => {
      const d = new Date(Date.now() + days * 86_400_000);
      d.setHours(12, 0, 0, 0);
      return d.toISOString();
    };
    onSubmit({
      airline: airline.trim(),
      flightNumber: flightNumber.trim(),
      origin: origin.trim(),
      destination: destination.trim(),
      departAt: atNoon(dep),
      arriveAt: atNoon(arr),
    });
    setAirline('');
    setFlightNumber('');
    setOrigin('');
    setDestination('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: colors.card }]}>
          <Text style={[styles.title, { color: colors.text }]}>Add flight</Text>
          <TextField placeholder="Airline" value={airline} onChangeText={setAirline} />
          <TextField placeholder="Flight number" value={flightNumber} onChangeText={setFlightNumber} />
          <TextField placeholder="Origin (e.g. JFK · New York)" value={origin} onChangeText={setOrigin} />
          <TextField placeholder="Destination (e.g. LAX · Los Angeles)" value={destination} onChangeText={setDestination} />
          <TextField placeholder="Days until departure" value={departDays} onChangeText={setDepartDays} keyboardType="number-pad" />
          <TextField placeholder="Days until arrival" value={arriveDays} onChangeText={setArriveDays} keyboardType="number-pad" />
          <PrimaryButton title="Save flight" onPress={submit} />
          <GhostButton title="Cancel" onPress={onClose} style={{ marginTop: spacing.sm }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overline: { ...type.overline },
  subtitle: { ...type.body, marginTop: spacing.xs },
  title: { ...type.title, marginTop: spacing.xs },
  cardTitle: { ...type.heading },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.lg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: spacing.sm },
  muted: { ...type.caption, marginTop: 2 },
  status: { ...type.body, fontWeight: '700' },
  divider: { height: 1, marginVertical: spacing.md },
  emoji: { fontSize: 22 },
  deleteLink: { ...type.caption, fontWeight: '700', textDecorationLine: 'underline' },
  backdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  modal: { borderRadius: radius.lg, padding: spacing.xl },
});
