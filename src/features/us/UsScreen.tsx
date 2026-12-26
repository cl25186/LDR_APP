import React, { useState } from 'react';
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { SectionHeader } from '../../components/ui/SectionHeader';
import { PrimaryButton, GhostButton } from '../../components/ui/Buttons';
import { TextField } from '../../components/ui/TextField';
import { MoodPicker } from '../../components/ui/MoodPicker';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { DateNightCategory, MoodEmoji, MilestoneKind } from '../../domain/models';
import { VoiceNotesModal } from './VoiceNotesModal';

type HubModal = 'question' | 'album' | 'voice' | 'mood' | 'milestones' | 'bucket' | 'datenight' | 'settings' | null;

const HUB_ITEMS: { key: HubModal; emoji: string; title: string; body: string }[] = [
  { key: 'question', emoji: '💬', title: 'Daily question', body: 'Answer separately, reveal together.' },
  { key: 'album', emoji: '📸', title: 'Photo album & memories', body: 'Keep the moments you want to remember.' },
  { key: 'voice', emoji: '🎙️', title: 'Voice notes', body: 'A little hello they can replay.' },
  { key: 'mood', emoji: '🌤️', title: 'Mood check-ins', body: 'Tell each other how today feels.' },
  { key: 'milestones', emoji: '🏆', title: 'Milestones', body: 'Celebrate your dates and days together.' },
  { key: 'bucket', emoji: '🪣', title: 'Bucket list', body: 'Make plans, big and small.' },
  { key: 'datenight', emoji: '🎬', title: 'Date night planner', body: 'Make a night of it, even from afar.' },
  { key: 'settings', emoji: '⚙️', title: 'Settings & demo', body: 'Edit profiles and try partner linking.' },
];

export function UsScreen() {
  const { colors } = useTheme();
  const [active, setActive] = useState<HubModal>(null);
  const { width } = useWindowDimensions();
  const wide = width >= 880;

  return (
    <Screen scroll>
      <PersonaSwitcher />
      <Text style={[styles.overline, { color: colors.textMuted, marginTop: spacing.lg }]}>Your space</Text>
      <Text style={[styles.title, { color: colors.text }]}>Our little world</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        A place for the memories you've made and the things you're dreaming up.
      </Text>

      <View style={[styles.grid, wide ? { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md } : null]}>
        {HUB_ITEMS.map((item) => (
          <Card
            key={item.key}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setActive(item.key); }}
            style={[wide ? { width: '48%', flexGrow: 1 } : null, styles.gridCard]}
          >
            <View style={styles.hubRow}>
              <View style={[styles.hubIcon, { backgroundColor: colors.blush }]}>
                <Text style={styles.hubEmoji}>{item.emoji}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
                <Text style={[styles.muted, { color: colors.textMuted }]}>{item.body}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
            </View>
          </Card>
        ))}
      </View>

      <DailyQuestionModal visible={active === 'question'} onClose={() => setActive(null)} />
      <AlbumModal visible={active === 'album'} onClose={() => setActive(null)} />
      <VoiceNotesModal visible={active === 'voice'} onClose={() => setActive(null)} />
      <MoodModal visible={active === 'mood'} onClose={() => setActive(null)} />
      <MilestonesModal visible={active === 'milestones'} onClose={() => setActive(null)} />
      <BucketListModal visible={active === 'bucket'} onClose={() => setActive(null)} />
      <DateNightModal visible={active === 'datenight'} onClose={() => setActive(null)} />
      <SettingsModal visible={active === 'settings'} onClose={() => setActive(null)} />
    </Screen>
  );
}

