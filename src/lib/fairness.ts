import type { Entry, FairnessConfig } from '../types';

export type RiskLevel = 'clean' | 'duplicate' | 'flagged';

export interface EntryFairnessAudit {
  entryId: string;
  riskLevel: RiskLevel;
  reasons: string[];
  weight: number;
  bonusReasons: string[];
  isCrossChannel: boolean;
  isDuplicate: boolean;
}

export interface CampaignFairnessSummary {
  audits: Record<string, EntryFairnessAudit>;
  cleanCount: number;
  duplicateCount: number;
  flaggedCount: number;
  crossChannelCount: number;
  totalWeightedTickets: number;
  eligibleEntries: Entry[];
  eligibleWeightedEntries: { entry: Entry; weight: number; reasons: string[] }[];
}

const SPAM_PATTERNS = [
  /https?:\/\/(bit\.ly|t\.me|tinyurl|shorturl|crypto|wa\.me)/i,
  /\b(dm me|telegram|whatsapp|free money|crypto|airdrop|forex|click link|bio link|promo code|onlyfans|giveaway bot)\b/i,
  /(.)\1{5,}/i,
];

const BOT_HANDLE_PATTERN = /^@?[a-z]{2,8}\d{6,}$/i;

const FAIRNESS_STORAGE_PREFIX = 'raffler_fairness_';

