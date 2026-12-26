import { useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { Avatar } from '../../components/ui/Avatar';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { PrimaryButton, GhostButton } from '../../components/ui/Buttons';
import { TextField } from '../../components/ui/TextField';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { AFFECTIONS } from '../../domain/models';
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
  const navigation = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const nowIso = new Date().toISOString();

  const profiles = useAppStore((s) => s.profiles);
  const connections = useAppStore((s) => s.connections);
  const presences = useAppStore((s) => s.presences);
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
  const partnerPresence = presences.find((p) => p.userId === 'partner');
  const partnerOnline = partner ? !isProbablyAsleep(nowIso, partner.timeZone) : false;
  const partnerAsleep = partner ? isProbablyAsleep(nowIso, partner.timeZone) : false;
  const countdown = countdowns[0];
  const cd = countdown ? countdownTo(countdown.targetAt) : null;
  const missYouMeter = missYou.find((m) => m.userId === 'partner');
  const todayQuestion = questions[questions.length - 1];
  const questionDone = todayQuestion && todayQuestion.answers.length >= 2;

  const [countdownModal, setCountdownModal] = useState(false);
  const [cdTitle, setCdTitle] = useState('Next visit');
  const [cdDays, setCdDays] = useState('14');

  const buzz = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) =>
    Haptics.impactAsync(style);

  const openCountdown = () => {
    setCdTitle(countdown?.title ?? 'Next visit');
    setCdDays(countdown ? String(Math.max(1, Math.ceil(cd?.totalMs ?? 0 / 86_400_000))) : '14');
    setCountdownModal(true);
  };

  const submitCountdown = () => {
    const days = Math.max(0, Number(cdDays) || 0);
    saveCountdown(cdTitle.trim() || 'Next visit', new Date(Date.now() + days * 86_400_000).toISOString());
    setCountdownModal(false);
  };

  const todayMe = me ? clock(nowIso, me.timeZone) : '--';
  const todayPartner = partner ? clock(nowIso, partner.timeZone) : '--';

  return (
    <Screen scroll>
      <PersonaSwitcher />

      {/* Connection status */}
      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.statusRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {connected ? `Connected to ${partner?.name ?? 'your partner'}` : 'Not connected yet'}
            </Text>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              {connected
                ? `${partner?.name ?? 'Partner'} is ${partnerOnline ? 'online' : 'offline'} · last active ${friendlyDate(partnerPresence?.lastActiveAt ?? nowIso, me?.timeZone ?? 'UTC')}`
                : 'Find your partner in the Onboarding flow'}
            </Text>
          </View>
          {partner && <Avatar name={partner.name} size={48} online={partnerOnline} />}
        </View>
      </Card>

      {/* Countdown */}
      <Card variant="accent" onPress={openCountdown}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{countdown?.title ?? 'Next visit'}</Text>
          <Ionicons name="create-outline" size={18} color={colors.text} />
        </View>
        {cd ? (
          <View style={styles.countdownRow}>
            <TimeBlock value={cd.days} label="days" />
            <TimeBlock value={cd.hours} label="hours" />
            <TimeBlock value={cd.minutes} label="mins" />
          </View>
        ) : (
          <Text style={[styles.muted, { color: colors.text }]}>No countdown yet — tap to add one.</Text>
        )}
        {countdown && (
          <Text style={[styles.muted, { color: colors.text, marginTop: spacing.sm }]}>
            {friendlyDate(countdown.targetAt, me?.timeZone ?? 'UTC')}
          </Text>
        )}
      </Card>

      {/* Time-zone clocks */}
      <SectionHeader title="Both of us, right now" />
      <Card>
        <ClockRow name={me?.name ?? 'Me'} time={todayMe} zone={me ? shortZone(me.timeZone) : ''} awake />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <ClockRow
          name={partner?.name ?? 'Partner'}
          time={todayPartner}
          zone={partner ? shortZone(partner.timeZone) : ''}
          awake={!partnerAsleep}
          asleepHint={partnerAsleep ? "they're probably asleep 🌙" : undefined}
        />
      </Card>

      {/* Quick notes */}
      <SectionHeader title="Little hellos" />
      <View style={styles.row}>
        <GhostButton title="☀️ Good morning" onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); sendQuickNote('morning'); }} style={{ flex: 1, marginRight: spacing.sm }} />
        <GhostButton title="🌙 Good night" onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); sendQuickNote('night'); }} style={{ flex: 1 }} />
      </View>

      {/* Affections */}
      <SectionHeader title="Love & kisses" />
      <View style={styles.affectionRow}>
        {AFFECTIONS.map((a) => (
          <AffectionButton
            key={a.kind}
            emoji={a.emoji}
            label={a.label}
            onPress={() => {
              buzz();
              sendAffection(a.kind);
            }}
          />
        ))}
      </View>

      {/* Miss-you meter */}
      <SectionHeader title="Miss-you meter" />
      <Card onPress={() => { buzz(Haptics.ImpactFeedbackStyle.Light); nudgeMissYou(); }}>
        <View style={styles.rowBetween}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            🫶 {partner?.name ?? 'Partner'} misses you: {missYouMeter?.count ?? 0}
          </Text>
          <Text style={[styles.muted, { color: colors.roseDeep }]}>tap to nudge</Text>
        </View>
      </Card>

      {/* Daily question teaser */}
      <SectionHeader title="Daily question" />
      <Card onPress={() => navigation.navigate('Us')}>
        <Text style={[styles.cardTitle, { color: colors.text }]}>💬 {todayQuestion?.text}</Text>
        <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.xs }]}>
          {questionDone ? 'Both of you answered — reveal it in the Us tab!' : `${todayQuestion?.answers.length ?? 0}/2 answered · answer in Us`}
        </Text>
      </Card>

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

