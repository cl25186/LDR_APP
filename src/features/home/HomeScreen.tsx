import { useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { DateTime } from 'luxon';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PrimaryButton, GhostButton } from '../../components/ui/Buttons';
import { TextField } from '../../components/ui/TextField';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { AffectionKind, AFFECTIONS } from '../../domain/models';
import { clock, countdownTo, friendlyDate, isProbablyAsleep, shortZone } from '../../services/time';

type RootTabParamList = {
  Home: undefined;
  Wall: undefined;
  Map: undefined;
  Plan: undefined;
  Us: undefined;
};

export function HomeScreen() {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const wide = width >= 880;
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const nowIso = new Date().toISOString();

  const profiles = useAppStore((s) => s.profiles);
  const connections = useAppStore((s) => s.connections);
  const countdowns = useAppStore((s) => s.countdowns);
  const questions = useAppStore((s) => s.questions);
  const missYou = useAppStore((s) => s.missYou);
  const sendAffection = useAppStore((s) => s.sendAffection);
  const sendQuickNote = useAppStore((s) => s.sendQuickNote);
  const saveCountdown = useAppStore((s) => s.saveCountdown);
  const nudgeMissYou = useAppStore((s) => s.nudgeMissYou);

  const me = profiles.find((p) => p.id === 'me');
  const partner = profiles.find((p) => p.id === 'partner');
  const connected = connections[0]?.status === 'accepted';
  const partnerOnline = partner ? !isProbablyAsleep(nowIso, partner.timeZone) : false;
  const countdown = countdowns[0];
  const cd = countdown ? countdownTo(countdown.targetAt) : null;
  const missYouMeter = missYou.find((m) => m.userId === 'partner');
  const todayQuestion = questions[questions.length - 1];
  const questionDone = todayQuestion && todayQuestion.answers.length >= 2;

  const [countdownModal, setCountdownModal] = useState(false);
  const [cdTitle, setCdTitle] = useState('Next visit');
  const [cdDays, setCdDays] = useState('14');

  const dateLabel = DateTime.now().setZone(me?.timeZone ?? 'America/New_York').toFormat('EEEE, MMMM d').toUpperCase();

  const buzz = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) =>
    Haptics.impactAsync(style);

  const openCountdown = () => {
    setCdTitle(countdown?.title ?? 'Next visit');
    setCdDays(countdown ? String(Math.max(1, Math.ceil((cd?.totalMs ?? 0) / 86_400_000))) : '14');
    setCountdownModal(true);
  };

  const submitCountdown = () => {
    const days = Math.max(0, Number(cdDays) || 0);
    saveCountdown(cdTitle.trim() || 'Next visit', new Date(Date.now() + days * 86_400_000).toISOString());
    setCountdownModal(false);
  };

  return (
    <Screen scroll>
      {/* Greeting */}
      <View style={[styles.greetingRow, !wide && { flexDirection: 'column', alignItems: 'flex-start' }]}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.overline, { color: colors.textMuted }]}>{dateLabel}</Text>
          <Text style={[styles.display, { color: colors.text }]}>Hello, {me?.name ?? 'Alex'}.</Text>
          <Text style={[styles.sub, { color: colors.textMuted }]}>A little closer, wherever you are.</Text>
        </View>
        <View style={[styles.statusPill, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.dot, { backgroundColor: partnerOnline ? colors.success : colors.textMuted }]} />
          <Text style={[styles.statusText, { color: colors.text }]}>
            {connected ? `${partner?.name ?? 'Maya'} is ${partnerOnline ? 'online' : 'offline'}.` : 'Not connected yet.'}
          </Text>
        </View>
      </View>

      {/* Hero countdown */}
      <Pressable onPress={openCountdown}>
        <View style={[styles.hero, { backgroundColor: colors.hero }]}>
          <Text style={[styles.heroOverline, { color: 'rgba(255,255,255,0.65)' }]}>Next reunion</Text>
          <Text style={[styles.heroTitle, { color: colors.heroText }]}>Until we're together again</Text>
          {cd ? (
            <View style={styles.countdownRow}>
              <CountBox value={cd.days} label="days" />
              <CountBox value={cd.hours} label="hours" />
              <CountBox value={cd.minutes} label="mins" />
            </View>
          ) : (
            <Text style={{ color: colors.heroText }}>No countdown yet — tap to add one.</Text>
          )}
          <View style={styles.heroFooter}>
            <Text style={[styles.heroFooterText, { color: 'rgba(255,255,255,0.7)' }]}>
              {countdown ? friendlyDate(countdown.targetAt, me?.timeZone ?? 'UTC') : 'Set a date'}
            </Text>
            <Text style={[styles.heroEdit, { color: colors.heroText }]}>Edit countdown</Text>
          </View>
        </View>
      </Pressable>

      {/* Middle row */}
      <View style={[styles.row, wide ? { flexDirection: 'row', gap: spacing.lg } : null]}>
        <Card style={[wide ? { flex: 1 } : null, styles.noMargin]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Right now, for both of us</Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>Two time zones, same sky.</Text>
          <View style={styles.clockList}>
            <ClockRow name={`${me?.name ?? 'Alex'} (you)`} time={me ? clock(nowIso, me.timeZone) : '--'} zone={me ? shortZone(me.timeZone) : ''} awake />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <ClockRow
              name={partner?.name ?? 'Maya'}
              time={partner ? clock(nowIso, partner.timeZone) : '--'}
              zone={partner ? shortZone(partner.timeZone) : ''}
              awake={!partnerAsleep(partner)}
            />
          </View>
        </Card>

        <Card style={[wide ? { flex: 1 } : null, styles.noMargin]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Send a little love</Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>Small gestures go a long way.</Text>
          <View style={styles.affectionRow}>
            {AFFECTIONS.map((a) => (
              <AffectionButton key={a.kind} kind={a.kind} label={a.label} onPress={() => { buzz(); sendAffection(a.kind); }} />
            ))}
          </View>
          <View style={[styles.row, { marginTop: spacing.md }]}>
            <GhostButton title="☀️ Good morning" onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); sendQuickNote('morning'); }} style={{ flex: 1, marginRight: spacing.sm }} />
            <GhostButton title="🌙 Good night" onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); sendQuickNote('night'); }} style={{ flex: 1 }} />
          </View>
        </Card>
      </View>

      {/* Bottom row */}
      <View style={[styles.row, wide ? { flexDirection: 'row', gap: spacing.lg } : null]}>
        <Card style={[wide ? { flex: 1 } : null, styles.noMargin]} onPress={() => navigation.navigate('Us')}>
          <Text style={[styles.overline, { color: colors.roseDeep }]}>Today's question</Text>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{todayQuestion?.text}</Text>
          <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.xs }]}>
            {questionDone ? 'You both replied — reveal it in Us.' : 'Answers unlock when you\u2019ve both replied.'}
          </Text>
          <Text style={[styles.link, { color: colors.roseDeep, marginTop: spacing.sm }]}>Answer question →</Text>
        </Card>

        <Card style={[wide ? { flex: 1 } : null, styles.noMargin]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Miss-you meter</Text>
          <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.xs }]}>
            {partner?.name ?? 'Maya'} sent {missYouMeter?.count ?? 0} nudges. You can send one back.
          </Text>
          <PrimaryButton title="🫶 Send a nudge" onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); nudgeMissYou(); }} style={{ marginTop: spacing.md }} />
        </Card>
      </View>

      {/* Countdown editor modal */}
      <Modal visible={countdownModal} transparent animationType="fade">
        <View style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}>
          <View style={[styles.modalCard, { backgroundColor: colors.card }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>Edit countdown</Text>
            <TextField placeholder="Title" value={cdTitle} onChangeText={setCdTitle} />
            <TextField placeholder="Days from today" value={cdDays} onChangeText={setCdDays} keyboardType="number-pad" />
            <PrimaryButton title="Save" onPress={submitCountdown} />
            <GhostButton title="Cancel" onPress={() => setCountdownModal(false)} style={{ marginTop: spacing.sm }} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function partnerAsleep(partner?: { timeZone: string }) {
  return partner ? isProbablyAsleep(new Date().toISOString(), partner.timeZone) : false;
}

function CountBox({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.countBox}>
      <Text style={styles.countValue}>{String(value).padStart(2, '0')}</Text>
      <Text style={styles.countLabel}>{label}</Text>
    </View>
  );
}

function ClockRow({ name, time, zone, awake }: { name: string; time: string; zone: string; awake: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={styles.clockRow}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.clockName, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{zone}</Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.clockTime, { color: awake ? colors.text : colors.asleep }]}>{time}</Text>
        <Text style={{ color: colors.textMuted }}>{awake ? '☀️' : '🌙'}</Text>
      </View>
    </View>
  );
}

