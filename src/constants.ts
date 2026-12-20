import type {
  AgeGroup,
  BackgroundPattern,
  BrandKit,
  BusinessType,
  CreatorTier,
  CustomFieldDef,
  DiscoverySource,
  DrawTemplate,
  EntryPlatform,
  FoilStyle,
  GenderIdentity,
  MotivationType,
  RegionName,
  ScoutingStatus,
  SocialPlatform,
  WorkflowType,
  WorkspaceRole,
} from './types';

export const ASSETS = {
  heroStudio: '/src/assets/images/hero_giveaway_studio_1797792385006.jpg',
  prizeBundle: '/src/assets/images/prize_drop_bundle_1797792384660.jpg',
  marketerAvatar: '/src/assets/images/avatar_marketer_lead_1797792383923.jpg',
  ballotPaper: '/src/assets/images/ballot_paper_texture_1797792385265.jpg',
} as const;

export const DRAW_TEMPLATES: {
  id: DrawTemplate;
  label: string;
  shortDesc: string;
  bestFor: string;
}[] = [
  {
    id: 'wheel',
    label: 'Spin Wheel',
    shortDesc: 'Branded radial wheel with deceleration ticks, center logo hub, and confetti reveal.',
    bestFor: 'Livestreams & Stories',
  },
  {
    id: 'ballot',
    label: 'Ballot Box Draw',
    shortDesc: 'Hand reaches into a slotted ballot box, pulls a folded cotton slip, and unfolds the winner.',
    bestFor: 'High-Trust Launches',
  },
  {
    id: 'scratch',
    label: 'Scratch Card',
    shortDesc: 'Metallic foil card with interactive scratching or an automated brush-sweep reveal video.',
    bestFor: 'Reels & TikTok Drops',
  },
];

export const SOCIAL_PLATFORMS: { id: SocialPlatform; label: string }[] = [
  { id: 'multi', label: 'All Platforms' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'threads', label: 'Threads' },
];

export const ENTRY_PLATFORMS: { id: EntryPlatform; label: string }[] = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'tiktok', label: 'TikTok' },
  { id: 'x', label: 'X (Twitter)' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'threads', label: 'Threads' },
  { id: 'web', label: 'Web Form' },
];

export const AGE_GROUPS: AgeGroup[] = ['18-24', '25-34', '35-44', '45-54', '55+', 'unspecified'];

export const GENDER_OPTIONS: { id: GenderIdentity; label: string }[] = [
  { id: 'woman', label: 'Woman' },
  { id: 'man', label: 'Man' },
  { id: 'non-binary', label: 'Non-binary' },
  { id: 'unspecified', label: 'Prefer not to say' },
];

export const REGIONS: RegionName[] = [
  'North America',
  'Europe',
  'UK',
  'Asia-Pacific',
  'Latin America',
  'Africa & ME',
  'Unspecified',
];

export const MOTIVATIONS: MotivationType[] = [
  'Early Adopter',
  'Value Seeker',
  'Community Advocate',
  'Gift Buyer',
  'Brand Enthusiast',
  'Curious Explorer',
];

export const DISCOVERY_SOURCES: DiscoverySource[] = [
  'Feed Post',
  'Reel / Short Video',
  'Creator Collab',
  'Story',
  'Newsletter',
  'Friend Referral',
  'Direct Link',
];

export const INTEREST_PRESETS = [
  'Minimalist Design',
  'Beauty & Wellness',
  'Creator Tech',
  'Sustainable Living',
  'Fitness & Outdoor',
  'Home & Studio',
  'Coffee & Culinary',
  'Streetwear & Apparel',
];

export const FOIL_STYLES: { id: FoilStyle; label: string; swatch: string }[] = [
  { id: 'cobalt', label: 'Brushed Cobalt', swatch: 'linear-gradient(135deg, #1d4ed8, #60a5fa, #1e3a8a)' },
  { id: 'silver', label: 'Chrome Silver', swatch: 'linear-gradient(135deg, #94a3b8, #f1f5f9, #64748b)' },
  { id: 'gold', label: 'Champagne Gold', swatch: 'linear-gradient(135deg, #b45309, #fcd34d, #92400e)' },
  { id: 'matte', label: 'Matte Graphite', swatch: 'linear-gradient(135deg, #1e293b, #475569, #0f172a)' },
];

export const BACKGROUND_PATTERNS: { id: BackgroundPattern; label: string }[] = [
  { id: 'grid', label: 'Fine Grid' },
  { id: 'dots', label: 'Dot Matrix' },
  { id: 'diagonal', label: 'Editorial Lines' },
  { id: 'solid', label: 'Clean Solid' },
];

