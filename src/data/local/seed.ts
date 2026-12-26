import {
  BucketItem,
  Connection,
  Countdown,
  DailyQuestion,
  DateNightIdea,
  DemoUser,
  Flight,
  LocationSnapshot,
  Milestone,
  MoodCheckIn,
  PersistedAppData,
  Photo,
  Presence,
  QuickNote,
  ScheduleBlock,
  UserProfile,
  WallPost,
  WallReaction,
  WallReply,
} from '../../domain/models';

// ---------------------------------------------------------------------------
// Deterministic demo data. Dates are computed relative to "now" so the app
// always opens with fresh-looking, relevant content.
// ---------------------------------------------------------------------------

const DAY = 86_400_000;

const pad = (n: number) => String(n).padStart(2, '0');
const dayKeyOf = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const iso = (daysFromNow: number, hour = 12, minute = 0) => {
  const d = new Date(Date.now() + daysFromNow * DAY);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};

let seq = 0;
export const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${(seq++).toString(36)}`;

const QUESTION_BANK = [
  'What is one tiny thing that reminded you of us today?',
  'What song would describe this week for you?',
  'If we could teleport anywhere for dinner tonight, where would it be?',
  'What is something you are looking forward to telling me?',
  'What is your favorite memory of us so far?',
  'What should we definitely do together on our next visit?',
];

const TODAY_KEY = dayKeyOf(Date.now());

export function buildSeedData(): PersistedAppData {
  const me: UserProfile = {
    id: 'me',
    name: 'You',
    phone: '(555) 010-1234',
    timeZone: 'America/New_York',
    city: 'New York',
    isMain: true,
  };
  const partner: UserProfile = {
    id: 'partner',
    name: 'Maya',
    phone: '(555) 010-5678',
    timeZone: 'America/Los_Angeles',
    city: 'Los Angeles',
    isMain: false,
  };

  const demoUsers: DemoUser[] = [
    { id: 'd_maya', name: 'Maya Chen', phone: '(555) 010-5678', timeZone: 'America/Los_Angeles', city: 'Los Angeles' },
    { id: 'd_aria', name: 'Aria Patel', phone: '(555) 010-2001', timeZone: 'Europe/London', city: 'London' },
    { id: 'd_june', name: 'June Kim', phone: '(555) 010-2002', timeZone: 'America/Chicago', city: 'Chicago' },
    { id: 'd_sofia', name: 'Sofia Alvarez', phone: '(555) 010-2003', timeZone: 'Europe/Madrid', city: 'Madrid' },
    { id: 'd_emma', name: 'Emma Wilson', phone: '(555) 010-2004', timeZone: 'Australia/Sydney', city: 'Sydney' },
  ];

  const connection: Connection = {
    id: 'conn_1',
    fromUserId: 'me',
    toUserId: 'partner',
    status: 'accepted',
    sentAt: iso(-30, 10),
    acceptedAt: iso(-29, 21),
  };

  const presences: Presence[] = [
    { userId: 'me', online: true, lastActiveAt: new Date().toISOString() },
    { userId: 'partner', online: false, lastActiveAt: iso(-0.02, 23) },
  ];

  const posts: WallPost[] = [
    { id: 'post_1', authorId: 'partner', dayKey: dayKeyOf(Date.now() - 2 * DAY), text: 'Missing brunch with you today ☕', mood: '😔', createdAt: iso(-2, 9) },
    { id: 'post_2', authorId: 'me', dayKey: dayKeyOf(Date.now() - 2 * DAY), text: 'Walked past that little ramen place today. Same corner booth is waiting for us.', mood: '🙂', createdAt: iso(-2, 18) },
    { id: 'post_3', authorId: 'me', dayKey: dayKeyOf(Date.now() - 1 * DAY), text: 'Crushed my presentation today. Celebrating with ice cream 🍦', mood: '🥳', createdAt: iso(-1, 15) },
    { id: 'post_4', authorId: 'partner', dayKey: dayKeyOf(Date.now() - 1 * DAY), text: 'So proud of you!! Virtual toast from the west coast 🥂', mood: '😄', createdAt: iso(-1, 16) },
    { id: 'post_5', authorId: 'partner', dayKey: TODAY_KEY, text: 'Today is a cozy hoodie and warm tea kind of day.', mood: '😴', createdAt: iso(0, 8) },
    { id: 'post_6', authorId: 'me', dayKey: TODAY_KEY, text: 'Wish I could be there for the tea. Saving a mug for you here.', mood: '🙂', photoUri: undefined, createdAt: iso(0, 9) },
  ];

  const wallReactions: WallReaction[] = [
    { id: 'rxn_1', postId: 'post_2', authorId: 'partner', emoji: '🥰' },
    { id: 'rxn_2', postId: 'post_4', authorId: 'me', emoji: '🫶' },
    { id: 'rxn_3', postId: 'post_6', authorId: 'partner', emoji: '☕' },
  ];

  const wallReplies: WallReply[] = [
    { id: 'reply_1', postId: 'post_1', authorId: 'me', text: 'We will fix that soon — promise.', createdAt: iso(-2, 10) },
    { id: 'reply_2', postId: 'post_3', authorId: 'partner', text: 'ICE CREAM. What flavor?', createdAt: iso(-1, 15, 30) },
    { id: 'reply_3', postId: 'post_5', authorId: 'me', text: 'Send me a picture of the mug ☁️', createdAt: iso(0, 8, 20) },
  ];

  const locations: LocationSnapshot[] = [
    { userId: 'me', lat: 40.7128, lon: -74.006, city: 'New York', precision: 'city', sharingEnabled: true, updatedAt: new Date().toISOString() },
    { userId: 'partner', lat: 34.0522, lon: -118.2437, city: 'Los Angeles', precision: 'city', sharingEnabled: true, updatedAt: new Date().toISOString() },
  ];

  const flight: Flight = {
    id: 'flight_1',
    airline: 'JetBlue',
    flightNumber: 'B6 123',
    origin: 'JFK · New York',
    destination: 'LAX · Los Angeles',
    departAt: iso(14, 8, 0),
    arriveAt: iso(14, 11, 40),
  };

  const countdowns: Countdown[] = [
    { id: 'cd_1', title: 'Maya flies in ✈️', targetAt: iso(14, 11, 40), source: 'flight', flightId: 'flight_1' },
  ];

  const scheduleBlocks: ScheduleBlock[] = [
    // Me (New York)
    { id: 's_me_work', userId: 'me', dayOfWeek: 1, startMinute: 9 * 60, endMinute: 17 * 60, category: 'work', label: 'Work' },
    { id: 's_me_work2', userId: 'me', dayOfWeek: 2, startMinute: 9 * 60, endMinute: 17 * 60, category: 'work', label: 'Work' },
    { id: 's_me_work3', userId: 'me', dayOfWeek: 3, startMinute: 9 * 60, endMinute: 17 * 60, category: 'work', label: 'Work' },
    { id: 's_me_work4', userId: 'me', dayOfWeek: 4, startMinute: 9 * 60, endMinute: 17 * 60, category: 'work', label: 'Work' },
    { id: 's_me_work5', userId: 'me', dayOfWeek: 5, startMinute: 9 * 60, endMinute: 17 * 60, category: 'work', label: 'Work' },
    { id: 's_me_sleep', userId: 'me', dayOfWeek: 1, startMinute: 23 * 60, endMinute: 24 * 60, category: 'sleep', label: 'Sleep' },
    { id: 's_me_sleep_am', userId: 'me', dayOfWeek: 1, startMinute: 0, endMinute: 7 * 60, category: 'sleep', label: 'Sleep' },
    // Partner (Los Angeles)
    { id: 's_p_work', userId: 'partner', dayOfWeek: 1, startMinute: 10 * 60, endMinute: 18 * 60, category: 'work', label: 'Work' },
    { id: 's_p_work2', userId: 'partner', dayOfWeek: 2, startMinute: 10 * 60, endMinute: 18 * 60, category: 'work', label: 'Work' },
    { id: 's_p_work3', userId: 'partner', dayOfWeek: 3, startMinute: 10 * 60, endMinute: 18 * 60, category: 'work', label: 'Work' },
    { id: 's_p_work4', userId: 'partner', dayOfWeek: 4, startMinute: 10 * 60, endMinute: 18 * 60, category: 'work', label: 'Work' },
    { id: 's_p_work5', userId: 'partner', dayOfWeek: 5, startMinute: 10 * 60, endMinute: 18 * 60, category: 'work', label: 'Work' },
    { id: 's_p_class', userId: 'partner', dayOfWeek: 2, startMinute: 18 * 60, endMinute: 20 * 60, category: 'class', label: 'Evening class' },
    { id: 's_p_class2', userId: 'partner', dayOfWeek: 4, startMinute: 18 * 60, endMinute: 20 * 60, category: 'class', label: 'Evening class' },
    { id: 's_p_sleep', userId: 'partner', dayOfWeek: 1, startMinute: 23 * 60, endMinute: 24 * 60, category: 'sleep', label: 'Sleep' },
  ];

  const affections = [
    { id: 'aff_1', senderId: 'partner', kind: 'kiss' as const, sentAt: iso(-1, 22) },
    { id: 'aff_2', senderId: 'me', kind: 'hug' as const, sentAt: iso(-0.04, 21) },
  ];

  const quickNotes: QuickNote[] = [{ id: 'qn_1', senderId: 'partner', kind: 'morning', sentAt: iso(0, 8, 5) }];

  const questions: DailyQuestion[] = [
    {
      id: 'q_today',
      dateKey: TODAY_KEY,
      text: QUESTION_BANK[Math.floor(Date.now() / DAY) % QUESTION_BANK.length],
      answers: [],
    },
    {
      id: 'q_yesterday',
      dateKey: dayKeyOf(Date.now() - DAY),
      text: 'What is one tiny thing that reminded you of us today?',
      answers: [
        { userId: 'me', text: 'A song on the radio at the coffee shop.', answeredAt: iso(-1, 9) },
        { userId: 'partner', text: 'The sunset looked exactly like our first trip.', answeredAt: iso(-1, 20) },
      ],
    },
  ];

  const photos: Photo[] = [
    { id: 'ph_1', ownerId: 'partner', caption: 'Golden hour from my window', takenAt: iso(-6, 19) },
    { id: 'ph_2', ownerId: 'me', caption: 'Our corner booth, empty without you', takenAt: iso(-4, 13) },
    { id: 'ph_3', ownerId: 'partner', caption: 'Sunday farmers market haul 🍓', takenAt: iso(-3, 11) },
    { id: 'ph_4', ownerId: 'me', caption: 'The mug I am saving for you', takenAt: iso(-2, 8) },
  ];

  const moods: MoodCheckIn[] = [
    { id: 'mood_1', userId: 'me', dateKey: dayKeyOf(Date.now() - 4 * DAY), mood: '😄' },
    { id: 'mood_2', userId: 'partner', dateKey: dayKeyOf(Date.now() - 4 * DAY), mood: '🙂' },
    { id: 'mood_3', userId: 'me', dateKey: dayKeyOf(Date.now() - 3 * DAY), mood: '😐' },
    { id: 'mood_4', userId: 'partner', dateKey: dayKeyOf(Date.now() - 3 * DAY), mood: '😔' },
    { id: 'mood_5', userId: 'me', dateKey: dayKeyOf(Date.now() - 2 * DAY), mood: '🙂' },
    { id: 'mood_6', userId: 'partner', dateKey: dayKeyOf(Date.now() - 2 * DAY), mood: '😴' },
    { id: 'mood_7', userId: 'me', dateKey: dayKeyOf(Date.now() - DAY), mood: '🥳' },
    { id: 'mood_8', userId: 'partner', dateKey: dayKeyOf(Date.now() - DAY), mood: '😄' },
  ];

  const milestones: Milestone[] = [
    { id: 'ms_1', title: 'First date anniversary', date: iso(-365, 12).slice(0, 10), kind: 'anniversary' },
    { id: 'ms_2', title: 'Next visit', date: iso(14).slice(0, 10), kind: 'nextVisit' },
  ];

  const bucketItems: BucketItem[] = [
    { id: 'bucket_1', title: 'Watch a sunrise together on video call', checked: true },
    { id: 'bucket_2', title: 'Cook the same recipe on the same night', checked: false },
    { id: 'bucket_3', title: 'Road trip up the Pacific Coast', checked: false },
    { id: 'bucket_4', title: 'Adopt a shared playlist for flights', checked: true },
  ];

  const dateNightIdeas: DateNightIdea[] = [
    { id: 'dn_1', title: 'Watch a movie in sync', category: 'movie', picked: false },
    { id: 'dn_2', title: 'Cook dinner over video call', category: 'video-call', picked: true },
    { id: 'dn_3', title: 'Online escape room', category: 'video-call', picked: false },
    { id: 'dn_4', title: 'Shared sunset walk (phones out)', category: 'video-call', picked: false },
    { id: 'dn_5', title: 'Make a playlist for the flight', category: 'playlist', picked: false },
    { id: 'dn_6', title: 'Two-player mobile games night', category: 'movie', picked: false },
  ];

  return {
    onboarded: true,
    activePersona: 'me',
    profiles: [me, partner],
    demoUsers,
    connections: [connection],
    presences,
    wallPosts: posts,
    wallReactions,
    wallReplies,
    locations,
    countdowns,
    flights: [flight],
    scheduleBlocks,
    affections,
    quickNotes,
    questions,
    photos,
    voiceNotes: [],
    moods,
    milestones,
    bucketItems,
    dateNightIdeas,
    missYou: [{ userId: 'partner', count: 12, updatedAt: new Date().toISOString() }],
    banners: [],
  };
}
