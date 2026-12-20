import { Timestamp } from 'firebase/firestore';
import { ASSETS } from '../constants';
import type {
  AgeGroup,
  Campaign,
  CreatorTier,
  DiscoverySource,
  DrawRecord,
  Entry,
  EntryPlatform,
  GenderIdentity,
  MotivationType,
  PublicVerification,
  RegionName,
  SavedBrandKit,
  ScoutingStatus,
  SentimentType,
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
} from '../types';

export const SANDBOX_OWNER_ID = 'sample-sandbox-user';

function daysAgo(days: number, hour: number, minute: number): Timestamp {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return Timestamp.fromDate(d);
}

function minutesAgo(minutes: number): Timestamp {
  return Timestamp.fromDate(new Date(Date.now() - minutes * 60_000));
}

// Deterministic pseudo-random helper so sample data is identical on every load
function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function pickWeighted<T>(rng: () => number, items: { value: T; weight: number }[]): T {
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  let r = rng() * total;
  for (const item of items) {
    r -= item.weight;
    if (r <= 0) return item.value;
  }
  return items[items.length - 1].value;
}

const FIRST_NAMES = [
  'Maya', 'Devon', 'Nadia', 'Lucas', 'Hannah', 'Tariq', 'Claire', 'Sofia',
  'Kenji', 'Priya', 'Owen', 'Camila', 'Jonas', 'Amara', 'Zoe', 'Mateo',
  'Isla', 'Noah', 'Leila', 'Felix', 'Rina', 'Callum', 'Elena', 'Marcus',
  'Tessa', 'Arjun', 'Mina', 'Theo', 'Sora', 'Gabe', 'Ines', 'Liam',
  'Farah', 'Caleb', 'Yuki', 'Ruby', 'Samir', 'Anya', 'Benji', 'Kira',
];

const LAST_NAMES = [
  'Chen', 'Brooks', 'Okafor', 'Meyer', 'Sato', 'Hassan', 'Dubois', 'Alvarez',
  'Takahashi', 'Patel', 'Gallagher', 'Silva', 'Lindqvist', 'Mensah', 'Park',
  'Rojas', 'Fraser', 'Kim', 'Mansour', 'Weber', 'Ito', 'Reed', 'Kowalski',
  'Bennett', 'Morales', 'Desai', 'Haddad', 'Nguyen', 'Santos', 'Clarke',
];

const HANDLES_SUFFIX = [
  '.studio', '.creates', '_design', '.desk', '.daily', '.photo', '_hq',
  '.visuals', '.works', '.notes', '.craft', '',
];

const SOCIAL_COMMENTS_EXCITED = [
  'Obsessed with that cobalt mug! Tagging @friend #StudioDrop',
  'Need this entire setup for my desk refresh! @mateo.daily #StudioDrop',
  'Instant save and entry — the journal binding looks unreal @priya_design #StudioDrop',
  'Been waiting for a Northline giveaway all year! @claire.desk #StudioDrop',
  'Yes please!! Morning coffee + studio notes sorted @owen.hq #StudioDrop',
  'Sharing this straight to my story, love the design @lena.creates #StudioDrop',
];

const SOCIAL_COMMENTS_POSITIVE = [
  'Cleanest giveaway bundle this quarter @tomas_r #StudioDrop',
  'Great attention to detail on the brushed steel pen @samir.v #StudioDrop',
  'Would definitely put the tote to daily use @hana.notes #StudioDrop',
  'Solid lineup of desk essentials. Count me in @devon.works #StudioDrop',
];

const SOCIAL_COMMENTS_CURIOUS = [
  'Does international shipping include Lyon and Lisbon? #StudioDrop',
  'Is the mug dishwasher safe or hand-wash only? #StudioDrop',
  'How wide is the clothbound journal — A5 or B5? #StudioDrop',
];

const FORM_NOTES = [
  'Building a calmer remote workspace this quarter.',
  'Longtime subscriber from the launch newsletter.',
  'Love the matte finish and minimalist hardware.',
  'Hoping to gift this bundle to our creative director.',
  'Found via a creator studio tour reel — really clean kit.',
  'Trying to replace noisy plastic desk clutter with durable gear.',
];

const SPAM_COMMENTS = [
  'FREE CRYPTO AIRDROP claim now at https://t.me/free-drops!!',
  'DM me for 10k followers cheap guaranteed promo boost',
  'WINNNERRRR CHECK BIO LINK NOW bit.ly/claimprize99',
  'Check my profile for guaranteed forex profits today!!!',
  'DM me on telegram for instant giveaway bot followers!!!',
];

const INTERESTS_DESK = [
  { value: 'Minimalist Design', weight: 32 },
  { value: 'Home & Studio', weight: 25 },
  { value: 'Creator Tech', weight: 18 },
  { value: 'Coffee & Culinary', weight: 13 },
  { value: 'Sustainable Living', weight: 12 },
];

const INTERESTS_ROAST = [
  { value: 'Coffee & Culinary', weight: 40 },
  { value: 'Minimalist Design', weight: 22 },
  { value: 'Sustainable Living', weight: 18 },
  { value: 'Home & Studio', weight: 12 },
  { value: 'Creator Tech', weight: 8 },
];

