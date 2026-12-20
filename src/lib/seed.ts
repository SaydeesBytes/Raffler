import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { ASSETS } from '../constants';
import { makeId, makeVerificationCode } from './firestoreService';
import type { Entry } from '../types';

/**
 * Seeds a single realistic starter campaign with 8 diverse entries and 1 completed draw
 * (10 Firestore documents total) ONLY when the user explicitly clicks "Load Sample Campaign".
 */
export async function seedSampleCampaign(ownerId: string): Promise<string> {
  const campaignId = makeId('cmp');
  const batch = writeBatch(db);
  const campaignRef = doc(db, 'campaigns', campaignId);

  batch.set(campaignRef, {
    ownerId,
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
    },
    customFields: [
      {
        id: 'desk_priority',
        label: 'Favorite workspace upgrade?',
        type: 'select',
        required: true,
        options: ['Lighting', 'Stationery', 'Audio Gear', 'Drinkware'],
      },
      {
        id: 'newsletter_opt_in',
        label: 'Send early access to product drops',
        type: 'checkbox',
        required: false,
        options: [],
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const sampleEntries: Omit<Entry, 'id' | 'campaignId' | 'createdAt' | 'ownerId'>[] = [
    {
      channel: 'social',
      platform: 'instagram',
      displayName: 'Maya Chen',
      email: '',
      handle: '@maya.creates',
      commentText: 'Obsessed with that cobalt mug! @priya.k #StudioDrop',
      ageGroup: '25-34',
      gender: 'woman',
      region: 'North America',
      primaryInterest: 'Minimalist Design',
      motivation: 'Brand Enthusiast',
      discoverySource: 'Reel / Short Video',
      sentiment: 'excited',
      qualified: true,
      isWinner: false,
      customAnswers: {},
    },
    {
      channel: 'form',
      platform: 'web',
      displayName: 'Devon Brooks',
      email: 'devon.brooks@example.com',
      handle: '@devonb.studio',
      commentText: 'Would love this bundle for our new architecture desk setup!',
      ageGroup: '25-34',
      gender: 'man',
      region: 'UK',
      primaryInterest: 'Home & Studio',
      motivation: 'Early Adopter',
      discoverySource: 'Creator Collab',
      sentiment: 'excited',
      qualified: true,
      isWinner: false,
      customAnswers: { desk_priority: 'Stationery', newsletter_opt_in: 'Yes' },
    },
    {
      channel: 'social',
      platform: 'tiktok',
      displayName: 'Nadia Okafor',
      email: '',
      handle: '@nadia.desk',
      commentText: 'Need this for my morning espresso workflow @samir.v #StudioDrop',
      ageGroup: '18-24',
      gender: 'woman',
      region: 'Europe',
      primaryInterest: 'Coffee & Culinary',
      motivation: 'Community Advocate',
      discoverySource: 'Reel / Short Video',
      sentiment: 'excited',
      qualified: true,
      isWinner: false,
      customAnswers: {},
    },
    {
      channel: 'form',
      platform: 'web',
      displayName: 'Lucas Meyer',
      email: 'lucas.meyer@example.com',
      handle: '@lucasm_photo',
      commentText: 'Been following Northline since launch. Great quality gear.',
      ageGroup: '35-44',
      gender: 'man',
      region: 'Europe',
      primaryInterest: 'Creator Tech',
      motivation: 'Brand Enthusiast',
      discoverySource: 'Newsletter',
      sentiment: 'positive',
      qualified: true,
      isWinner: true,
      customAnswers: { desk_priority: 'Audio Gear', newsletter_opt_in: 'Yes' },
    },
    {
      channel: 'social',
      platform: 'x',
      displayName: 'Hannah Sato',
      email: '',
      handle: '@hannahsato',
      commentText: 'Cleanest giveaway bundle I have seen this quarter @tomas_r #StudioDrop',
      ageGroup: '25-34',
      gender: 'woman',
      region: 'Asia-Pacific',
      primaryInterest: 'Minimalist Design',
      motivation: 'Value Seeker',
      discoverySource: 'Feed Post',
      sentiment: 'positive',
      qualified: true,
      isWinner: false,
      customAnswers: {},
    },
    {
      channel: 'form',
      platform: 'web',
      displayName: 'Tariq Hassan',
      email: 'tariq.hassan@example.com',
      handle: '@tariq.builds',
      commentText: 'Hoping to surprise my partner for their new studio office.',
      ageGroup: '35-44',
      gender: 'man',
      region: 'North America',
      primaryInterest: 'Sustainable Living',
      motivation: 'Gift Buyer',
      discoverySource: 'Friend Referral',
      sentiment: 'positive',
      qualified: true,
      isWinner: false,
      customAnswers: { desk_priority: 'Drinkware', newsletter_opt_in: 'No' },
    },
    {
      channel: 'social',
      platform: 'threads',
      displayName: 'Claire Dubois',
      email: '',
      handle: '@clairedubois',
      commentText: 'Does international shipping cover Lyon? #StudioDrop',
      ageGroup: '18-24',
      gender: 'non-binary',
      region: 'Europe',
      primaryInterest: 'Sustainable Living',
      motivation: 'Curious Explorer',
      discoverySource: 'Story',
      sentiment: 'curious',
      qualified: false,
      isWinner: false,
      customAnswers: {},
    },
    {
      channel: 'form',
      platform: 'web',
      displayName: 'Sofia Alvarez',
      email: 'sofia.alvarez@example.com',
      handle: '@sofia.draws',
      commentText: 'Entering for the clothbound notebook and steel pen!',
      ageGroup: '25-34',
      gender: 'woman',
      region: 'Latin America',
      primaryInterest: 'Minimalist Design',
      motivation: 'Value Seeker',
      discoverySource: 'Direct Link',
      sentiment: 'excited',
      qualified: true,
      isWinner: false,
      customAnswers: { desk_priority: 'Stationery', newsletter_opt_in: 'Yes' },
    },
  ];

  let winnerEntryId = '';
  for (const item of sampleEntries) {
    const entryId = makeId('ent');
    if (item.isWinner) winnerEntryId = entryId;
    const entryRef = doc(db, 'campaigns', campaignId, 'entries', entryId);
    batch.set(entryRef, {
      ownerId,
      campaignId,
      ...item,
      createdAt: serverTimestamp(),
    });
  }

  const drawId = makeId('drw');
  const drawRef = doc(db, 'campaigns', campaignId, 'draws', drawId);
  batch.set(drawRef, {
    ownerId,
    campaignId,
    entryId: winnerEntryId,
    winnerName: 'Lucas Meyer',
    winnerHandle: '@lucasm_photo',
    winnerChannel: 'form',
    winnerPlatform: 'web',
    templateUsed: 'wheel',
    prizeTitle: 'Early-Bird Bonus Tote',
    poolSize: 7,
    verificationCode: makeVerificationCode(),
    drawnAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return campaignId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `campaigns/${campaignId}`);
  }
}