export const BRAND_FONTS: {
  id: 'jakarta' | 'fraunces' | 'archivo' | 'mono';
  label: string;
  cssFamily: string;
  sample: string;
}[] = [
  {
    id: 'jakarta',
    label: 'Plus Jakarta Sans',
    cssFamily: '"Plus Jakarta Sans", sans-serif',
    sample: 'Modern geometric',
  },
  {
    id: 'fraunces',
    label: 'Fraunces Serif',
    cssFamily: '"Fraunces", Georgia, serif',
    sample: 'Editorial luxury',
  },
  {
    id: 'archivo',
    label: 'Archivo Bold',
    cssFamily: '"Archivo", sans-serif',
    sample: 'High-impact social',
  },
  {
    id: 'mono',
    label: 'IBM Plex Mono',
    cssFamily: '"IBM Plex Mono", monospace',
    sample: 'Technical studio',
  },
];

export function resolveBrandFontCss(fontFamily?: string): string {
  const match = BRAND_FONTS.find((f) => f.id === fontFamily);
  return match?.cssFamily || '"Plus Jakarta Sans", sans-serif';
}

export const ASPECT_RATIOS: {
  id: '16:9' | '1:1' | '9:16';
  label: string;
  width: number;
  height: number;
  channel: string;
}[] = [
  { id: '16:9', label: '16:9 Wide', width: 1280, height: 720, channel: 'YouTube & Stream' },
  { id: '1:1', label: '1:1 Square', width: 1080, height: 1080, channel: 'Instagram Feed' },
  { id: '9:16', label: '9:16 Vertical', width: 720, height: 1280, channel: 'Reels & TikTok' },
];

export const DEFAULT_FAIRNESS_CONFIG = {
  dedupeByIdentity: true,
  blockSpam: true,
  bonusCrossChannel: 1,
  bonusTagMention: 1,
  bonusWebForm: 0,
};

export const BRAND_PRESETS: { name: string; kit: Omit<BrandKit, 'brandName' | 'logoUrl' | 'bannerUrl' | 'tagline'> }[] = [
  {
    name: 'Studio Cobalt',
    kit: {
      primaryColor: '#1D4ED8',
      secondaryColor: '#0F172A',
      accentColor: '#3B82F6',
      surfaceColor: '#F8FAFC',
      foilStyle: 'cobalt',
      backgroundPattern: 'grid',
      fontFamily: 'jakarta',
    },
  },
  {
    name: 'Noir Editorial',
    kit: {
      primaryColor: '#111827',
      secondaryColor: '#334155',
      accentColor: '#0F766E',
      surfaceColor: '#F1F5F9',
      foilStyle: 'silver',
      backgroundPattern: 'diagonal',
      fontFamily: 'fraunces',
    },
  },
  {
    name: 'Botanical Slate',
    kit: {
      primaryColor: '#065F46',
      secondaryColor: '#064E3B',
      accentColor: '#10B981',
      surfaceColor: '#F0FDF4',
      foilStyle: 'gold',
      backgroundPattern: 'dots',
      fontFamily: 'fraunces',
    },
  },
  {
    name: 'Signal Vermilion',
    kit: {
      primaryColor: '#B91C1C',
      secondaryColor: '#18181B',
      accentColor: '#EA580C',
      surfaceColor: '#FAFAFA',
      foilStyle: 'matte',
      backgroundPattern: 'solid',
      fontFamily: 'archivo',
    },
  },
];

export const DEFAULT_BRAND_KIT: BrandKit = {
  brandName: 'Northline Goods',
  primaryColor: '#1D4ED8',
  secondaryColor: '#0F172A',
  accentColor: '#2563EB',
  surfaceColor: '#F8FAFC',
  logoUrl: '',
  bannerUrl: ASSETS.heroStudio,
  tagline: 'Official Community Giveaway',
  foilStyle: 'cobalt',
  backgroundPattern: 'grid',
  fontFamily: 'jakarta',
};

export const LOCAL_LOGO_KEY_PREFIX = 'raffler_brand_logo_';

export function getEffectiveLogoUrl(campaignId: string, remoteLogoUrl: string): string {
  try {
    const localLogo = localStorage.getItem(`${LOCAL_LOGO_KEY_PREFIX}${campaignId}`);
    if (localLogo) return localLogo;
  } catch {
    // Ignore storage access errors
  }
  return remoteLogoUrl || '';
}

export function setLocalLogoDataUrl(campaignId: string, dataUrl: string | null): void {
  try {
    if (dataUrl) {
      localStorage.setItem(`${LOCAL_LOGO_KEY_PREFIX}${campaignId}`, dataUrl);
    } else {
      localStorage.removeItem(`${LOCAL_LOGO_KEY_PREFIX}${campaignId}`);
    }
  } catch {
    // Ignore quota/storage errors
  }
}

