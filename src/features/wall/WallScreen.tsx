import { useMemo, useState } from 'react';
import { Alert, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { Screen } from '../../components/ui/Screen';
import { Card } from '../../components/ui/Card';
import { PersonaSwitcher } from '../../components/ui/PersonaSwitcher';
import { Avatar } from '../../components/ui/Avatar';
import { MoodPicker } from '../../components/ui/MoodPicker';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/useTheme';
import { radius, spacing, type } from '../../theme/tokens';
import { MoodEmoji, WallPost } from '../../domain/models';
import { friendlyDate } from '../../services/time';

const REACTION_SET = ['❤️', '😂', '☕', '🎉', '🥰', '🫶'];

type DayHeader = { kind: 'day'; dayKey: string; label: string };
type PostItem = { kind: 'post'; post: WallPost };
type WallItem = DayHeader | PostItem;

export function WallScreen() {
  const { colors } = useTheme();
  const [text, setText] = useState('');
  const [mood, setMood] = useState<MoodEmoji | undefined>();
  const [expandedPost, setExpandedPost] = useState<string | null>(null);

  const activePersona = useAppStore((s) => s.activePersona);
  const profiles = useAppStore((s) => s.profiles);
  const wallPosts = useAppStore((s) => s.wallPosts);
  const addWallPost = useAppStore((s) => s.addWallPost);

  const me = profiles.find((p) => p.id === 'me');
  const zone = me?.timeZone ?? 'America/New_York';

  const sorted = useMemo(() => [...wallPosts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [wallPosts]);

  const items = useMemo<WallItem[]>(() => {
    const out: WallItem[] = [];
    let lastDay = '';
    for (const post of sorted) {
      if (post.dayKey !== lastDay) {
        out.push({ kind: 'day', dayKey: post.dayKey, label: friendlyDate(post.createdAt, zone).toUpperCase() });
        lastDay = post.dayKey;
      }
      out.push({ kind: 'post', post });
    }
    return out;
  }, [sorted, zone]);

  const submitPost = (photoUri?: string) => {
    if (!text.trim() && !photoUri) {
      Alert.alert('Say something', 'Write a little note about your day first.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addWallPost(text.trim(), mood, photoUri);
    setText('');
    setMood(undefined);
  };

  const attachPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach a picture.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) submitPost(result.assets[0].uri);
  };

  const renderItem = ({ item }: { item: WallItem }) => {
    if (item.kind === 'day') {
      return <Text style={[styles.dayHeader, { color: colors.textMuted }]}>{item.label}</Text>;
    }
    return (
      <PostCard
        post={item.post}
        expanded={expandedPost === item.post.id}
        onToggleReplies={() => setExpandedPost(expandedPost === item.post.id ? null : item.post.id)}
      />
    );
  };

  const composer = (
    <View>
      <PersonaSwitcher />
      <Text style={[styles.overline, { color: colors.textMuted, marginTop: spacing.lg }]}>Your space</Text>
      <Text style={[styles.title, { color: colors.text }]}>The Wall</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>
        The little things you'd tell each other if you were in the same room.
      </Text>

      <Card style={{ marginTop: spacing.xl }}>
        <View style={styles.composerRow}>
          <Avatar name={profiles.find((p) => p.id === activePersona)?.name ?? 'You'} size={36} />
          <Text style={[styles.composerQuestion, { color: colors.text }]}>How's your day going?</Text>
        </View>
        <TextInput
          placeholder="Share a little piece of your day…"
          placeholderTextColor={colors.textMuted}
          value={text}
          onChangeText={setText}
          multiline
          style={[styles.composerInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
        />
        <MoodPicker value={mood} onChange={setMood} />
        <View style={styles.composerActions}>
          <Pressable onPress={attachPhoto} style={[styles.addPhotoBtn, { borderColor: colors.border }]}>
            <Ionicons name="image-outline" size={16} color={colors.roseDeep} />
            <Text style={[styles.addPhotoText, { color: colors.roseDeep }]}>Add photo</Text>
          </Pressable>
          <Pressable onPress={() => submitPost()} style={[styles.shareBtn, { backgroundColor: colors.hero }]}>
            <Text style={styles.shareBtnText}>Share post</Text>
          </Pressable>
        </View>
      </Card>
    </View>
  );

  return (
    <Screen padded={false}>
      <FlatList
        data={items}
        keyExtractor={(item) => (item.kind === 'day' ? `day_${item.dayKey}` : item.post.id)}
        renderItem={renderItem}
        ListHeaderComponent={composer}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, width: '100%', maxWidth: 960, alignSelf: 'center' }}
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.textMuted }]}>No posts yet — share how your day is going.</Text>
        }
      />
    </Screen>
  );
}

