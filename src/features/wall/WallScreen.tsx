import React, { useMemo, useState } from 'react';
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

const REACTION_SET = ['🥰', '😂', '🫶', '😢', '👍', '🔥'];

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
  const wallReactions = useAppStore((s) => s.wallReactions);
  const wallReplies = useAppStore((s) => s.wallReplies);
  const addWallPost = useAppStore((s) => s.addWallPost);
  const deleteWallPost = useAppStore((s) => s.deleteWallPost);
  const toggleReaction = useAppStore((s) => s.toggleReaction);
  const addReply = useAppStore((s) => s.addReply);

  const me = profiles.find((p) => p.id === 'me');
  const zone = me?.timeZone ?? 'America/New_York';

  const sorted = useMemo(() => [...wallPosts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [wallPosts]);

  const items = useMemo<WallItem[]>(() => {
    const out: WallItem[] = [];
    let lastDay = '';
    for (const post of sorted) {
      if (post.dayKey !== lastDay) {
        out.push({ kind: 'day', dayKey: post.dayKey, label: friendlyDate(post.createdAt, zone) });
        lastDay = post.dayKey;
      }
      out.push({ kind: 'post', post });
    }
    return out;
  }, [sorted, zone]);

  const pickPhoto = async (): Promise<string | undefined> => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to attach a picture.');
      return undefined;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    return result.canceled ? undefined : result.assets[0].uri;
  };

  const submitPost = async () => {
    if (!text.trim()) {
      Alert.alert('Say something', 'Write a little note about your day first.');
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    addWallPost(text.trim(), mood, undefined);
    setText('');
    setMood(undefined);
  };

  const attachPhoto = async () => {
    const uri = await pickPhoto();
    if (uri) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      addWallPost(text.trim() || '📷', mood, uri);
      setText('');
      setMood(undefined);
    }
  };

  const renderItem = ({ item }: { item: WallItem }) => {
    if (item.kind === 'day') {
      return <Text style={[styles.dayHeader, { color: colors.textMuted }]}>{item.label}</Text>;
    }
    return <PostCard
      post={item.post}
      expanded={expandedPost === item.post.id}
      onToggleReplies={() => setExpandedPost(expandedPost === item.post.id ? null : item.post.id)}
    />;
  };

  const composer = (
    <View>
      <PersonaSwitcher />
      <Card style={{ marginTop: spacing.lg }}>
        <View style={styles.composerRow}>
          <Avatar name={profiles.find((p) => p.id === activePersona)?.name ?? 'You'} size={36} />
          <TextInput
            placeholder="How is your day going?"
            placeholderTextColor={colors.textMuted}
            value={text}
            onChangeText={setText}
            multiline
            style={[styles.composerInput, { color: colors.text }]}
          />
        </View>
        <MoodPicker value={mood} onChange={setMood} />
        <View style={styles.composerActions}>
          <Pressable onPress={attachPhoto} style={styles.iconBtn}>
            <Ionicons name="image-outline" size={22} color={colors.roseDeep} />
          </Pressable>
          <Pressable
            onPress={submitPost}
            style={[styles.postBtn, { backgroundColor: colors.rose }]}
          >
            <Text style={styles.postBtnText}>Post</Text>
          </Pressable>
        </View>
      </Card>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Your day wall</Text>
    </View>
  );

  return (
    <Screen padded={false}>
      <FlatList
        data={items}
        keyExtractor={(item) => (item.kind === 'day' ? `day_${item.dayKey}` : item.post.id)}
        renderItem={renderItem}
        ListHeaderComponent={composer}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl }}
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
          <Text style={[styles.meta, { color: colors.textMuted }]}>{friendlyDate(post.createdAt, author?.timeZone ?? 'UTC')}</Text>
        </View>
        {mine && (
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              deleteWallPost(post.id);
            }}
            hitSlop={8}
          >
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
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                toggleReaction(post.id, emoji);
              }}
              style={[styles.reactionPill, { backgroundColor: active ? colors.blush : colors.background }]}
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
              style={[styles.replyInput, { color: colors.text, backgroundColor: colors.background }]}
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
  composerRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: spacing.md },
  composerInput: { flex: 1, marginLeft: spacing.sm, ...type.body, minHeight: 44, padding: 0 },
  composerActions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', marginTop: spacing.md },
  iconBtn: { padding: spacing.sm, marginRight: spacing.md },
  postBtn: { borderRadius: radius.pill, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm },
  postBtnText: { color: '#FFFFFF', fontWeight: '700' },
  sectionTitle: { ...type.title, marginTop: spacing.xl, marginBottom: spacing.sm },
  dayHeader: { ...type.caption, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1, marginTop: spacing.lg, marginBottom: spacing.sm },
  empty: { textAlign: 'center', marginTop: spacing.xl },
  postHeader: { flexDirection: 'row', alignItems: 'center' },
  author: { ...type.body, fontWeight: '700' },
  meta: { ...type.caption },
  postBody: { marginTop: spacing.sm },
  mood: { fontSize: 28, marginBottom: spacing.xs },
  postText: { ...type.body, lineHeight: 22 },
  postPhoto: { width: '100%', height: 200, borderRadius: radius.md, marginTop: spacing.md },
  reactionRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: spacing.md, gap: spacing.xs },
  reactionPill: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 4 },
  reactionEmoji: { fontSize: 16 },
  reactionCount: { ...type.caption, marginLeft: 3 },
  replyToggle: { marginTop: spacing.sm },
  replyRow: { flexDirection: 'row', marginTop: spacing.sm, flexWrap: 'wrap' },
  replyName: { ...type.caption, fontWeight: '700' },
  replyText: { ...type.caption },
  replyComposer: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
  replyInput: { flex: 1, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, marginRight: spacing.sm },
});