function TimeBlock({ value, label }: { value: number; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.timeBlock}>
      <Text style={[styles.timeValue, { color: colors.text }]}>{String(value).padStart(2, '0')}</Text>
      <Text style={[styles.timeLabel, { color: colors.textMuted }]}>{label}</Text>
    </View>
  );
}

function ClockRow({ name, time, zone, awake, asleepHint }: { name: string; time: string; zone: string; awake: boolean; asleepHint?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rowBetween}>
      <View>
        <Text style={[styles.cardTitle, { color: colors.text }]}>{name}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>
          {zone} {asleepHint ? `· ${asleepHint}` : ''}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={[styles.clockText, { color: awake ? colors.text : colors.asleep }]}>{time}</Text>
      </View>
    </View>
  );
}

function AffectionButton({ emoji, label, onPress }: { emoji: string; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      onPress={() => {
        Animated.sequence([
          Animated.spring(scale, { toValue: 1.25, useNativeDriver: true, speed: 40 }),
          Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }),
        ]).start();
        onPress();
      }}
      style={styles.affectionButton}
    >
      <Animated.View style={[styles.affectionInner, { backgroundColor: colors.card, borderColor: colors.border, transform: [{ scale }] }]}>
        <Text style={styles.affectionEmoji}>{emoji}</Text>
        <Text style={[styles.affectionLabel, { color: colors.text }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { ...type.heading },
  muted: { ...type.caption },
  divider: { height: 1, marginVertical: spacing.md },
  countdownRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
  timeBlock: { alignItems: 'center' },
  timeValue: { ...type.display },
  timeLabel: { ...type.caption, marginTop: 2 },
  clockText: { fontSize: 24, fontWeight: '700' },
  affectionRow: { flexDirection: 'row', gap: spacing.md },
  affectionButton: { flex: 1 },
  affectionInner: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  affectionEmoji: { fontSize: 32 },
  affectionLabel: { ...type.caption, marginTop: spacing.xs, fontWeight: '600', textAlign: 'center' },
  modalBackdrop: { flex: 1, justifyContent: 'center', padding: spacing.xl },
  modalCard: { borderRadius: radius.lg, padding: spacing.xl },
});