export function getPlatformLabel(platform: EntryPlatform | SocialPlatform): string {
  const map: Record<string, string> = {
    web: 'Web Form',
    instagram: 'Instagram',
    tiktok: 'TikTok',
    x: 'X',
    youtube: 'YouTube',
    linkedin: 'LinkedIn',
    threads: 'Threads',
    multi: 'All Platforms',
  };
  return map[platform] || platform;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const BUSINESS_TYPES: { id: BusinessType; label: string; desc: string }[] = [
  { id: 'brand', label: 'Consumer Brand', desc: 'DTC, retail, or product marketing team' },
  { id: 'agency', label: 'Marketing Agency', desc: 'Managing giveaways & creators across clients' },
  { id: 'ecommerce', label: 'E-Commerce Store', desc: 'Growth drops, list building, & UGC' },
  { id: 'creator', label: 'Creator Studio', desc: 'Media company or creator collective' },
  { id: 'startup', label: 'SaaS / Startup', desc: 'Research, waitlists, & lead sourcing' },
];

export const WORKSPACE_ROLES: { id: WorkspaceRole; label: string; desc: string }[] = [
  { id: 'owner', label: 'Owner', desc: 'Full workspace control & billing' },
  { id: 'admin', label: 'Admin', desc: 'Invite members, edit campaigns, run draws' },
  { id: 'editor', label: 'Editor', desc: 'Manage entries, scouting, brand kits & draws' },
  { id: 'analyst', label: 'Analyst', desc: 'View analytics & export audience cohorts' },
];

export const CREATOR_TIERS: { id: CreatorTier; label: string; range: string }[] = [
  { id: 'none', label: 'Unclassified', range: 'Standard participant' },
  { id: 'ugc', label: 'UGC Creator', range: 'Content-first specialist' },
  { id: 'nano', label: 'Nano', range: '1k–10k followers' },
  { id: 'micro', label: 'Micro', range: '10k–50k followers' },
  { id: 'mid', label: 'Mid-Tier', range: '50k–250k followers' },
  { id: 'macro', label: 'Macro', range: '250k+ followers' },
];

export const SCOUTING_STATUSES: { id: ScoutingStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'shortlisted', label: 'Shortlisted' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'approved', label: 'Approved' },
];

export interface WorkflowPlaybook {
  id: WorkflowType;
  label: string;
  tagline: string;
  description: string;
  defaultTitle: string;
  defaultPrize: string;
  defaultKeyword: string;
  defaultTemplate: DrawTemplate;
  defaultPlatform: SocialPlatform;
  defaultDescription: string;
  customFields: CustomFieldDef[];
}