function PostCard({ post, expanded, onToggleReplies }: { post: WallPost; expanded: boolean; onToggleReplies: () => void }) {
  const { colors } = useTheme();
  const activePersona = useAppStore((s) => s.activePersona);
  const profiles = useAppStore((s) => s.profiles);
  const reactions = useAppStore((s) => s.wallReactions);
  const replies = useAppStore((s) => s.wallReplies);
  const toggleReaction = useAppStore((s) => s.toggleReaction);
  const addReply = useAppStore((s) => s.addReply);
  const deleteWallPost = useAppStore((s) => s.deleteWallPost);
  const [replyText, setReplyText] = useState('');

  const author = profiles.find((p) => p.id === post.authorId);
  const mine = post.authorId === activePersona;
  const postReactions = reactions.filter((r) => r.postId === post.id);
  const postReplies = replies.filter((r) => r.postId === post.id);

  const sendReply = () => {
    if (!replyText.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addReply(post.id, replyText.trim());
    setReplyText('');
  };

  return (
    <Card>
      <View style={styles.postHeader}>
        <Avatar name={author?.name ?? '?'} size={36} />
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={[styles.author, { color: colors.text }]}>{author?.name}</Text>
          <Text style={[styles.meta, { color: colors.textMuted }]}>{friendlyDate(post.createdAt, author?.timeZone ?? 'UTC')} · {new Date(post.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</Text>
        </View>
        {mine && (
          <Pressable onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); deleteWallPost(post.id); }} hitSlop={8}>
            <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
          </Pressable>
        )}
      </View>

      <View style={styles.postBody}>
        {post.mood ? <Text style={styles.mood}>{post.mood}</Text> : null}
        <Text style={[styles.postText, { color: colors.text }]}>{post.text}</Text>
      </View>
      {post.photoUri ? <Image source={{ uri: post.photoUri }} style={styles.postPhoto} /> : null}

      <View style={styles.reactionRow}>
        {REACTION_SET.map((emoji) => {
          const count = postReactions.filter((r) => r.emoji === emoji).length;
          const active = postReactions.some((r) => r.emoji === emoji && r.authorId === activePersona);
          return (
            <Pressable
              key={emoji}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); toggleReaction(post.id, emoji); }}
              style={[styles.reactionPill, { backgroundColor: active ? colors.blush : colors.background, borderColor: colors.border }]}
            >
              <Text style={styles.reactionEmoji}>{emoji}</Text>
              {count > 0 && <Text style={[styles.reactionCount, { color: colors.textMuted }]}>{count}</Text>}
            </Pressable>
          );
        })}
      </View>

      <Pressable onPress={onToggleReplies} style={styles.replyToggle}>
        <Text style={[styles.meta, { color: colors.roseDeep }]}>
          {postReplies.length ? `${postReplies.length} repl${postReplies.length === 1 ? 'y' : 'ies'}` : 'Reply'}
        </Text>
      </Pressable>

      {expanded && (
        <View>
          {postReplies.map((r) => (
            <View key={r.id} style={styles.replyRow}>
              <Text style={[styles.replyName, { color: colors.roseDeep }]}>
                {profiles.find((p) => p.id === r.authorId)?.name ?? 'Someone'}:{' '}
              </Text>
              <Text style={[styles.replyText, { color: colors.text }]}>{r.text}</Text>
            </View>
          ))}
          <View style={styles.replyComposer}>
            <TextInput
              placeholder="Write a reply…"
              placeholderTextColor={colors.textMuted}
              value={replyText}
              onChangeText={setReplyText}
              style={[styles.replyInput, { color: colors.text, backgroundColor: colors.background, borderColor: colors.border }]}
            />
            <Pressable onPress={sendReply} hitSlop={8}>
              <Ionicons name="arrow-up-circle" size={28} color={colors.rose} />
            </Pressable>
          </View>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  overline: { ...type.overline },
  title: { ...type.title, marginTop: spacing.xs },
  subtitle: { ...type.body, marginTop: spacing.xs },
  composerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  composerQuestion: { ...type.body, fontWeight: '700', marginLeft: spacing.sm },
  composerInput: {
    ...type.body,
    minHeight: 64,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  composerActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md },
  addPhotoBtn: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: radius.pill, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, gap: 6 },
  addPhotoText: { ...type.caption, fontWeight: '700' },
  shareBtn: { borderRadius: radius.pill, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  shareBtnText: { color: '#FFFFFF', fontWeight: '700' },
  dayHeader: { ...type.overline, marginTop: spacing.xl, marginBottom: spacing.sm },
  empty: { textAlign: 'center', marginTop: spacing.xl },
  postHeader: { flexDirection: 'row', alignItems: 'center' },
  author: { ...type.body, fontWeight: '700' },
  meta: { ...type.caption },
  postBody: { marginTop: spacing.sm },
  mood: { fontSize: 24, marginBottom: spacing.xs },
  postText: { ...type.body, lineHeight: 22 },
  postPhoto: { width: '100%', height: 200, borderRadius: radius.md, marginTop: spacing.md },
  reactionRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.md, gap: spacing.xs },
  reactionPill: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  reactionEmoji: { fontSize: 14 },
  reactionCount: { ...type.caption, marginLeft: 3 },
  replyToggle: { marginTop: spacing.sm },
  replyRow: { flexDirection: 'row', marginTop: spacing.sm, flexWrap: 'wrap' },
  replyName: { ...type.caption, fontWeight: '700' },
  replyText: { ...type.caption },
  replyComposer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  replyInput: { flex: 1, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginRight: spacing.sm },
});