function AffectionButton({ kind, label, onPress }: { kind: AffectionKind; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  const emoji = AFFECTIONS.find((a) => a.kind === kind)?.emoji ?? '💜';
  return (
    <Pressable
      onPress={() => {
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.2, useNativeDriver: true, speed: 40 }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }),
        ]).start();
        onPress();
      }}
      style={styles.affectionButton}
    >
      <Animated.View style={[styles.affectionInner, { backgroundColor: colors.blush, transform: [{ scale }] }]}>
        <Text style={styles.affectionEmoji}>{emoji}</Text>
        <Text style={[styles.affectionLabel, { color: colors.text }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overline: { ...type.overline, marginBottom: spacing.xs },
  display: { ...type.display, marginBottom: spacing.xs },
  sub: { ...type.body },
  greetingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg, marginBottom: spacing.xl, gap: spacing.lg },
  statusPill: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { ...type.caption, fontWeight: '700' },
  hero: { borderRadius: radius.lg, padding: spacing.xl, marginBottom: spacing.lg },
  heroOverline: { ...type.overline, marginBottom: spacing.sm },
  heroTitle: { ...type.title, marginBottom: spacing.lg },
  countdownRow: { flexDirection: 'row', gap: spacing.md },
  countBox: { backgroundColor: '#FFFFFF', borderRadius: radius.md, paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, alignItems: 'center', minWidth: 96 },
  countValue: { fontSize: 30, fontWeight: '800', color: '#2B2140' },
  countLabel: { ...type.overline, color: '#6E6880', marginTop: 2 },
  heroFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.lg },
  heroFooterText: { ...type.caption },
  heroEdit: { ...type.caption, fontWeight: '700', textDecorationLine: 'underline' },
  row: { flexDirection: 'column' },
  noMargin: { marginBottom: spacing.lg },
  cardTitle: { ...type.heading, marginBottom: spacing.xs },
  muted: { ...type.caption },
  link: { ...type.caption, fontWeight: '700' },
  clockList: { marginTop: spacing.md },
  clockRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  clockName: { ...type.body, fontWeight: '700' },
  clockTime: { fontSize: 24, fontWeight: '700' },
  divider: { height: 1, marginVertical: spacing.md },
  affectionRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  affectionButton: { flex: 1 },
  affectionInner: { borderRadius: radius.md, paddingVertical: spacing.lg, alignItems: 'center', justifyContent: 'center' },
  affectionEmoji: { fontSize: 26 },
  affectionLabel: { ...type.caption, marginTop: spacing.xs, fontWeight: '700', textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  modalCard: { borderRadius: radius.lg, padding: spacing.xl },
});