export const WORKFLOW_PLAYBOOKS: WorkflowPlaybook[] = [
  {
    id: 'giveaway',
    label: 'Giveaway & Growth Drop',
    tagline: 'Reach + list building',
    description: 'High-velocity launch drop pairing keyword social comments with email lead capture.',
    defaultTitle: 'Seasonal Launch Giveaway',
    defaultPrize: 'Signature Product Bundle ($350 Value)',
    defaultKeyword: '#LaunchDrop',
    defaultTemplate: 'wheel',
    defaultPlatform: 'instagram',
    defaultDescription: 'Enter on this page or comment #LaunchDrop and tag a friend to join the official prize draw.',
    customFields: [
      { id: 'favorite_item', label: 'Which product are you most excited to try?', type: 'select', required: true, options: ['Starter Kit', 'Flagship Bundle', 'Limited Edition', 'Gift Set'] },
      { id: 'newsletter_opt_in', label: 'Send early access to product drops', type: 'checkbox', required: false, options: [] },
    ],
  },
  {
    id: 'creators',
    label: 'Creator & UGC Scouting',
    tagline: 'Nano, micro, macro & UGC',
    description: 'Source vetted creators who already love your brand with tier, format, and gifting openness.',
    defaultTitle: 'Q1 Creator & UGC Casting Call',
    defaultPrize: 'Paid Campaign Brief + Full PR Box',
    defaultKeyword: '#PartnerWithUs',
    defaultTemplate: 'ballot',
    defaultPlatform: 'tiktok',
    defaultDescription: 'We are selecting macro, micro, nano, and UGC creators for our upcoming launch. Apply below or comment #PartnerWithUs.',
    customFields: [
      { id: 'creator_tier', label: 'Follower tier / creator type', type: 'select', required: true, options: ['UGC Creator (Portfolio)', 'Nano (1k-10k)', 'Micro (10k-50k)', 'Mid-Tier (50k-250k)', 'Macro (250k+)'] },
      { id: 'content_format', label: 'Primary content format', type: 'select', required: true, options: ['TikTok / Reels Video', 'YouTube Long-Form', 'Photo / Carousel', 'Unboxing & Tutorials'] },
      { id: 'collab_type', label: 'Preferred collaboration model', type: 'select', required: false, options: ['Paid Flat Fee', 'Product Gifting + Bonus', 'Affiliate Commission', 'Open to Both'] },
      { id: 'portfolio_link', label: 'Media kit or best post link', type: 'text', required: false, options: [] },
    ],
  },
  {
    id: 'survey',
    label: 'Survey & Research Pulse',
    tagline: 'Zero-party customer intel',
    description: 'Trade a small incentive for high-signal product validation, pricing, and messaging research.',
    defaultTitle: 'Community Product Research Survey',
    defaultPrize: '$200 Store Credit (3 Winners)',
    defaultKeyword: '#Feedback',
    defaultTemplate: 'scratch',
    defaultPlatform: 'multi',
    defaultDescription: 'Share 60 seconds of product feedback below to enter our thank-you gift card draw.',
    customFields: [
      { id: 'biggest_pain', label: 'Biggest challenge you want solved?', type: 'select', required: true, options: ['Quality / Durability', 'Price / Value', 'Ease of Use', 'Design / Aesthetics'] },
      { id: 'buy_timeline', label: 'When are you next planning to buy?', type: 'select', required: true, options: ['This week', 'Within 30 days', 'Next 3 months', 'Just exploring'] },
      { id: 'price_band', label: 'Fair price range for our new release?', type: 'select', required: false, options: ['Under $40', '$40–$75', '$75–$120', '$120+'] },
      { id: 'product_wish', label: 'One feature or shade we should build next', type: 'text', required: false, options: [] },
    ],
  },
  {
    id: 'leads',
    label: 'Lead Sourcing & Waitlist',
    tagline: 'High-intent buyer pipeline',
    description: 'Qualify prospects by role, team size, budget, and timeline before your sales or email follow-up.',
    defaultTitle: 'VIP Launch & Lead Access',
    defaultPrize: '1 Year Pro Plan + Strategy Session',
    defaultKeyword: '#VIPAccess',
    defaultTemplate: 'wheel',
    defaultPlatform: 'linkedin',
    defaultDescription: 'Register below for early access and automatic entry into our annual plan giveaway.',
    customFields: [
      { id: 'role_title', label: 'Your role or focus', type: 'select', required: true, options: ['Founder / Executive', 'Marketing Lead', 'Operations / Sales', 'Individual Buyer'] },
      { id: 'company_size', label: 'Team size', type: 'select', required: true, options: ['Solo', '2–10 people', '11–50 people', '50+ people'] },
      { id: 'primary_goal', label: 'Top priority for the next quarter', type: 'select', required: false, options: ['Grow Organic Reach', 'Capture More Leads', 'Scale UGC Content', 'Lower Acquisition Cost'] },
      { id: 'demo_opt_in', label: 'Open to a quick 15-min walkthrough', type: 'checkbox', required: false, options: [] },
    ],
  },
];

export const RESEARCH_FIELD_PACKS: {
  id: string;
  label: string;
  desc: string;
  fields: CustomFieldDef[];
}[] = [
  {
    id: 'creator_vetting',
    label: 'Creator Vetting Pack',
    desc: 'Tier, content format & media kit link',
    fields: [
      { id: 'creator_tier', label: 'Creator follower tier', type: 'select', required: true, options: ['UGC Creator', 'Nano (1k-10k)', 'Micro (10k-50k)', 'Mid-Tier (50k-250k)', 'Macro (250k+)'] },
      { id: 'content_format', label: 'Primary content format', type: 'select', required: false, options: ['Reels / TikTok', 'YouTube', 'Photo / Carousel'] },
      { id: 'portfolio_link', label: 'Portfolio or media kit link', type: 'text', required: false, options: [] },
    ],
  },
  {
    id: 'buyer_intent',
    label: 'Buyer Intent Pack',
    desc: 'Purchase timeline & price band',
    fields: [
      { id: 'buy_timeline', label: 'Expected purchase timeline', type: 'select', required: true, options: ['This week', 'Next 30 days', 'Next quarter', 'Just browsing'] },
      { id: 'price_band', label: 'Comfortable budget range', type: 'select', required: false, options: ['Under $40', '$40–$75', '$75–$120', '$120+'] },
    ],
  },
  {
    id: 'customer_discovery',
    label: 'Customer Research Pack',
    desc: 'Top challenge & feature request',
    fields: [
      { id: 'biggest_pain', label: 'Top challenge you face right now', type: 'select', required: true, options: ['Cost', 'Time', 'Quality', 'Discovery'] },
      { id: 'product_wish', label: 'What should we launch next?', type: 'text', required: false, options: [] },
    ],
  },
];
