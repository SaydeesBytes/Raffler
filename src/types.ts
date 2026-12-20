import type { Timestamp } from 'firebase/firestore';

export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';
export type DrawTemplate = 'wheel' | 'ballot' | 'scratch';
export type SocialPlatform = 'instagram' | 'tiktok' | 'x' | 'youtube' | 'linkedin' | 'threads' | 'multi';
export type EntryPlatform = 'web' | 'instagram' | 'tiktok' | 'x' | 'youtube' | 'linkedin' | 'threads';
export type EntryChannel = 'form' | 'social';
export type AgeGroup = '18-24' | '25-34' | '35-44' | '45-54' | '55+' | 'unspecified';
export type GenderIdentity = 'woman' | 'man' | 'non-binary' | 'unspecified';
export type RegionName =
  | 'North America'
  | 'Europe'
  | 'UK'
  | 'Asia-Pacific'
  | 'Latin America'
  | 'Africa & ME'
  | 'Unspecified';
export type MotivationType =
  | 'Early Adopter'
  | 'Value Seeker'
  | 'Community Advocate'
  | 'Gift Buyer'
  | 'Brand Enthusiast'
  | 'Curious Explorer';
export type DiscoverySource =
  | 'Feed Post'
  | 'Reel / Short Video'
  | 'Creator Collab'
  | 'Story'
  | 'Newsletter'
  | 'Friend Referral'
  | 'Direct Link';
export type SentimentType = 'excited' | 'positive' | 'curious' | 'neutral';
export type FoilStyle = 'silver' | 'gold' | 'cobalt' | 'matte';
export type BackgroundPattern = 'solid' | 'grid' | 'dots' | 'diagonal';
export type BrandFontFamily = 'jakarta' | 'fraunces' | 'archivo' | 'mono';
export type VideoAspectRatio = '16:9' | '1:1' | '9:16';
export type CustomFieldType = 'text' | 'select' | 'checkbox';
export type DrawRole = 'winner' | 'backup';
export type WorkflowType = 'giveaway' | 'survey' | 'creators' | 'leads';
export type BusinessType = 'brand' | 'agency' | 'creator' | 'ecommerce' | 'startup';
export type WorkspaceRole = 'owner' | 'admin' | 'editor' | 'analyst';
export type InviteStatus = 'pending' | 'accepted' | 'revoked';
export type CreatorTier = 'none' | 'nano' | 'micro' | 'mid' | 'macro' | 'ugc';
export type ScoutingStatus = 'new' | 'shortlisted' | 'contacted' | 'approved';

export interface BrandKit {
  brandName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  surfaceColor: string;
  logoUrl: string;
  bannerUrl: string;
  tagline: string;
  foilStyle: FoilStyle;
  backgroundPattern: BackgroundPattern;
  fontFamily?: BrandFontFamily;
}

export interface SavedBrandKit {
  id: string;
  ownerId: string;
  name: string;
  brandKit: BrandKit;
  createdAt?: Timestamp | null;
}

export interface CustomFieldDef {
  id: string;
  label: string;
  type: CustomFieldType;
  required: boolean;
  options: string[];
}

export interface Campaign {
  id: string;
  ownerId: string;
  title: string;
  prizeTitle: string;
  description: string;
  status: CampaignStatus;
  drawTemplate: DrawTemplate;
  socialPlatform: SocialPlatform;
  triggerKeyword: string;
  requireTag: boolean;
  endsAt: string;
  brandKit: BrandKit;
  customFields: CustomFieldDef[];
  workflowType?: WorkflowType;
  workspaceId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Entry {
  id: string;
  ownerId: string;
  campaignId: string;
  channel: EntryChannel;
  platform: EntryPlatform;
  displayName: string;
  email: string;
  handle: string;
  commentText: string;
  ageGroup: AgeGroup;
  gender: GenderIdentity;
  region: RegionName;
  primaryInterest: string;
  motivation: MotivationType;
  discoverySource: DiscoverySource;
  sentiment: SentimentType;
  qualified: boolean;
  isWinner: boolean;
  customAnswers: Record<string, string>;
  scoutingTier?: CreatorTier;
  scoutingStatus?: ScoutingStatus;
  scoutingScore?: number;
  createdAt?: Timestamp | null;
}

export interface DrawRecord {
  id: string;
  ownerId: string;
  campaignId: string;
  entryId: string;
  winnerName: string;
  winnerHandle: string;
  winnerChannel: EntryChannel;
  winnerPlatform: EntryPlatform;
  templateUsed: DrawTemplate;
  prizeTitle: string;
  poolSize: number;
  verificationCode: string;
  drawRole?: DrawRole;
  drawnAt?: Timestamp | null;
}

export interface PublicVerification {
  id: string;
  ownerId: string;
  campaignId: string;
  verificationCode: string;
  brandName: string;
  primaryColor: string;
  campaignTitle: string;
  prizeTitle: string;
  winnerName: string;
  winnerHandle: string;
  winnerPlatform: EntryPlatform;
  templateUsed: DrawTemplate;
  drawRole: DrawRole;
  poolSize: number;
  weightedPoolSize: number;
  drawnAt?: Timestamp | null;
}

export interface FairnessConfig {
  dedupeByIdentity: boolean;
  blockSpam: boolean;
  bonusCrossChannel: number;
  bonusTagMention: number;
  bonusWebForm: number;
}

export interface Workspace {
  id: string;
  name: string;
  businessType: BusinessType;
  ownerId: string;
  memberUids: string[];
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WorkspaceMember {
  id: string; // uid
  workspaceId: string;
  uid: string;
  email: string;
  displayName: string;
  role: WorkspaceRole;
  inviteId?: string;
  joinedAt?: Timestamp | null;
}

export interface WorkspaceInvite {
  id: string;
  workspaceId: string;
  workspaceName: string;
  email: string;
  role: Exclude<WorkspaceRole, 'owner'>;
  invitedByUid: string;
  status: InviteStatus;
  createdAt?: Timestamp | null;
}

export type WorkspaceView = 'overview' | 'workflows' | 'studio' | 'entries' | 'brand' | 'forms' | 'team';

export interface ParsedSocialComment {
  displayName: string;
  handle: string;
  commentText: string;
  platform: EntryPlatform;
  qualified: boolean;
  disqualifyReason?: string;
  sentiment: SentimentType;
  motivation: MotivationType;
  primaryInterest: string;
}