function ModalShell({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: colors.overlay }]}>
        <View style={[styles.modal, { backgroundColor: colors.background }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10}>
              <Ionicons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: spacing.xxl }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DailyQuestionModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const questions = useAppStore((s) => s.questions);
  const profiles = useAppStore((s) => s.profiles);
  const activePersona = useAppStore((s) => s.activePersona);
  const answerQuestion = useAppStore((s) => s.answerQuestion);
  const [answer, setAnswer] = useState('');

  const q = questions[questions.length - 1];
  const both = q && q.answers.length >= 2;
  const myAnswer = q?.answers.find((a) => a.userId === activePersona);

  return (
    <ModalShell visible={visible} onClose={onClose} title="Daily question">
      <Text style={[styles.question, { color: colors.text }]}>{q?.text}</Text>
      {both ? (
        q?.answers.map((a) => (
          <Card key={a.userId}>
            <Text style={[styles.muted, { color: colors.roseDeep }]}>
              {profiles.find((p) => p.id === a.userId)?.name ?? 'Someone'}
            </Text>
            <Text style={[styles.title, { color: colors.text }]}>{a.text}</Text>
          </Card>
        ))
      ) : (
        <>
          {myAnswer ? (
            <Card>
              <Text style={[styles.title, { color: colors.text }]}>{myAnswer.text}</Text>
              <Text style={[styles.muted, { color: colors.textMuted }]}>
                Waiting for the other answer… switch persona to answer.
              </Text>
            </Card>
          ) : (
            <>
              <TextField placeholder="Your answer…" value={answer} onChangeText={setAnswer} multiline />
              <PrimaryButton
                title="Answer"
                onPress={() => {
                  if (!answer.trim()) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  answerQuestion(q!.id, answer.trim());
                  setAnswer('');
                }}
              />
            </>
          )}
        </>
      )}
    </ModalShell>
  );
}

function AlbumModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const photos = useAppStore((s) => s.photos);
  const profiles = useAppStore((s) => s.profiles);
  const addPhoto = useAppStore((s) => s.addPhoto);
  const [caption, setCaption] = useState('');

  const pickAndAdd = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to add memories.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      addPhoto(caption.trim() || new Date().toLocaleDateString(), result.assets[0].uri);
      setCaption('');
    }
  };

  const sorted = [...photos].sort((a, b) => b.takenAt.localeCompare(a.takenAt));

  return (
    <ModalShell visible={visible} onClose={onClose} title="Photo album & memories">
      <TextField placeholder="Caption (optional)" value={caption} onChangeText={setCaption} />
      <PrimaryButton title="+ Add photo" onPress={pickAndAdd} />
      {sorted.length === 0 ? (
        <EmptyState emoji="📸" title="No photos yet" body="Add your first shared memory." />
      ) : (
        <View style={styles.photoGrid}>
          {sorted.map((p) => (
            <View key={p.id} style={[styles.photoTile, { backgroundColor: colors.card, borderColor: colors.border }]}>
              {p.uri ? (
                <Image source={{ uri: p.uri }} style={styles.photo} />
              ) : (
                <View style={[styles.photoPlaceholder, { backgroundColor: colors.blush }]}>
                  <Text style={styles.photoPlaceholderText}>🖼️</Text>
                </View>
              )}
              <Text style={[styles.muted, { color: colors.textMuted, padding: spacing.sm }]}>
                {p.caption} · {profiles.find((x) => x.id === p.ownerId)?.name}
              </Text>
            </View>
          ))}
        </View>
      )}
    </ModalShell>
  );
}

function MoodModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const moods = useAppStore((s) => s.moods);
  const profiles = useAppStore((s) => s.profiles);
  const activePersona = useAppStore((s) => s.activePersona);
  const addMood = useAppStore((s) => s.addMood);
  const [mood, setMood] = useState<MoodEmoji>('🙂');
  const [note, setNote] = useState('');

  const sorted = [...moods].sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 14);

  return (
    <ModalShell visible={visible} onClose={onClose} title="Mood check-ins">
      <Text style={[styles.muted, { color: colors.textMuted, marginBottom: spacing.sm }]}>
        Checking in as {profiles.find((p) => p.id === activePersona)?.name}
      </Text>
      <MoodPicker value={mood} onChange={setMood} />
      <View style={{ height: spacing.md }} />
      <TextField placeholder="A note (optional)" value={note} onChangeText={setNote} />
      <PrimaryButton
        title="Check in"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          addMood(mood, note.trim() || undefined);
          setNote('');
        }}
      />
      <SectionHeader title="Recent check-ins" />
      {sorted.map((m) => (
        <View key={m.id} style={styles.moodRow}>
          <Text style={styles.hubEmoji}>{m.mood}</Text>
          <Text style={[styles.title, { color: colors.text }]}>
            {profiles.find((p) => p.id === m.userId)?.name} · {m.dateKey}
            {m.note ? ` — ${m.note}` : ''}
          </Text>
        </View>
      ))}
    </ModalShell>
  );
}

function MilestonesModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const milestones = useAppStore((s) => s.milestones);
  const connections = useAppStore((s) => s.connections);
  const addMilestone = useAppStore((s) => s.addMilestone);
  const deleteMilestone = useAppStore((s) => s.deleteMilestone);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [kind, setKind] = useState<MilestoneKind>('other');

  const acceptedAt = connections.find((c) => c.status === 'accepted')?.acceptedAt;
  const daysTogether = acceptedAt ? Math.floor((Date.now() - new Date(acceptedAt).getTime()) / 86_400_000) : 0;

  return (
    <ModalShell visible={visible} onClose={onClose} title="Milestones">
      <Card variant="accent">
        <Text style={[styles.title, { color: colors.text }]}>💞 Days together</Text>
        <Text style={[styles.bigNumber, { color: colors.text }]}>{daysTogether}</Text>
      </Card>
      {milestones.map((m) => (
        <Card key={m.id}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>{m.title}</Text>
              <Text style={[styles.muted, { color: colors.textMuted }]}>{m.date} · {m.kind}</Text>
            </View>
            <Ionicons name="trash-outline" size={18} color={colors.textMuted} onPress={() => deleteMilestone(m.id)} />
          </View>
        </Card>
      ))}
      <SectionHeader title="Add milestone" />
      <TextField placeholder="Title" value={title} onChangeText={setTitle} />
      <TextField placeholder="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} />
      <View style={styles.kindRow}>
        {(['anniversary', 'daysTogether', 'nextVisit', 'other'] as MilestoneKind[]).map((k) => (
          <Pressable
            key={k}
            onPress={() => setKind(k)}
            style={[styles.kindPill, { backgroundColor: kind === k ? colors.rose : colors.card, borderColor: colors.border }]}
          >
            <Text style={{ color: kind === k ? '#FFF' : colors.text }}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton
        title="Add"
        onPress={() => {
          if (!title.trim() || !date.trim()) return;
          addMilestone(title.trim(), date.trim(), kind);
          setTitle('');
          setDate('');
        }}
      />
    </ModalShell>
  );
}

function BucketListModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const items = useAppStore((s) => s.bucketItems);
  const addItem = useAppStore((s) => s.addBucketItem);
  const toggleItem = useAppStore((s) => s.toggleBucketItem);
  const deleteItem = useAppStore((s) => s.deleteBucketItem);
  const [title, setTitle] = useState('');

  return (
    <ModalShell visible={visible} onClose={onClose} title="Bucket list">
      {items.map((item) => (
        <Card key={item.id}>
          <View style={styles.rowBetween}>
            <Pressable onPress={() => toggleItem(item.id)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.bucketCheck, { color: item.checked ? colors.success : colors.textMuted }]}>
                {item.checked ? '✅' : '⬜'}
              </Text>
              <Text style={[styles.title, { color: colors.text, textDecorationLine: item.checked ? 'line-through' : 'none' }]}>
                {item.title}
              </Text>
            </Pressable>
            <Ionicons name="trash-outline" size={18} color={colors.textMuted} onPress={() => deleteItem(item.id)} />
          </View>
        </Card>
      ))}
      <TextField placeholder="Add a shared plan…" value={title} onChangeText={setTitle} />
      <PrimaryButton
        title="Add"
        onPress={() => {
          if (!title.trim()) return;
          addItem(title.trim());
          setTitle('');
        }}
      />
    </ModalShell>
  );
}

function DateNightModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const ideas = useAppStore((s) => s.dateNightIdeas);
  const addIdea = useAppStore((s) => s.addDateNightIdea);
  const togglePicked = useAppStore((s) => s.toggleDateNightPicked);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<DateNightCategory>('video-call');

  const categories: { key: DateNightCategory; label: string }[] = [
    { key: 'video-call', label: 'Video call' },
    { key: 'movie', label: 'Movie' },
    { key: 'playlist', label: 'Playlist' },
  ];

  return (
    <ModalShell visible={visible} onClose={onClose} title="Date night planner">
      {categories.map((c) => {
        const list = ideas.filter((i) => i.category === c.key);
        return (
          <View key={c.key}>
            <SectionHeader title={c.label} />
            {list.length === 0 && <Text style={[styles.muted, { color: colors.textMuted }]}>Nothing here yet.</Text>}
            {list.map((i) => (
              <Pressable key={i.id} onPress={() => togglePicked(i.id)}>
                <Card>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.title, { color: colors.text }]}>
                      {i.picked ? '⭐ ' : ''}{i.title}
                    </Text>
                    <Text style={{ color: colors.roseDeep }}>{i.picked ? 'picked' : 'tap to pick'}</Text>
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        );
      })}
      <SectionHeader title="Add idea" />
      <TextField placeholder="Idea (e.g. watch a movie in sync)" value={title} onChangeText={setTitle} />
      <View style={styles.kindRow}>
        {categories.map((c) => (
          <Pressable
            key={c.key}
            onPress={() => setCategory(c.key)}
            style={[styles.kindPill, { backgroundColor: category === c.key ? colors.rose : colors.card, borderColor: colors.border }]}
          >
            <Text style={{ color: category === c.key ? '#FFF' : colors.text }}>{c.label}</Text>
          </Pressable>
        ))}
      </View>
      <PrimaryButton
        title="Add"
        onPress={() => {
          if (!title.trim()) return;
          addIdea(title.trim(), category);
          setTitle('');
        }}
      />
    </ModalShell>
  );
}

function SettingsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const profiles = useAppStore((s) => s.profiles);
  const connections = useAppStore((s) => s.connections);
  const reseedDemo = useAppStore((s) => s.reseedDemo);
  const resetToOnboarding = useAppStore((s) => s.resetToOnboarding);

  return (
    <ModalShell visible={visible} onClose={onClose} title="Settings & demo">
      <Card>
        {profiles.map((p) => (
          <Text key={p.id} style={[styles.title, { color: colors.text }]}>
            {p.isMain ? 'Me' : 'Partner'}: {p.name} · {p.phone} · {p.timeZone}
          </Text>
        ))}
        <Text style={[styles.muted, { color: colors.textMuted, marginTop: spacing.sm }]}>
          Status: {connections[0]?.status ?? 'not connected'}
        </Text>
      </Card>
      <GhostButton
        title="Reload demo data"
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          reseedDemo();
        }}
      />
      <GhostButton
        title="Restart onboarding"
        style={{ marginTop: spacing.sm }}
        onPress={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          resetToOnboarding();
        }}
      />
    </ModalShell>
  );
}

const styles = StyleSheet.create({
  overline: { ...type.overline },
  subtitle: { ...type.body, marginTop: spacing.xs },
  grid: { marginTop: spacing.xl },
  gridCard: { marginBottom: spacing.md },
  hubRow: { flexDirection: 'row', alignItems: 'center' },
  hubIcon: { width: 44, height: 44, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  hubEmoji: { fontSize: 22 },
  title: { ...type.heading },
  muted: { ...type.caption },
  question: { ...type.title, marginBottom: spacing.md },
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  modal: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, maxHeight: '88%', padding: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
  photoTile: { width: '48%', borderRadius: radius.md, borderWidth: 1, overflow: 'hidden' },
  photo: { width: '100%', height: 130 },
  photoPlaceholder: { width: '100%', height: 130, alignItems: 'center', justifyContent: 'center' },
  photoPlaceholderText: { fontSize: 32 },
  moodRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bigNumber: { ...type.display, marginTop: spacing.xs },
  kindRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
  kindPill: { borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  bucketCheck: { fontSize: 20, marginRight: spacing.sm },
});