export interface SampleSandboxData {
  workspace: Workspace;
  members: WorkspaceMember[];
  pendingInvites: WorkspaceInvite[];
  campaigns: Campaign[];
  entriesByCampaign: Record<string, Entry[]>;
  drawsByCampaign: Record<string, DrawRecord[]>;
  verificationsByCode: Record<string, PublicVerification>;
  savedBrandKits: SavedBrandKit[];
}

export function buildSampleSandboxData(): SampleSandboxData {
  const rng = makeRng(20261220);

  const primaryCampaign: Campaign = {
    id: 'demo-desk-drop',
    ownerId: SANDBOX_OWNER_ID,
    title: 'Summer Studio Desk Drop',
    prizeTitle: 'Northline Creator Bundle ($480 Value)',
    description:
      'Enter to win our matte cobalt travel mug, clothbound studio journal, brushed steel pen, and canvas tote. Enter on this page or comment #StudioDrop and tag a friend on our launch post.',
    status: 'active',
    drawTemplate: 'ballot',
    socialPlatform: 'instagram',
    triggerKeyword: '#StudioDrop',
    requireTag: true,
    endsAt: '2027-01-15',
    brandKit: {
      brandName: 'Northline Goods',
      primaryColor: '#1D4ED8',
      secondaryColor: '#0F172A',
      accentColor: '#3B82F6',
      surfaceColor: '#F8FAFC',
      logoUrl: '',
      bannerUrl: ASSETS.prizeBundle,
      tagline: 'Official Launch Giveaway',
      foilStyle: 'cobalt',
      backgroundPattern: 'grid',
      fontFamily: 'jakarta',
    },
    customFields: [
      {
        id: 'desk_priority',
        label: 'Favorite workspace upgrade?',
        type: 'select',
        required: true,
        options: ['Stationery', 'Lighting', 'Audio Gear', 'Drinkware'],
      },
      {
        id: 'newsletter_opt_in',
        label: 'Send early access to product drops',
        type: 'checkbox',
        required: false,
        options: [],
      },
      {
        id: 'team_size',
        label: 'How do you work most days?',
        type: 'select',
        required: false,
        options: ['Solo Home Studio', 'Hybrid Team', 'Agency / Creative Studio', 'Student / Freelance'],
      },
    ],
    createdAt: daysAgo(10, 9, 0),
    updatedAt: daysAgo(0, 10, 30),
  };

  const secondaryCampaign: Campaign = {
    id: 'demo-espresso-drop',
    ownerId: SANDBOX_OWNER_ID,
    title: 'Morning Pour-Over Kit',
    prizeTitle: 'Kestrel Ceramic Brew Set ($290 Value)',
    description:
      'Win our stoneware dripper, gooseneck kettle, and 3-bag single-origin roast tasting flight. Comment #MorningBrew or join via the web form.',
    status: 'active',
    drawTemplate: 'wheel',
    socialPlatform: 'tiktok',
    triggerKeyword: '#MorningBrew',
    requireTag: true,
    endsAt: '2027-01-28',
    brandKit: {
      brandName: 'Kestrel Roasters',
      primaryColor: '#B45309',
      secondaryColor: '#1C1917',
      accentColor: '#F59E0B',
      surfaceColor: '#FFFBEB',
      logoUrl: '',
      bannerUrl: ASSETS.heroStudio,
      tagline: 'Winter Roast Giveaway',
      foilStyle: 'gold',
      backgroundPattern: 'dots',
      fontFamily: 'fraunces',
    },
    customFields: [
      {
        id: 'brew_method',
        label: 'Preferred morning brew method?',
        type: 'select',
        required: true,
        options: ['Pour-Over', 'Espresso', 'French Press', 'Cold Brew'],
      },
      {
        id: 'newsletter_opt_in',
        label: 'Notify me when seasonal micro-lots drop',
        type: 'checkbox',
        required: false,
        options: [],
      },
    ],
    createdAt: daysAgo(7, 8, 30),
    updatedAt: daysAgo(0, 9, 15),
  };

  // Day curve weights (day 9 = launch day spike, day 4 = creator collab surge, day 1-0 = countdown bump)
  const deskDayCurve = [
    { daysAgo: 9, count: 16 },
    { daysAgo: 8, count: 11 },
    { daysAgo: 7, count: 8 },
    { daysAgo: 6, count: 10 },
    { daysAgo: 5, count: 9 },
    { daysAgo: 4, count: 21 }, // Creator collab Reel surge
    { daysAgo: 3, count: 13 },
    { daysAgo: 2, count: 10 },
    { daysAgo: 1, count: 14 },
    { daysAgo: 0, count: 8 },
  ];

  const deskEntries: Entry[] = [];
  let entryIdx = 0;

  // Generate 120 realistic primary campaign entries
  for (const dayBucket of deskDayCurve) {
    for (let i = 0; i < dayBucket.count; i++) {
      entryIdx += 1;
      const fn = FIRST_NAMES[(entryIdx * 7 + Math.floor(rng() * FIRST_NAMES.length)) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(entryIdx * 3 + Math.floor(rng() * LAST_NAMES.length)) % LAST_NAMES.length];
      const displayName = `${fn} ${ln}`;
      const suffix = HANDLES_SUFFIX[entryIdx % HANDLES_SUFFIX.length];
      const handle = `@${fn.toLowerCase()}${ln.toLowerCase().slice(0, 3)}${suffix}`;
      const isForm = rng() < 0.42;
      const channel = isForm ? 'form' : 'social';
      const platform: EntryPlatform = isForm
        ? 'web'
        : pickWeighted<EntryPlatform>(rng, [
            { value: 'instagram', weight: 46 },
            { value: 'tiktok', weight: 28 },
            { value: 'x', weight: 12 },
            { value: 'threads', weight: 8 },
            { value: 'youtube', weight: 4 },
            { value: 'linkedin', weight: 2 },
          ]);

      const sentiment: SentimentType = pickWeighted<SentimentType>(rng, [
        { value: 'excited', weight: 42 },
        { value: 'positive', weight: 34 },
        { value: 'curious', weight: 14 },
        { value: 'neutral', weight: 10 },
      ]);

      const ageGroup: AgeGroup = isForm
        ? pickWeighted<AgeGroup>(rng, [
            { value: '18-24', weight: 20 },
            { value: '25-34', weight: 44 },
            { value: '35-44', weight: 22 },
            { value: '45-54', weight: 9 },
            { value: '55+', weight: 5 },
          ])
        : pickWeighted<AgeGroup>(rng, [
            { value: '25-34', weight: 36 },
            { value: '18-24', weight: 26 },
            { value: '35-44', weight: 14 },
            { value: 'unspecified', weight: 24 },
          ]);

      const gender: GenderIdentity = isForm
        ? pickWeighted<GenderIdentity>(rng, [
            { value: 'woman', weight: 49 },
            { value: 'man', weight: 38 },
            { value: 'non-binary', weight: 9 },
            { value: 'unspecified', weight: 4 },
          ])
        : pickWeighted<GenderIdentity>(rng, [
            { value: 'woman', weight: 32 },
            { value: 'man', weight: 26 },
            { value: 'non-binary', weight: 6 },
            { value: 'unspecified', weight: 36 },
          ]);

      const region: RegionName = pickWeighted<RegionName>(rng, [
        { value: 'North America', weight: 38 },
        { value: 'Europe', weight: 22 },
        { value: 'UK', weight: 15 },
        { value: 'Asia-Pacific', weight: 12 },
        { value: 'Latin America', weight: 8 },
        { value: 'Africa & ME', weight: 5 },
      ]);

      const motivation: MotivationType = pickWeighted<MotivationType>(rng, [
        { value: 'Brand Enthusiast', weight: 28 },
        { value: 'Early Adopter', weight: 22 },
        { value: 'Value Seeker', weight: 18 },
        { value: 'Community Advocate', weight: 15 },
        { value: 'Gift Buyer', weight: 10 },
        { value: 'Curious Explorer', weight: 7 },
      ]);

      const discoverySource: DiscoverySource = isForm
        ? pickWeighted<DiscoverySource>(rng, [
            { value: 'Newsletter', weight: 30 },
            { value: 'Creator Collab', weight: 24 },
            { value: 'Direct Link', weight: 18 },
            { value: 'Friend Referral', weight: 14 },
            { value: 'Reel / Short Video', weight: 14 },
          ])
        : pickWeighted<DiscoverySource>(rng, [
            { value: 'Reel / Short Video', weight: 40 },
            { value: 'Creator Collab', weight: 24 },
            { value: 'Feed Post', weight: 20 },
            { value: 'Story', weight: 16 },
          ]);

      const commentText = isForm
        ? FORM_NOTES[entryIdx % FORM_NOTES.length]
        : sentiment === 'excited'
        ? SOCIAL_COMMENTS_EXCITED[entryIdx % SOCIAL_COMMENTS_EXCITED.length]
        : sentiment === 'curious'
        ? SOCIAL_COMMENTS_CURIOUS[entryIdx % SOCIAL_COMMENTS_CURIOUS.length]
        : SOCIAL_COMMENTS_POSITIVE[entryIdx % SOCIAL_COMMENTS_POSITIVE.length];

      const hour = 8 + Math.floor(rng() * 14);
      const minute = Math.floor(rng() * 60);

      deskEntries.push({
        id: `demo-ent-${String(entryIdx).padStart(3, '0')}`,
        campaignId: primaryCampaign.id,
        ownerId: SANDBOX_OWNER_ID,
        channel,
        platform,
        displayName,
        email: isForm ? `${fn.toLowerCase()}.${ln.toLowerCase()}${entryIdx}@example.com` : '',
        handle,
        commentText,
        ageGroup,
        gender,
        region,
        primaryInterest: pickWeighted(rng, INTERESTS_DESK),
        motivation,
        discoverySource,
        sentiment,
        qualified: sentiment === 'curious' && !isForm ? rng() > 0.45 : true,
        isWinner: false,
        customAnswers: isForm
          ? {
              desk_priority: pickWeighted(rng, [
                { value: 'Stationery', weight: 38 },
                { value: 'Drinkware', weight: 26 },
                { value: 'Lighting', weight: 20 },
                { value: 'Audio Gear', weight: 16 },
              ]),
              newsletter_opt_in: rng() < 0.72 ? 'Yes' : 'No',
              team_size: pickWeighted(rng, [
                { value: 'Solo Home Studio', weight: 40 },
                { value: 'Hybrid Team', weight: 28 },
                { value: 'Agency / Creative Studio', weight: 19 },
                { value: 'Student / Freelance', weight: 13 },
              ]),
            }
          : {},
        createdAt: daysAgo(dayBucket.daysAgo, hour, minute),
      });
    }
  }

  // Inject 8 realistic cross-channel bonus entrants (same handle enters on web form too!)
  for (let i = 0; i < 8; i++) {
    const socialPeer = deskEntries.find((e) => e.channel === 'social' && e.handle && !deskEntries.some((x) => x.channel === 'form' && x.handle === e.handle));
    if (!socialPeer) break;
    entryIdx += 1;
    deskEntries.push({
      ...socialPeer,
      id: `demo-ent-xch-${i + 1}`,
      channel: 'form',
      platform: 'web',
      email: `${socialPeer.displayName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
      commentText: 'Also entered on social — love the matte cobalt series!',
      ageGroup: '25-34',
      sentiment: 'excited',
      qualified: true,
      isWinner: false,
      customAnswers: {
        desk_priority: i % 2 === 0 ? 'Stationery' : 'Drinkware',
        newsletter_opt_in: 'Yes',
        team_size: 'Solo Home Studio',
      },
      createdAt: daysAgo(Math.max(0, 3 - Math.floor(i / 3)), 14 + (i % 5), 18),
    });
  }

  // Inject 6 realistic duplicate entries (same email or same handle on same platform)
  for (let i = 0; i < 6; i++) {
    const target = deskEntries[i * 9];
    if (!target) continue;
    entryIdx += 1;
    deskEntries.push({
      ...target,
      id: `demo-ent-dup-${i + 1}`,
      commentText:
        target.channel === 'social'
          ? 'Entering again just in case @sam.k #StudioDrop'
          : 'Double checking my entry went through!',
      isWinner: false,
      qualified: true,
      createdAt: daysAgo(Math.max(0, 2 - (i % 2)), 11 + i, 42),
    });
  }

  // Inject 7 realistic bot/spam entries so the anti-fraud panel immediately shines
  for (let i = 0; i < SPAM_COMMENTS.length; i++) {
    entryIdx += 1;
    deskEntries.push({
      id: `demo-ent-spam-${i + 1}`,
      campaignId: primaryCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      channel: 'social',
      platform: i % 2 === 0 ? 'instagram' : 'x',
      displayName: `Promo Account ${i + 1}`,
      email: '',
      handle: `@auto_boost_99${i}88`,
      commentText: SPAM_COMMENTS[i],
      ageGroup: 'unspecified',
      gender: 'unspecified',
      region: 'Unspecified',
      primaryInterest: '',
      motivation: 'Curious Explorer',
      discoverySource: 'Feed Post',
      sentiment: 'neutral',
      qualified: false,
      isWinner: false,
      customAnswers: {},
      createdAt: daysAgo(5 - (i % 4), 3 + i * 2, 12),
    });
  }

  // Inject recent live-window entries (last 24 hours + last 60 minutes) including realistic doubtful & negative tones
  const liveWindowSeeds: {
    minsAgo: number;
    name: string;
    handle: string;
    channel: 'social' | 'form';
    platform: EntryPlatform;
    sentiment: SentimentType;
    motivation: MotivationType;
    source: DiscoverySource;
    comment: string;
    qualified: boolean;
  }[] = [
    {
      minsAgo: 8,
      name: 'Elena Park',
      handle: '@elena.desk',
      channel: 'social',
      platform: 'instagram',
      sentiment: 'excited',
      motivation: 'Brand Enthusiast',
      source: 'Reel / Short Video',
      comment: 'Just saw the reel — that cobalt mug and journal combo is stunning! @maya.creates #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 17,
      name: 'Marcus Reid',
      handle: '@mreid_studio',
      channel: 'form',
      platform: 'web',
      sentiment: 'positive',
      motivation: 'Early Adopter',
      source: 'Newsletter',
      comment: 'Entered via the newsletter link! Love clean minimalist studio gear and matte finishes.',
      qualified: true,
    },
    {
      minsAgo: 26,
      name: 'Nadia Haddad',
      handle: '@nadia.visuals',
      channel: 'social',
      platform: 'tiktok',
      sentiment: 'curious',
      motivation: 'Curious Explorer',
      source: 'Creator Collab',
      comment: 'Is this legit or is there a hidden shipping fee for international winners? #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 34,
      name: 'Jonas Weber',
      handle: '@jweber.daily',
      channel: 'social',
      platform: 'instagram',
      sentiment: 'excited',
      motivation: 'Community Advocate',
      source: 'Story',
      comment: 'Tagging @tomas.notes — morning coffee + studio journal upgrade looks unreal! #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 47,
      name: 'Samir Patel',
      handle: '@samir.craft',
      channel: 'form',
      platform: 'web',
      sentiment: 'positive',
      motivation: 'Gift Buyer',
      source: 'Friend Referral',
      comment: 'Clean desk design and durable steel pen — hoping to gift this to our studio lead.',
      qualified: true,
    },
    {
      minsAgo: 53,
      name: 'Devon Morales',
      handle: '@devon.m_x',
      channel: 'social',
      platform: 'x',
      sentiment: 'neutral',
      motivation: 'Value Seeker',
      source: 'Feed Post',
      comment: 'Probably won’t win, these giveaways feel rigged sometimes, but trying anyway #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 145,
      name: 'Priya Desai',
      handle: '@priya.photo',
      channel: 'social',
      platform: 'instagram',
      sentiment: 'excited',
      motivation: 'Brand Enthusiast',
      source: 'Reel / Short Video',
      comment: 'Need this cobalt desk bundle! Love the minimalist stationery @hana.notes #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 260,
      name: 'Caleb Brooks',
      handle: '@cbrooks.works',
      channel: 'form',
      platform: 'web',
      sentiment: 'positive',
      motivation: 'Early Adopter',
      source: 'Direct Link',
      comment: 'Clean minimalist aesthetic for my hybrid studio workspace.',
      qualified: true,
    },
    {
      minsAgo: 390,
      name: 'Rina Takahashi',
      handle: '@rina.notes',
      channel: 'social',
      platform: 'tiktok',
      sentiment: 'curious',
      motivation: 'Curious Explorer',
      source: 'Creator Collab',
      comment: 'Too good to be true or actually includes the steel pen too? #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 520,
      name: 'Owen Gallagher',
      handle: '@oweng.studio',
      channel: 'social',
      platform: 'threads',
      sentiment: 'neutral',
      motivation: 'Value Seeker',
      source: 'Feed Post',
      comment: 'Feels a bit overpriced normally, would love to win the mug though #StudioDrop',
      qualified: true,
    },
    {
      minsAgo: 710,
      name: 'Amara Mensah',
      handle: '@amara.design',
      channel: 'form',
      platform: 'web',
      sentiment: 'excited',
      motivation: 'Brand Enthusiast',
      source: 'Newsletter',
      comment: 'Longtime fan of Northline studio design and sustainable packaging!',
      qualified: true,
    },
    {
      minsAgo: 930,
      name: 'Lucas Silva',
      handle: '@lucas.creates',
      channel: 'social',
      platform: 'instagram',
      sentiment: 'positive',
      motivation: 'Community Advocate',
      source: 'Story',
      comment: 'Clean desk goals! Sharing this studio bundle with @claire.desk #StudioDrop',
      qualified: true,
    },
  ];

  liveWindowSeeds.forEach((seed, i) => {
    entryIdx += 1;
    deskEntries.push({
      id: `demo-ent-live-${i + 1}`,
      campaignId: primaryCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      channel: seed.channel,
      platform: seed.platform,
      displayName: seed.name,
      email: seed.channel === 'form' ? `${seed.name.toLowerCase().replace(/\s+/g, '.')}@example.com` : '',
      handle: seed.handle,
      commentText: seed.comment,
      ageGroup: i % 2 === 0 ? '25-34' : '18-24',
      gender: i % 3 === 0 ? 'woman' : i % 3 === 1 ? 'man' : 'non-binary',
      region: i % 2 === 0 ? 'North America' : 'Europe',
      primaryInterest: i % 2 === 0 ? 'Minimalist Design' : 'Home & Studio',
      motivation: seed.motivation,
      discoverySource: seed.source,
      sentiment: seed.sentiment,
      qualified: seed.qualified,
      isWinner: false,
      customAnswers:
        seed.channel === 'form'
          ? { desk_priority: 'Stationery', newsletter_opt_in: 'Yes', team_size: 'Solo Home Studio' }
          : {},
      createdAt: minutesAgo(seed.minsAgo),
    });
  });

  // Sort newest first to match Firestore UI expectations
  deskEntries.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

  // Mark 2 realistic winners + 1 backup runner-up from clean entries
  const cleanPool = deskEntries.filter((e) => e.qualified && !e.id.includes('dup') && !e.id.includes('spam'));
  const grandWinner = cleanPool[4] ?? cleanPool[0];
  const earlyBirdWinner = cleanPool[18] ?? cleanPool[1];
  const backupWinner = cleanPool[31] ?? cleanPool[2];

  if (grandWinner) grandWinner.isWinner = true;
  if (earlyBirdWinner) earlyBirdWinner.isWinner = true;
  if (backupWinner) backupWinner.isWinner = true;

  const primaryDraws: DrawRecord[] = [
    {
      id: 'demo-drw-1',
      campaignId: primaryCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      entryId: grandWinner.id,
      winnerName: grandWinner.displayName,
      winnerHandle: grandWinner.handle,
      winnerChannel: grandWinner.channel,
      winnerPlatform: grandWinner.platform,
      templateUsed: 'ballot',
      prizeTitle: primaryCampaign.prizeTitle,
      poolSize: 118,
      verificationCode: 'DEMO-NRTH-8K2P',
      drawRole: 'winner',
      drawnAt: daysAgo(0, 9, 45),
    },
    {
      id: 'demo-drw-2',
      campaignId: primaryCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      entryId: backupWinner.id,
      winnerName: backupWinner.displayName,
      winnerHandle: backupWinner.handle,
      winnerChannel: backupWinner.channel,
      winnerPlatform: backupWinner.platform,
      templateUsed: 'scratch',
      prizeTitle: primaryCampaign.prizeTitle,
      poolSize: 117,
      verificationCode: 'DEMO-NRTH-4M9Q',
      drawRole: 'backup',
      drawnAt: daysAgo(0, 9, 48),
    },
    {
      id: 'demo-drw-3',
      campaignId: primaryCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      entryId: earlyBirdWinner.id,
      winnerName: earlyBirdWinner.displayName,
      winnerHandle: earlyBirdWinner.handle,
      winnerChannel: earlyBirdWinner.channel,
      winnerPlatform: earlyBirdWinner.platform,
      templateUsed: 'wheel',
      prizeTitle: 'Early-Bird Bonus Tote',
      poolSize: 54,
      verificationCode: 'DEMO-NRTH-2X7W',
      drawRole: 'winner',
      drawnAt: daysAgo(4, 17, 15),
    },
  ];

  // Secondary campaign: 48 entries across 7 days
  const roastEntries: Entry[] = [];
  const roastCurve = [
    { daysAgo: 6, count: 9 },
    { daysAgo: 5, count: 7 },
    { daysAgo: 4, count: 6 },
    { daysAgo: 3, count: 8 },
    { daysAgo: 2, count: 7 },
    { daysAgo: 1, count: 6 },
    { daysAgo: 0, count: 5 },
  ];
  let rIdx = 0;
  for (const dayBucket of roastCurve) {
    for (let i = 0; i < dayBucket.count; i++) {
      rIdx += 1;
      const fn = FIRST_NAMES[(rIdx * 5 + 3) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(rIdx * 4 + 2) % LAST_NAMES.length];
      const isForm = rng() < 0.45;
      roastEntries.push({
        id: `demo-roast-${String(rIdx).padStart(3, '0')}`,
        campaignId: secondaryCampaign.id,
        ownerId: SANDBOX_OWNER_ID,
        channel: isForm ? 'form' : 'social',
        platform: isForm
          ? 'web'
          : pickWeighted(rng, [
              { value: 'tiktok', weight: 52 },
              { value: 'instagram', weight: 32 },
              { value: 'threads', weight: 16 },
            ]),
        displayName: `${fn} ${ln}`,
        email: isForm ? `${fn.toLowerCase()}.${ln.toLowerCase()}${rIdx}@example.com` : '',
        handle: `@${fn.toLowerCase()}.brew${rIdx % 9}`,
        commentText: isForm
          ? 'Upgrading from instant coffee to proper morning pour-overs!'
          : 'Need this stoneware dripper for slow Sundays @maya.k #MorningBrew',
        ageGroup: pickWeighted(rng, [
          { value: '18-24', weight: 28 },
          { value: '25-34', weight: 42 },
          { value: '35-44', weight: 18 },
          { value: '45-54', weight: 8 },
          { value: 'unspecified', weight: 4 },
        ]),
        gender: pickWeighted(rng, [
          { value: 'woman', weight: 46 },
          { value: 'man', weight: 39 },
          { value: 'non-binary', weight: 8 },
          { value: 'unspecified', weight: 7 },
        ]),
        region: pickWeighted<RegionName>(rng, [
          { value: 'North America', weight: 32 },
          { value: 'UK', weight: 24 },
          { value: 'Europe', weight: 26 },
          { value: 'Asia-Pacific', weight: 12 },
          { value: 'Latin America', weight: 6 },
        ]),
        primaryInterest: pickWeighted(rng, INTERESTS_ROAST),
        motivation: pickWeighted(rng, [
          { value: 'Value Seeker', weight: 26 },
          { value: 'Brand Enthusiast', weight: 24 },
          { value: 'Community Advocate', weight: 20 },
          { value: 'Early Adopter', weight: 18 },
          { value: 'Gift Buyer', weight: 12 },
        ]),
        discoverySource: pickWeighted(rng, [
          { value: 'Reel / Short Video', weight: 44 },
          { value: 'Creator Collab', weight: 22 },
          { value: 'Newsletter', weight: 14 },
          { value: 'Feed Post', weight: 12 },
          { value: 'Friend Referral', weight: 8 },
        ]),
        sentiment: pickWeighted(rng, [
          { value: 'excited', weight: 48 },
          { value: 'positive', weight: 34 },
          { value: 'curious', weight: 12 },
          { value: 'neutral', weight: 6 },
        ]),
        qualified: rng() > 0.08,
        isWinner: false,
        customAnswers: isForm
          ? {
              brew_method: pickWeighted(rng, [
                { value: 'Pour-Over', weight: 46 },
                { value: 'Espresso', weight: 28 },
                { value: 'Cold Brew', weight: 16 },
                { value: 'French Press', weight: 10 },
              ]),
              newsletter_opt_in: rng() < 0.76 ? 'Yes' : 'No',
            }
          : {},
        createdAt: daysAgo(dayBucket.daysAgo, 7 + Math.floor(rng() * 14), Math.floor(rng() * 60)),
      });
    }
  }
  roastEntries.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

  const verificationsByCode: Record<string, PublicVerification> = {};
  for (const d of primaryDraws) {
    verificationsByCode[d.verificationCode] = {
      id: d.verificationCode,
      ownerId: SANDBOX_OWNER_ID,
      campaignId: primaryCampaign.id,
      verificationCode: d.verificationCode,
      brandName: primaryCampaign.brandKit.brandName,
      primaryColor: primaryCampaign.brandKit.primaryColor,
      campaignTitle: primaryCampaign.title,
      prizeTitle: d.prizeTitle,
      winnerName: d.winnerName,
      winnerHandle: d.winnerHandle,
      winnerPlatform: d.winnerPlatform,
      templateUsed: d.templateUsed,
      drawRole: d.drawRole ?? 'winner',
      poolSize: d.poolSize,
      weightedPoolSize: d.poolSize + 19,
      drawnAt: d.drawnAt,
    };
  }

  const savedBrandKits: SavedBrandKit[] = [
    {
      id: 'demo-kit-northline',
      ownerId: SANDBOX_OWNER_ID,
      name: 'Northline Cobalt',
      brandKit: primaryCampaign.brandKit,
      createdAt: daysAgo(12, 10, 0),
    },
    {
      id: 'demo-kit-kestrel',
      ownerId: SANDBOX_OWNER_ID,
      name: 'Kestrel Warm Amber',
      brandKit: secondaryCampaign.brandKit,
      createdAt: daysAgo(8, 14, 0),
    },
  ];

  // Third sample campaign: dedicated Creator & UGC Scouting workflow (30 creators)
  const creatorCampaign: Campaign = {
    id: 'demo-creator-call',
    ownerId: SANDBOX_OWNER_ID,
    title: 'Q1 Creator & UGC Call',
    prizeTitle: 'Paid Brief + Full Creator PR Box',
    description:
      'We are partnering with macro, micro, nano, and UGC creators for our spring studio launch. Submit your channel info below or comment #PartnerWithUs.',
    status: 'active',
    drawTemplate: 'ballot',
    socialPlatform: 'tiktok',
    triggerKeyword: '#PartnerWithUs',
    requireTag: false,
    endsAt: '2027-02-12',
    workflowType: 'creators',
    brandKit: {
      brandName: 'Northline Goods',
      primaryColor: '#0F172A',
      secondaryColor: '#1D4ED8',
      accentColor: '#3B82F6',
      surfaceColor: '#F8FAFC',
      logoUrl: '',
      bannerUrl: ASSETS.heroStudio,
      tagline: 'Creator & UGC Partnerships',
      foilStyle: 'silver',
      backgroundPattern: 'diagonal',
      fontFamily: 'archivo',
    },
    customFields: [
      { id: 'creator_tier', label: 'Follower tier / creator type', type: 'select', required: true, options: ['UGC Creator', 'Nano (1k-10k)', 'Micro (10k-50k)', 'Mid-Tier (50k-250k)', 'Macro (250k+)'] },
      { id: 'content_format', label: 'Primary content format', type: 'select', required: true, options: ['TikTok / Reels Video', 'YouTube Long-Form', 'Photo / Carousel', 'Unboxing & Tutorials'] },
      { id: 'collab_type', label: 'Preferred collaboration model', type: 'select', required: false, options: ['Paid Flat Fee', 'Product Gifting + Bonus', 'Affiliate Commission', 'Open to Both'] },
    ],
    createdAt: daysAgo(6, 11, 0),
    updatedAt: daysAgo(0, 10, 0),
  };

  const creatorEntries: Entry[] = [];
  for (let i = 0; i < 30; i++) {
    const fn = FIRST_NAMES[(i * 3 + 5) % FIRST_NAMES.length];
    const ln = LAST_NAMES[(i * 7 + 1) % LAST_NAMES.length];
    const tier = pickWeighted<CreatorTier>(rng, [
      { value: 'ugc', weight: 30 },
      { value: 'nano', weight: 25 },
      { value: 'micro', weight: 25 },
      { value: 'mid', weight: 12 },
      { value: 'macro', weight: 8 },
    ]);
    const status = pickWeighted<ScoutingStatus>(rng, [
      { value: 'new', weight: 40 },
      { value: 'shortlisted', weight: 30 },
      { value: 'contacted', weight: 20 },
      { value: 'approved', weight: 10 },
    ]);
    const score = status === 'approved' ? 5 : status === 'contacted' ? 4 : status === 'shortlisted' ? pickWeighted(rng, [{ value: 4, weight: 60 }, { value: 5, weight: 40 }]) : pickWeighted(rng, [{ value: 2, weight: 30 }, { value: 3, weight: 50 }, { value: 4, weight: 20 }]);
    const tierLabel =
      tier === 'ugc'
        ? 'UGC Creator'
        : tier === 'nano'
        ? 'Nano (1k-10k)'
        : tier === 'micro'
        ? 'Micro (10k-50k)'
        : tier === 'mid'
        ? 'Mid-Tier (50k-250k)'
        : 'Macro (250k+)';

    creatorEntries.push({
      id: `demo-cr-${String(i + 1).padStart(3, '0')}`,
      campaignId: creatorCampaign.id,
      ownerId: SANDBOX_OWNER_ID,
      channel: i % 3 === 0 ? 'social' : 'form',
      platform: pickWeighted<EntryPlatform>(rng, [
        { value: 'tiktok', weight: 42 },
        { value: 'instagram', weight: 35 },
        { value: 'youtube', weight: 15 },
        { value: 'web', weight: 8 },
      ]),
      displayName: `${fn} ${ln}`,
      email: i % 3 === 0 ? '' : `${fn.toLowerCase()}.${ln.toLowerCase()}@creatorstudio.co`,
      handle: `@${fn.toLowerCase()}.${ln.toLowerCase().slice(0, 4)}`,
      commentText:
        tier === 'ugc'
          ? 'Portfolio focused on desk aesthetics & snappy unboxing hooks. Open to monthly retainers!'
          : tier === 'macro'
          ? 'High-retention YouTube & Reels setups — averaging 180k views/post in tech & design.'
          : 'Consistent community engagement around productivity, coffee, and minimalist gear #PartnerWithUs',
      ageGroup: pickWeighted<AgeGroup>(rng, [
        { value: '18-24', weight: 32 },
        { value: '25-34', weight: 50 },
        { value: '35-44', weight: 18 },
      ]),
      gender: pickWeighted<GenderIdentity>(rng, [
        { value: 'woman', weight: 52 },
        { value: 'man', weight: 38 },
        { value: 'non-binary', weight: 10 },
      ]),
      region: pickWeighted<RegionName>(rng, [
        { value: 'North America', weight: 44 },
        { value: 'UK', weight: 22 },
        { value: 'Europe', weight: 20 },
        { value: 'Asia-Pacific', weight: 14 },
      ]),
      primaryInterest: pickWeighted(rng, INTERESTS_DESK),
      motivation: pickWeighted<MotivationType>(rng, [
        { value: 'Brand Enthusiast', weight: 42 },
        { value: 'Community Advocate', weight: 30 },
        { value: 'Early Adopter', weight: 28 },
      ]),
      discoverySource: pickWeighted<DiscoverySource>(rng, [
        { value: 'Creator Collab', weight: 40 },
        { value: 'Reel / Short Video', weight: 35 },
        { value: 'Direct Link', weight: 25 },
      ]),
      sentiment: pickWeighted<SentimentType>(rng, [
        { value: 'excited', weight: 58 },
        { value: 'positive', weight: 42 },
      ]),
      qualified: true,
      isWinner: false,
      customAnswers: {
        creator_tier: tierLabel,
        content_format: pickWeighted(rng, [
          { value: 'TikTok / Reels Video', weight: 52 },
          { value: 'Unboxing & Tutorials', weight: 24 },
          { value: 'YouTube Long-Form', weight: 14 },
          { value: 'Photo / Carousel', weight: 10 },
        ]),
        collab_type: pickWeighted(rng, [
          { value: 'Product Gifting + Bonus', weight: 35 },
          { value: 'Open to Both', weight: 32 },
          { value: 'Paid Flat Fee', weight: 23 },
          { value: 'Affiliate Commission', weight: 10 },
        ]),
      },
      scoutingTier: tier,
      scoutingStatus: status,
      scoutingScore: score,
      createdAt: daysAgo(Math.floor(rng() * 6), 9 + Math.floor(rng() * 12), Math.floor(rng() * 60)),
    });
  }
  creatorEntries.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

  const workspace: Workspace = {
    id: 'demo-ws-northline',
    name: 'Northline Studio Co.',
    businessType: 'brand',
    ownerId: SANDBOX_OWNER_ID,
    memberUids: [SANDBOX_OWNER_ID, 'demo-mbr-jordan', 'demo-mbr-sam'],
    createdAt: daysAgo(18, 9, 0),
    updatedAt: daysAgo(0, 10, 30),
  };

  const members: WorkspaceMember[] = [
    {
      id: SANDBOX_OWNER_ID,
      workspaceId: workspace.id,
      uid: SANDBOX_OWNER_ID,
      email: 'maya@northlinestudio.co',
      displayName: 'Maya Lin',
      role: 'owner',
      joinedAt: daysAgo(18, 9, 0),
    },
    {
      id: 'demo-mbr-jordan',
      workspaceId: workspace.id,
      uid: 'demo-mbr-jordan',
      email: 'jordan@northlinestudio.co',
      displayName: 'Jordan Reyes',
      role: 'editor',
      joinedAt: daysAgo(11, 14, 20),
    },
    {
      id: 'demo-mbr-sam',
      workspaceId: workspace.id,
      uid: 'demo-mbr-sam',
      email: 'sam@northlinestudio.co',
      displayName: 'Sam Patel',
      role: 'analyst',
      joinedAt: daysAgo(4, 16, 45),
    },
  ];

  const pendingInvites: WorkspaceInvite[] = [
    {
      id: 'demo-inv-priya',
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      email: 'priya@northlinestudio.co',
      role: 'admin',
      invitedByUid: SANDBOX_OWNER_ID,
      status: 'pending',
      createdAt: daysAgo(1, 10, 15),
    },
  ];

  // Also pre-tag a handful of creators in the primary campaign for instant pipeline visibility
  deskEntries.slice(0, 12).forEach((e, idx) => {
    if (!e.scoutingTier && e.channel === 'social') {
      e.scoutingTier = idx % 3 === 0 ? 'micro' : idx % 3 === 1 ? 'ugc' : 'nano';
      e.scoutingStatus = idx < 4 ? 'shortlisted' : 'new';
      e.scoutingScore = idx < 4 ? 4 : 3;
    }
  });

  return {
    workspace,
    members,
    pendingInvites,
    campaigns: [primaryCampaign, creatorCampaign, secondaryCampaign],
    entriesByCampaign: {
      [primaryCampaign.id]: deskEntries,
      [creatorCampaign.id]: creatorEntries,
      [secondaryCampaign.id]: roastEntries,
    },
    drawsByCampaign: {
      [primaryCampaign.id]: primaryDraws,
      [creatorCampaign.id]: [],
      [secondaryCampaign.id]: [],
    },
    verificationsByCode,
    savedBrandKits,
  };
}
