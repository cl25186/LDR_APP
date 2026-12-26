// ---------------------------------------------------------------------------
// Domain models — the single source of truth for the local MVP.
// Everything persists as JSON; photos/audio persist as file URIs.
// ---------------------------------------------------------------------------

export type PersonaId = 'me' | 'partner';

export interface UserProfile {
  id: PersonaId;
  name: string;
  phone: string;
  avatarUri?: string;
  timeZone: string; // IANA zone, e.g. America/New_York
  city: string;
  isMain: boolean;
}

/** Fake users the demo search runs against. */
export interface DemoUser {
  id: string;
  name: string;
  phone: string;
  timeZone: string;
  city: string;
}

export type ConnectionStatus = 'pending' | 'accepted';

export interface Connection {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: ConnectionStatus;
  sentAt: string; // ISO
  acceptedAt?: string; // ISO
}

export interface Presence {
  userId: string;
  online: boolean;
  lastActiveAt: string; // ISO
}

export type MoodEmoji = '😄' | '🙂' | '😐' | '😔' | '😢' | '🥳' | '😴' | '😤';
export const MOOD_EMOJIS: MoodEmoji[] = ['😄', '🙂', '😐', '😔', '😢', '🥳', '😴', '😤'];

export interface WallPost {
  id: string;
  authorId: string;
  dayKey: string; // YYYY-MM-DD in the author's local date
  text: string;
  mood?: MoodEmoji;
  photoUri?: string;
  createdAt: string; // ISO
}

export interface WallReaction {
  id: string;
  postId: string;
  authorId: string;
  emoji: string;
}

export interface WallReply {
  id: string;
  postId: string;
  authorId: string;
  text: string;
  createdAt: string; // ISO
}

export type Precision = 'city' | 'precise';

export interface LocationSnapshot {
  userId: string;
  lat: number;
  lon: number;
  city: string;
  precision: Precision;
  sharingEnabled: boolean;
  updatedAt: string; // ISO
}

export interface Countdown {
  id: string;
  title: string;
  targetAt: string; // ISO
  source: 'manual' | 'flight';
  flightId?: string;
}

export interface Flight {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string; // airport/city label
  destination: string;
  departAt: string; // ISO
  arriveAt: string; // ISO
}

export type ScheduleCategory = 'work' | 'class' | 'sleep' | 'commitment';
export const SCHEDULE_CATEGORIES: { key: ScheduleCategory; label: string; color: string }[] = [
  { key: 'work', label: 'Work', color: '#D96C7B' },
  { key: 'class', label: 'Class', color: '#C792EA' },
  { key: 'sleep', label: 'Sleep', color: '#7C8DB5' },
  { key: 'commitment', label: 'Commitment', color: '#E8A0A8' },
];

export interface ScheduleBlock {
  id: string;
  userId: string;
  dayOfWeek: number; // 0 = Sunday … 6 = Saturday
  startMinute: number; // minutes from midnight
  endMinute: number;
  category: ScheduleCategory;
  label: string;
}

export type AffectionKind = 'kiss' | 'hug' | 'thinking';
export const AFFECTIONS: { kind: AffectionKind; emoji: string; label: string }[] = [
  { kind: 'kiss', emoji: '💋', label: 'Kiss' },
  { kind: 'hug', emoji: '🤗', label: 'Hug' },
  { kind: 'thinking', emoji: '💭', label: 'Thinking of you' },
];

export interface Affection {
  id: string;
  senderId: string;
  kind: AffectionKind;
  sentAt: string; // ISO
}

export type QuickNoteKind = 'morning' | 'night';
export interface QuickNote {
  id: string;
  senderId: string;
  kind: QuickNoteKind;
  sentAt: string; // ISO
}

export interface DailyAnswer {
  userId: string;
  text: string;
  answeredAt: string; // ISO
}

export interface DailyQuestion {
  id: string;
  dateKey: string; // YYYY-MM-DD
  text: string;
  answers: DailyAnswer[];
}

export interface Photo {
  id: string;
  ownerId: string;
  uri?: string; // optional — seed photos render as gradient placeholders
  caption: string;
  takenAt: string; // ISO
}

export interface VoiceNote {
  id: string;
  authorId: string;
  uri: string; // file URI
  durationMs: number;
  createdAt: string; // ISO
}

export interface MoodCheckIn {
  id: string;
  userId: string;
  dateKey: string; // YYYY-MM-DD
  mood: MoodEmoji;
  note?: string;
}

export type MilestoneKind = 'anniversary' | 'daysTogether' | 'nextVisit' | 'other';
export interface Milestone {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  kind: MilestoneKind;
}

export interface BucketItem {
  id: string;
  title: string;
  checked: boolean;
}

export type DateNightCategory = 'video-call' | 'movie' | 'playlist';
export interface DateNightIdea {
  id: string;
  title: string;
  category: DateNightCategory;
  link?: string;
  picked: boolean;
}

export interface MissYouMeter {
  userId: string; // whose meter is being raised (the partner's)
  count: number;
  updatedAt: string; // ISO
}

export interface AppBanner {
  id: string;
  kind: string;
  title: string;
  body?: string;
  createdAt: string; // ISO
  seen: boolean;
}

/** The complete persisted shape (one document in AsyncStorage). */
export interface PersistedAppData {
  onboarded: boolean;
  activePersona: PersonaId;
  profiles: UserProfile[];
  demoUsers: DemoUser[];
  connections: Connection[];
  presences: Presence[];
  wallPosts: WallPost[];
  wallReactions: WallReaction[];
  wallReplies: WallReply[];
  locations: LocationSnapshot[];
  countdowns: Countdown[];
  flights: Flight[];
  scheduleBlocks: ScheduleBlock[];
  affections: Affection[];
  quickNotes: QuickNote[];
  questions: DailyQuestion[];
  photos: Photo[];
  voiceNotes: VoiceNote[];
  moods: MoodCheckIn[];
  milestones: Milestone[];
  bucketItems: BucketItem[];
  dateNightIdeas: DateNightIdea[];
  missYou: MissYouMeter[];
  banners: AppBanner[];
}