export function loadFairnessConfig(campaignId: string, fallback: FairnessConfig): FairnessConfig {
  try {
    const raw = localStorage.getItem(`${FAIRNESS_STORAGE_PREFIX}${campaignId}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      dedupeByIdentity: typeof parsed.dedupeByIdentity === 'boolean' ? parsed.dedupeByIdentity : fallback.dedupeByIdentity,
      blockSpam: typeof parsed.blockSpam === 'boolean' ? parsed.blockSpam : fallback.blockSpam,
      bonusCrossChannel: typeof parsed.bonusCrossChannel === 'number' ? Math.max(0, Math.min(5, parsed.bonusCrossChannel)) : fallback.bonusCrossChannel,
      bonusTagMention: typeof parsed.bonusTagMention === 'number' ? Math.max(0, Math.min(5, parsed.bonusTagMention)) : fallback.bonusTagMention,
      bonusWebForm: typeof parsed.bonusWebForm === 'number' ? Math.max(0, Math.min(5, parsed.bonusWebForm)) : fallback.bonusWebForm,
    };
  } catch {
    return fallback;
  }
}

export function saveFairnessConfig(campaignId: string, config: FairnessConfig): void {
  try {
    localStorage.setItem(`${FAIRNESS_STORAGE_PREFIX}${campaignId}`, JSON.stringify(config));
  } catch {
    // Ignore storage issues
  }
}

function normalizeHandle(h: string): string {
  return h.trim().toLowerCase().replace(/^@+/, '');
}

function normalizeEmail(e: string): string {
  return e.trim().toLowerCase();
}

export function evaluateCampaignFairness(
  entries: Entry[],
  config: FairnessConfig,
  poolFilter: 'all' | 'social' | 'form' = 'all',
  excludePastWinners = true
): CampaignFairnessSummary {
  // Sort oldest-first so the ORIGINAL entry is kept clean and later repeats are marked duplicate
  const chronological = [...entries].sort((a, b) => {
    const ta = a.createdAt?.toMillis?.() ?? 0;
    const tb = b.createdAt?.toMillis?.() ?? 0;
    return ta - tb;
  });

  // Track channels per normalized handle/email for cross-channel bonus detection
  const channelsByHandle = new Map<string, Set<string>>();
  for (const e of entries) {
    const h = normalizeHandle(e.handle);
    if (!h) continue;
    const set = channelsByHandle.get(h) || new Set<string>();
    set.add(e.channel);
    channelsByHandle.set(h, set);
  }

  const seenEmail = new Set<string>();
  const seenHandleChannel = new Set<string>();
  const audits: Record<string, EntryFairnessAudit> = {};

  let cleanCount = 0;
  let duplicateCount = 0;
  let flaggedCount = 0;
  let crossChannelCount = 0;

  for (const entry of chronological) {
    const reasons: string[] = [];
    const bonusReasons: string[] = [];
    const normEmail = normalizeEmail(entry.email);
    const normHandle = normalizeHandle(entry.handle);
    const handleChannels = normHandle ? channelsByHandle.get(normHandle) : undefined;
    const isCrossChannel = Boolean(handleChannels && handleChannels.has('form') && handleChannels.has('social'));
    if (isCrossChannel) crossChannelCount += 1;

    let isDuplicate = false;

    // Duplicate check: same email twice OR same handle+channel twice
    if (normEmail) {
      if (seenEmail.has(normEmail)) {
        isDuplicate = true;
        reasons.push('Duplicate email');
      } else {
        seenEmail.add(normEmail);
      }
    }

    if (normHandle) {
      const key = `${entry.channel}:${normHandle}`;
      if (seenHandleChannel.has(key)) {
        isDuplicate = true;
        reasons.push('Duplicate handle on same channel');
      } else {
        seenHandleChannel.add(key);
      }
    }

    // Bot & spam comment heuristics
    const text = entry.commentText.trim();
    const isBotHandle = normHandle.length > 0 && BOT_HANDLE_PATTERN.test(normHandle);
    const matchedSpam = SPAM_PATTERNS.some((re) => re.test(text));
    const hasMentionSpam = (text.match(/@[a-zA-Z0-9._-]+/g) || []).length >= 5;
    const hasDisposableEmail =
      normEmail.length > 0 &&
      /(mailinator|tempmail|10minutemail|guerrillamail|trashmail)\./i.test(normEmail);

    if (isBotHandle) reasons.push('Bot-like handle pattern');
    if (matchedSpam) reasons.push('Spam phrase or link');
    if (hasMentionSpam) reasons.push('Excessive @mentions');
    if (hasDisposableEmail) reasons.push('Disposable email domain');
    if (entry.channel === 'social' && text.length > 0 && text.length < 4) {
      reasons.push('Ultra-short reply');
    }

    let riskLevel: RiskLevel = 'clean';
    if (isDuplicate) {
      riskLevel = 'duplicate';
      duplicateCount += 1;
    } else if (reasons.length > 0) {
      riskLevel = 'flagged';
      flaggedCount += 1;
    } else {
      cleanCount += 1;
    }

    // Calculate bonus ticket weight
    let weight = 1;
    if (isCrossChannel && config.bonusCrossChannel > 0) {
      weight += config.bonusCrossChannel;
      bonusReasons.push(`+${config.bonusCrossChannel} dual-channel`);
    }
    if (
      entry.channel === 'social' &&
      config.bonusTagMention > 0 &&
      /@[a-zA-Z0-9._-]+/.test(text) &&
      !hasMentionSpam
    ) {
      weight += config.bonusTagMention;
      bonusReasons.push(`+${config.bonusTagMention} friend tag`);
    }
    if (entry.channel === 'form' && config.bonusWebForm > 0) {
      weight += config.bonusWebForm;
      bonusReasons.push(`+${config.bonusWebForm} web form`);
    }

    audits[entry.id] = {
      entryId: entry.id,
      riskLevel,
      reasons,
      weight,
      bonusReasons,
      isCrossChannel,
      isDuplicate,
    };
  }

  // Compute eligible weighted pool
  const eligibleWeightedEntries: { entry: Entry; weight: number; reasons: string[] }[] = [];
  let totalWeightedTickets = 0;

  for (const entry of entries) {
    if (!entry.qualified) continue;
    if (excludePastWinners && entry.isWinner) continue;
    if (poolFilter !== 'all' && entry.channel !== poolFilter) continue;

    const audit = audits[entry.id];
    if (!audit) continue;
    if (config.dedupeByIdentity && audit.isDuplicate) continue;
    if (config.blockSpam && audit.riskLevel === 'flagged') continue;

    eligibleWeightedEntries.push({
      entry,
      weight: audit.weight,
      reasons: audit.bonusReasons,
    });
    totalWeightedTickets += audit.weight;
  }

  return {
    audits,
    cleanCount,
    duplicateCount,
    flaggedCount,
    crossChannelCount,
    totalWeightedTickets,
    eligibleEntries: eligibleWeightedEntries.map((item) => item.entry),
    eligibleWeightedEntries,
  };
}

export function pickWeightedRandomEntry(
  pool: { entry: Entry; weight: number }[]
): Entry | null {
  if (pool.length === 0) return null;
  const totalWeight = pool.reduce((sum, item) => sum + Math.max(1, item.weight), 0);
  let target = Math.random() * totalWeight;
  for (const item of pool) {
    target -= Math.max(1, item.weight);
    if (target <= 0) return item.entry;
  }
  return pool[pool.length - 1].entry;
}
