import { create } from 'zustand';
import {
  AffectionKind,
  AppBanner,
  BucketItem,
  Connection,
  Countdown,
  DailyQuestion,
  DateNightCategory,
  DateNightIdea,
  DemoUser,
  Flight,
  LocationSnapshot,
  Milestone,
  MoodCheckIn,
  MoodEmoji,
  PersistedAppData,
  PersonaId,
  Photo,
  Precision,
  Presence,
  QuickNote,
  QuickNoteKind,
  ScheduleBlock,
  ScheduleCategory,
  UserProfile,
  VoiceNote,
  WallPost,
  WallReaction,
  WallReply,
} from '../domain/models';
import { loadOrSeed, persistence } from '../data/local/persistence';
import { buildSeedData } from '../data/local/seed';
import { todayKey } from '../services/time';

export const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

const QUESTION_BANK = [
  'What is one tiny thing that reminded you of us today?',
  'What song would describe this week for you?',
  'If we could teleport anywhere for dinner tonight, where would it be?',
  'What is something you are looking forward to telling me?',
  'What is your favorite memory of us so far?',
  'What should we definitely do together on our next visit?',
];

interface AppState extends PersistedAppData {
  hydrated: boolean;

  // lifecycle
  hydrate: () => Promise<void>;
  resetToOnboarding: () => Promise<void>;
  reseedDemo: () => Promise<void>;

  // simulation
  setActivePersona: (id: PersonaId) => void;
  pushBanner: (kind: string, title: string, body?: string) => void;
  dismissBanner: (id: string) => void;

  // onboarding & linking
  createMainProfile: (name: string, phone: string, avatarUri?: string) => void;
  sendConnectionRequest: (demo: DemoUser) => void;
  acceptConnectionRequest: () => void;
  finishOnboarding: () => void;

  // wall
  addWallPost: (text: string, mood?: MoodEmoji, photoUri?: string) => void;
  deleteWallPost: (id: string) => void;
  toggleReaction: (postId: string, emoji: string) => void;
  addReply: (postId: string, text: string) => void;

  // map
  updateMyLocation: (lat: number, lon: number, city?: string) => void;
  setLocationSharing: (enabled: boolean) => void;
  setPrecision: (precision: Precision) => void;

  // countdown & flights
  saveCountdown: (title: string, targetAt: string) => void;
  addFlight: (flight: Omit<Flight, 'id'>) => void;
  deleteFlight: (id: string) => void;

  // schedule
  addScheduleBlock: (block: Omit<ScheduleBlock, 'id'>) => void;
  deleteScheduleBlock: (id: string) => void;

  // affection & quick notes
  sendAffection: (kind: AffectionKind) => void;
  sendQuickNote: (kind: QuickNoteKind) => void;

  // us hub
  answerQuestion: (questionId: string, text: string) => void;
  addPhoto: (caption: string, uri?: string) => void;
  addVoiceNote: (uri: string, durationMs: number) => void;
  addMood: (mood: MoodEmoji, note?: string) => void;
  addMilestone: (title: string, date: string, kind: Milestone['kind']) => void;
  deleteMilestone: (id: string) => void;
  addBucketItem: (title: string) => void;
  toggleBucketItem: (id: string) => void;
  deleteBucketItem: (id: string) => void;
  addDateNightIdea: (title: string, category: DateNightCategory, link?: string) => void;
  toggleDateNightPicked: (id: string) => void;

  // miss-you
  nudgeMissYou: () => void;
}

function snapshot(s: AppState): PersistedAppData {
  return {
    onboarded: s.onboarded,
    activePersona: s.activePersona,
    profiles: s.profiles,
    demoUsers: s.demoUsers,
    connections: s.connections,
    presences: s.presences,
    wallPosts: s.wallPosts,
    wallReactions: s.wallReactions,
    wallReplies: s.wallReplies,
    locations: s.locations,
    countdowns: s.countdowns,
    flights: s.flights,
    scheduleBlocks: s.scheduleBlocks,
    affections: s.affections,
    quickNotes: s.quickNotes,
    questions: s.questions,
    photos: s.photos,
    voiceNotes: s.voiceNotes,
    moods: s.moods,
    milestones: s.milestones,
    bucketItems: s.bucketItems,
    dateNightIdeas: s.dateNightIdeas,
    missYou: s.missYou,
    banners: s.banners,
  };
}

function commit(state: AppState) {
  persistence.save(snapshot(state)).catch(() => undefined);
}

function ensureTodayQuestion(questions: DailyQuestion[], timeZone: string): DailyQuestion[] {
  const key = todayKey(timeZone);
  if (questions.some((q) => q.dateKey === key)) return questions;
  const text = QUESTION_BANK[Math.floor(Date.now() / 86_400_000) % QUESTION_BANK.length];
  return [...questions, { id: uid('question'), dateKey: key, text, answers: [] }];
}

function bannerForAffection(kind: AffectionKind, senderName: string): AppBanner {
  const labels: Record<AffectionKind, string> = {
    kiss: `${senderName} sent you a kiss 💋`,
    hug: `${senderName} sent you a hug 🤗`,
    thinking: `${senderName} is thinking of you 💭`,
  };
  return {
    id: uid('banner'),
    kind: 'affection',
    title: labels[kind],
    body: 'Tap to send one back',
    createdAt: new Date().toISOString(),
    seen: false,
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  ...buildSeedData(),
  hydrated: false,

  hydrate: async () => {
    const data = await loadOrSeed();
    const me = data.profiles.find((p) => p.id === 'me');
    const zone = me?.timeZone ?? 'America/New_York';
    const seed = buildSeedData();
    set({
      ...seed,
      ...data,
      questions: ensureTodayQuestion(data.questions ?? seed.questions, zone),
      hydrated: true,
    });
  },

  resetToOnboarding: async () => {
    const seeded = buildSeedData();
    await persistence.reset();
    set({
      ...seeded,
      onboarded: false,
      profiles: [],
      connections: [],
      wallPosts: [],
      wallReactions: [],
      wallReplies: [],
      affections: [],
      quickNotes: [],
      photos: [],
      voiceNotes: [],
      moods: [],
      banners: [],
      hydrated: true,
    });
    commit(get());
  },

  reseedDemo: async () => {
    await persistence.reset();
    const seeded = buildSeedData();
    set({ ...seeded, hydrated: true });
    commit(get());
  },

  setActivePersona: (id) => {
    set({ activePersona: id });
    commit(get());
  },

  pushBanner: (kind, title, body) => {
    const banner: AppBanner = {
      id: uid('banner'),
      kind,
      title,
      body,
      createdAt: new Date().toISOString(),
      seen: false,
    };
    set({ banners: [banner, ...get().banners].slice(0, 5) });
    commit(get());
  },

  dismissBanner: (id) => {
    set({ banners: get().banners.filter((b) => b.id !== id) });
    commit(get());
  },

  createMainProfile: (name, phone, avatarUri) => {
    const now = new Date().toISOString();
    set({
      profiles: [{ id: 'me', name, phone, avatarUri, timeZone: 'America/New_York', city: 'New York', isMain: true }],
      presences: [{ userId: 'me', online: true, lastActiveAt: now }],
    });
    commit(get());
  },

  sendConnectionRequest: (demo) => {
    const partnerProfile: UserProfile = {
      id: 'partner',
      name: demo.name.split(' ')[0],
      phone: demo.phone,
      timeZone: demo.timeZone,
      city: demo.city,
      isMain: false,
    };
    const connection: Connection = {
      id: uid('conn'),
      fromUserId: 'me',
      toUserId: 'partner',
      status: 'pending',
      sentAt: new Date().toISOString(),
    };
    set({
      profiles: [...get().profiles.filter((p) => p.id !== 'partner'), partnerProfile],
      connections: [connection],
    });
    commit(get());
  },

  acceptConnectionRequest: () => {
    const conns = get().connections.map((c) =>
      c.status === 'pending' ? { ...c, status: 'accepted' as const, acceptedAt: new Date().toISOString() } : c,
    );
    const presences: Presence[] = [
      ...get().presences.filter((p) => p.userId !== 'partner'),
      { userId: 'partner', online: false, lastActiveAt: new Date().toISOString() },
    ];
    set({ connections: conns, presences });
    commit(get());
  },

  finishOnboarding: () => {
    set({ onboarded: true });
    commit(get());
  },

  addWallPost: (text, mood, photoUri) => {
    const me = get().profiles.find((p) => p.id === 'me');
    const zone = me?.timeZone ?? 'America/New_York';
    const post: WallPost = {
      id: uid('post'),
      authorId: get().activePersona,
      dayKey: todayKey(zone),
      text,
      mood,
      photoUri,
      createdAt: new Date().toISOString(),
    };
    set({ wallPosts: [post, ...get().wallPosts] });
    commit(get());
    if (get().activePersona === 'me') {
      get().pushBanner('wall', 'Posted to your Day Wall', 'Maya can see it now');
    }
  },

  deleteWallPost: (id) => {
    set({
      wallPosts: get().wallPosts.filter((p) => p.id !== id),
      wallReactions: get().wallReactions.filter((r) => r.postId !== id),
      wallReplies: get().wallReplies.filter((r) => r.postId !== id),
    });
    commit(get());
  },

  toggleReaction: (postId, emoji) => {
    const authorId = get().activePersona;
    const existing = get().wallReactions.find((r) => r.postId === postId && r.authorId === authorId && r.emoji === emoji);
    if (existing) {
      set({ wallReactions: get().wallReactions.filter((r) => r.id !== existing.id) });
    } else {
      const reaction: WallReaction = { id: uid('rxn'), postId, authorId, emoji };
      set({ wallReactions: [...get().wallReactions, reaction] });
    }
    commit(get());
  },

  addReply: (postId, text) => {
    const reply: WallReply = {
      id: uid('reply'),
      postId,
      authorId: get().activePersona,
      text,
      createdAt: new Date().toISOString(),
    };
    set({ wallReplies: [...get().wallReplies, reply] });
    commit(get());
  },

  updateMyLocation: (lat, lon, city) => {
    const now = new Date().toISOString();
    set({
      locations: get().locations.map((l) =>
        l.userId === 'me' ? { ...l, lat, lon, city: city ?? l.city, updatedAt: now } : l,
      ),
    });
    commit(get());
  },

  setLocationSharing: (enabled) => {
    set({
      locations: get().locations.map((l) =>
        l.userId === get().activePersona ? { ...l, sharingEnabled: enabled } : l,
      ),
    });
    commit(get());
  },

  setPrecision: (precision) => {
    set({
      locations: get().locations.map((l) =>
        l.userId === get().activePersona ? { ...l, precision } : l,
      ),
    });
    commit(get());
  },

  saveCountdown: (title, targetAt) => {
    const manual: Countdown = {
      id: uid('countdown'),
      title,
      targetAt: new Date(targetAt).toISOString(),
      source: 'manual',
    };
    // Replace manual countdowns; keep flight-driven ones.
    set({ countdowns: [...get().countdowns.filter((c) => c.source === 'flight'), manual] });
    commit(get());
  },

  addFlight: (flight) => {
    const f: Flight = { ...flight, id: uid('flight') };
    set({ flights: [f, ...get().flights] });
    // The next future arrival drives the countdown.
    const upcoming = get()
      .flights.filter((x) => new Date(x.arriveAt).getTime() > Date.now())
      .sort((a, b) => new Date(a.arriveAt).getTime() - new Date(b.arriveAt).getTime());
    const next = upcoming[0];
    if (next) {
      set({
        countdowns: [
          ...get().countdowns.filter((c) => c.source !== 'flight'),
          { id: uid('countdown'), title: `${next.airline} ${next.flightNumber} lands`, targetAt: next.arriveAt, source: 'flight', flightId: next.id },
        ],
      });
    }
    commit(get());
  },

  deleteFlight: (id) => {
    set({ flights: get().flights.filter((f) => f.id !== id) });
    const flightCountdown = get().countdowns.find((c) => c.flightId === id);
    if (flightCountdown) {
      set({ countdowns: get().countdowns.filter((c) => c.id !== flightCountdown.id) });
    }
    commit(get());
  },

  addScheduleBlock: (block) => {
    const b: ScheduleBlock = { ...block, id: uid('schedule') };
    set({ scheduleBlocks: [...get().scheduleBlocks, b] });
    commit(get());
  },

  deleteScheduleBlock: (id) => {
    set({ scheduleBlocks: get().scheduleBlocks.filter((b) => b.id !== id) });
    commit(get());
  },

  sendAffection: (kind) => {
    const sender = get().activePersona;
    const senderName = get().profiles.find((p) => p.id === sender)?.name ?? 'Someone';
    set({
      affections: [
        { id: uid('aff'), senderId: sender, kind, sentAt: new Date().toISOString() },
        ...get().affections,
      ],
    });
    commit(get());
    if (sender === 'me') {
      get().pushBanner('affection', `${senderName} sent ${kind === 'kiss' ? 'a kiss 💋' : kind === 'hug' ? 'a hug 🤗' : 'a thought 💭'}`, 'Maya felt the buzz');
      // Scripted partner response — makes the demo feel alive.
      const replyKind: AffectionKind = kind === 'kiss' ? 'kiss' : kind === 'hug' ? 'hug' : 'thinking';
      setTimeout(() => {
        const state = get();
        set({
          affections: [
            { id: uid('aff'), senderId: 'partner', kind: replyKind, sentAt: new Date().toISOString() },
            ...state.affections,
          ],
        });
        commit(get());
        get().pushBanner('affection', bannerForAffection(replyKind, 'Maya').title);
      }, 1600);
    }
  },

  sendQuickNote: (kind) => {
    const sender = get().activePersona;
    set({
      quickNotes: [
        { id: uid('note'), senderId: sender, kind, sentAt: new Date().toISOString() },
        ...get().quickNotes,
      ],
    });
    commit(get());
    get().pushBanner(
      'note',
      kind === 'morning' ? 'Good morning sent ☀️' : 'Good night sent 🌙',
      sender === 'me' ? 'Maya will see it when she wakes' : 'Delivered',
    );
  },

  answerQuestion: (questionId, text) => {
    const authorId = get().activePersona;
    set({
      questions: get().questions.map((q) => {
        if (q.id !== questionId) return q;
        const others = q.answers.filter((a) => a.userId !== authorId);
        return { ...q, answers: [...others, { userId: authorId, text, answeredAt: new Date().toISOString() }] };
      }),
    });
    commit(get());
  },

  addPhoto: (caption, uri) => {
    const photo: Photo = {
      id: uid('photo'),
      ownerId: get().activePersona,
      uri,
      caption,
      takenAt: new Date().toISOString(),
    };
    set({ photos: [photo, ...get().photos] });
    commit(get());
  },

  addVoiceNote: (uri, durationMs) => {
    const note: VoiceNote = {
      id: uid('voice'),
      authorId: get().activePersona,
      uri,
      durationMs,
      createdAt: new Date().toISOString(),
    };
    set({ voiceNotes: [note, ...get().voiceNotes] });
    commit(get());
  },

  addMood: (mood, note) => {
    const me = get().profiles.find((p) => p.id === 'me');
    const zone = me?.timeZone ?? 'America/New_York';
    const key = todayKey(zone);
    const authorId = get().activePersona;
    const existing = get().moods.find((m) => m.userId === authorId && m.dateKey === key);
    if (existing) {
      set({ moods: get().moods.map((m) => (m.id === existing.id ? { ...m, mood, note } : m)) });
    } else {
      set({ moods: [{ id: uid('mood'), userId: authorId, dateKey: key, mood, note }, ...get().moods] });
    }
    commit(get());
  },

  addMilestone: (title, date, kind) => {
    set({ milestones: [...get().milestones, { id: uid('milestone'), title, date, kind }] });
    commit(get());
  },

  deleteMilestone: (id) => {
    set({ milestones: get().milestones.filter((m) => m.id !== id) });
    commit(get());
  },

  addBucketItem: (title) => {
    set({ bucketItems: [...get().bucketItems, { id: uid('bucket'), title, checked: false }] });
    commit(get());
  },

  toggleBucketItem: (id) => {
    set({ bucketItems: get().bucketItems.map((b) => (b.id === id ? { ...b, checked: !b.checked } : b)) });
    commit(get());
  },

  deleteBucketItem: (id) => {
    set({ bucketItems: get().bucketItems.filter((b) => b.id !== id) });
    commit(get());
  },

  addDateNightIdea: (title, category, link) => {
    set({ dateNightIdeas: [...get().dateNightIdeas, { id: uid('datenight'), title, category, link, picked: false }] });
    commit(get());
  },

  toggleDateNightPicked: (id) => {
    set({ dateNightIdeas: get().dateNightIdeas.map((d) => (d.id === id ? { ...d, picked: !d.picked } : d)) });
    commit(get());
  },

  nudgeMissYou: () => {
    const target = get().activePersona === 'me' ? 'partner' : 'me';
    const existing = get().missYou.find((m) => m.userId === target);
    if (existing) {
      set({ missYou: get().missYou.map((m) => (m.userId === target ? { ...m, count: m.count + 1, updatedAt: new Date().toISOString() } : m)) });
    } else {
      set({ missYou: [...get().missYou, { userId: target, count: 1, updatedAt: new Date().toISOString() }] });
    }
    commit(get());
    if (get().activePersona === 'me') {
      get().pushBanner('missyou', 'Miss-you nudge sent 🫶', 'Maya feels it');
    }
  },
}));
