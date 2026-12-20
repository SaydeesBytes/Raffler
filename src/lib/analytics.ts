import type { CustomFieldDef, Entry } from '../types';
import type { CampaignFairnessSummary, EntryFairnessAudit } from './fairness';

export interface DistributionItem {
  label: string;
  count: number;
  pct: number;
}

export interface VelocityPoint {
  bucket: string;
  form: number;
  social: number;
  total: number;
}

export interface CustomFieldSummary {
  fieldId: string;
  label: string;
  type: CustomFieldDef['type'];
  responseCount: number;
  breakdown: DistributionItem[];
}

export interface HourlyPoint {
  bucket: string;
  form: number;
  social: number;
  total: number;
}

export interface RejectionReasonItem {
  reason: string;
  count: number;
  pct: number;
  category: 'duplicate' | 'spam' | 'manual' | 'winner';
}

export interface DetailedSentimentItem {
  label: string;
  count: number;
  pct: number;
  tone: 'positive' | 'neutral' | 'doubtful' | 'negative';
  color: string;
}

export interface WordFrequencyItem {
  word: string;
  count: number;
  isHashtag: boolean;
  sampleComments: string[];
}

export interface CampaignAnalytics {
  total: number;
  qualifiedCount: number;
  eligibleCount: number;
  qualifiedRate: number;
  formCount: number;
  socialCount: number;
  emailCaptureCount: number;
  emailCaptureRate: number;
  winnerCount: number;
  uniqueRegions: number;
  topAgeGroup: string;
  topMotivation: string;
  topMotivationPct: number;
  topPlatform: string;
  topPlatformCount: number;
  topPlatformPct: number;
  lastHourCount: number;
  excitedRate: number;
  doubtfulCount: number;
  negativeCount: number;
  doubtfulOrNegativeCount: number;
  doubtfulOrNegativePct: number;
  totalTurnedAway: number;
  ageBreakdown: DistributionItem[];
  regionBreakdown: DistributionItem[];
  genderBreakdown: DistributionItem[];
  motivationBreakdown: DistributionItem[];
  interestBreakdown: DistributionItem[];
  sourceBreakdown: DistributionItem[];
  platformBreakdown: DistributionItem[];
  sentimentBreakdown: DistributionItem[];
  detailedSentiment: DetailedSentimentItem[];
  whyEnteredSummary: string;
  rejectionReasons: RejectionReasonItem[];
  topWords: WordFrequencyItem[];
  velocitySeries: VelocityPoint[];
  hourlyLast24Series: HourlyPoint[];
  hourlyByDayHourSeries: HourlyPoint[];
  peakHour24: { label: string; count: number };
  peakHourOverall: { label: string; count: number };
}

function buildDistribution(
  entries: Entry[],
  extractor: (e: Entry) => string,
  maxItems = 8
): DistributionItem[] {
  const counts = new Map<string, number>();
  for (const e of entries) {
    const key = extractor(e) || 'Unspecified';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const total = entries.length || 1;
  return Array.from(counts.entries())
    .map(([label, count]) => ({
      label,
      count,
      pct: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, maxItems);
}

const NEGATIVE_COMMENT_RE =
  /\b(scam|fake|rigged|hate|never win|waste|disappoint\w*|broken|terrible|worst|overpriced|unfollow\w*|not worth|annoying|awful|bad|bs|rip\s*off|spam)\b/i;

const DOUBTFUL_COMMENT_RE =
  /\b(legit|too good|catch\??|doubt|probably won'?t|shipping fee\w*|pay for|is this real|suspicious|not sure|hard to believe|yeah right|skeptic\w*|trust|odds)\b/i;

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'you', 'your', 'are', 'but', 'not',
  'have', 'has', 'had', 'was', 'were', 'been', 'will', 'would', 'could', 'should',
  'can', 'cant', 'from', 'into', 'out', 'about', 'just', 'like', 'all', 'any',
  'more', 'most', 'some', 'very', 'too', 'only', 'also', 'when', 'what', 'where',
  'who', 'why', 'how', 'our', 'their', 'them', 'they', 'his', 'her', 'its', 'one',
  'two', 'get', 'got', 'now', 'here', 'there', 'then', 'than', 'over', 'after',
  'off', 'yes', 'nope', 'still', 'via', 'really', 'going', 'want', 'back', 'even',
  'ever', 'check', 'entry', 'entered', 'entering', 'giveaway', 'drop', 'win',
]);

function classifyDetailedTone(
  entry: Entry,
  audit?: EntryFairnessAudit
): 'excited' | 'positive' | 'curious' | 'neutral' | 'doubtful' | 'negative' {
  const text = (entry.commentText || '').trim();
  if (NEGATIVE_COMMENT_RE.test(text)) return 'negative';
  if (
    audit &&
    audit.riskLevel === 'flagged' &&
    audit.reasons.some((r) => r.toLowerCase().includes('spam'))
  ) {
    return 'negative';
  }
  if (DOUBTFUL_COMMENT_RE.test(text)) return 'doubtful';
  if (audit && audit.riskLevel === 'flagged') return 'doubtful';
  return entry.sentiment;
}

function extractTopWords(entries: Entry[], maxWords = 26): WordFrequencyItem[] {
  const wordMap = new Map<string, { count: number; isHashtag: boolean; samples: string[] }>();

  for (const entry of entries) {
    const raw = (entry.commentText || '').trim();
    if (!raw) continue;
    // Strip URLs and @mentions before tokenizing
    const cleaned = raw
      .replace(/https?:\/\/\S+/gi, ' ')
      .replace(/@[a-zA-Z0-9._-]+/g, ' ');
    const tokens = cleaned.match(/#?[a-zA-Z][a-zA-Z0-9'-]{2,}/g) || [];
    const seenInComment = new Set<string>();

    for (const token of tokens) {
      const isHashtag = token.startsWith('#');
      const normalized = token.toLowerCase().replace(/^'+|'+$/g, '');
      const bare = isHashtag ? normalized.slice(1) : normalized;
      if (bare.length < 3) continue;
      if (!isHashtag && STOP_WORDS.has(bare)) continue;
      if (seenInComment.has(normalized)) continue;
      seenInComment.add(normalized);

      const current = wordMap.get(normalized) || { count: 0, isHashtag, samples: [] };
      current.count += 1;
      if (current.samples.length < 3 && !current.samples.includes(raw)) {
        current.samples.push(raw);
      }
      wordMap.set(normalized, current);
    }
  }

  return Array.from(wordMap.entries())
    .map(([word, data]) => ({
      word,
      count: data.count,
      isHashtag: data.isHashtag,
      sampleComments: data.samples,
    }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
    .slice(0, maxWords);
}

function getEntryMs(entry: Entry): number {
  if (entry.createdAt && typeof entry.createdAt.toMillis === 'function') {
    return entry.createdAt.toMillis();
  }
  if (entry.createdAt && typeof entry.createdAt.toDate === 'function') {
    return entry.createdAt.toDate().getTime();
  }
  return Date.now();
}

export function computeAnalytics(
  entries: Entry[],
  fairness?: CampaignFairnessSummary,
  nowMs: number = Date.now()
): CampaignAnalytics {
  const total = entries.length;
  const qualifiedCount = entries.filter((e) => e.qualified).length;
  const eligibleCount = fairness ? fairness.eligibleEntries.length : qualifiedCount;
  const formCount = entries.filter((e) => e.channel === 'form').length;
  const socialCount = entries.filter((e) => e.channel === 'social').length;
  const emailCaptureCount = entries.filter((e) => e.email.trim().length > 0).length;
  const winnerCount = entries.filter((e) => e.isWinner).length;

  // Rolling last-hour entry count
  const oneHourAgo = nowMs - 60 * 60 * 1000;
  const lastHourCount = entries.filter((e) => {
    const ms = getEntryMs(e);
    return ms >= oneHourAgo && ms <= nowMs + 60_000;
  }).length;

  const ageBreakdown = buildDistribution(entries, (e) => e.ageGroup);
  const regionBreakdown = buildDistribution(entries, (e) => e.region, 6);
  const genderBreakdown = buildDistribution(entries, (e) => {
    if (e.gender === 'woman') return 'Woman';
    if (e.gender === 'man') return 'Man';
    if (e.gender === 'non-binary') return 'Non-binary';
    return 'Unspecified';
  });
  const motivationBreakdown = buildDistribution(entries, (e) => e.motivation, 6);
  const interestBreakdown = buildDistribution(
    entries.filter((e) => e.primaryInterest.trim().length > 0),
    (e) => e.primaryInterest,
    6
  );
  const sourceBreakdown = buildDistribution(entries, (e) => e.discoverySource, 6);
  const platformBreakdown = buildDistribution(entries, (e) => {
    const names: Record<string, string> = {
      web: 'Web Form',
      instagram: 'Instagram',
      tiktok: 'TikTok',
      x: 'X',
      youtube: 'YouTube',
      linkedin: 'LinkedIn',
      threads: 'Threads',
    };
    return names[e.platform] || e.platform;
  }, 7);

  // Detailed sentiment including derived doubtful & negative comment tone
  const toneCounts: Record<'excited' | 'positive' | 'curious' | 'neutral' | 'doubtful' | 'negative', number> = {
    excited: 0,
    positive: 0,
    curious: 0,
    neutral: 0,
    doubtful: 0,
    negative: 0,
  };

  for (const e of entries) {
    const audit = fairness?.audits[e.id];
    const tone = classifyDetailedTone(e, audit);
    toneCounts[tone] += 1;
  }

  const positiveTotal = toneCounts.excited + toneCounts.positive;
  const doubtfulCount = toneCounts.doubtful;
  const negativeCount = toneCounts.negative;
  const doubtfulOrNegativeCount = doubtfulCount + negativeCount;

  const detailedSentiment: DetailedSentimentItem[] = [
    { label: 'Excited', count: toneCounts.excited, pct: total ? Math.round((toneCounts.excited / total) * 100) : 0, tone: 'positive', color: '#1E4652' },
    { label: 'Positive', count: toneCounts.positive, pct: total ? Math.round((toneCounts.positive / total) * 100) : 0, tone: 'positive', color: '#4E7B86' },
    { label: 'Curious', count: toneCounts.curious, pct: total ? Math.round((toneCounts.curious / total) * 100) : 0, tone: 'neutral', color: '#6C82B5' },
    { label: 'Neutral', count: toneCounts.neutral, pct: total ? Math.round((toneCounts.neutral / total) * 100) : 0, tone: 'neutral', color: '#B8BEC0' },
    { label: 'Doubtful', count: toneCounts.doubtful, pct: total ? Math.round((toneCounts.doubtful / total) * 100) : 0, tone: 'doubtful', color: '#C89D54' },
    { label: 'Negative', count: toneCounts.negative, pct: total ? Math.round((toneCounts.negative / total) * 100) : 0, tone: 'negative', color: '#B85450' },
  ];

  const sentimentOrder: { key: Entry['sentiment']; label: string }[] = [
    { key: 'excited', label: 'Excited' },
    { key: 'positive', label: 'Positive' },
    { key: 'curious', label: 'Curious' },
    { key: 'neutral', label: 'Neutral' },
  ];
  const sentimentBreakdown: DistributionItem[] = sentimentOrder.map((s) => {
    const count = entries.filter((e) => e.sentiment === s.key).length;
    return {
      label: s.label,
      count,
      pct: total ? Math.round((count / total) * 100) : 0,
    };
  });

  // Why entries were turned away by the system
  const rejectionMap = new Map<string, { count: number; category: RejectionReasonItem['category'] }>();
  const bumpRejection = (reason: string, category: RejectionReasonItem['category']) => {
    const existing = rejectionMap.get(reason) || { count: 0, category };
    existing.count += 1;
    rejectionMap.set(reason, existing);
  };

  let totalTurnedAway = 0;
  for (const e of entries) {
    const audit = fairness?.audits[e.id];
    const reasonsForEntry: { label: string; category: RejectionReasonItem['category'] }[] = [];

    if (audit && audit.reasons.length > 0) {
      for (const r of audit.reasons) {
        const isDup = r.toLowerCase().includes('duplicate');
        reasonsForEntry.push({ label: r, category: isDup ? 'duplicate' : 'spam' });
      }
    }
    if (!e.qualified && reasonsForEntry.length === 0) {
      reasonsForEntry.push({ label: 'Manually disqualified / needs review', category: 'manual' });
    }
    if (e.isWinner) {
      reasonsForEntry.push({ label: 'Already selected as a winner', category: 'winner' });
    }

    if (reasonsForEntry.length > 0) {
      totalTurnedAway += 1;
      for (const r of reasonsForEntry) {
        bumpRejection(r.label, r.category);
      }
    }
  }

  const rejectionDenominator = Math.max(totalTurnedAway, 1);
  const rejectionReasons: RejectionReasonItem[] = Array.from(rejectionMap.entries())
    .map(([reason, data]) => ({
      reason,
      count: data.count,
      pct: Math.round((data.count / rejectionDenominator) * 100),
      category: data.category,
    }))
    .sort((a, b) => b.count - a.count);

  // Build rolling last 24 hours series (zero-filled for true per-hour chart)
  const currentHourStart = new Date(nowMs);
  currentHourStart.setMinutes(0, 0, 0);
  const currentHourMs = currentHourStart.getTime();
  const hourlyLast24Series: HourlyPoint[] = [];
  const last24Index = new Map<number, HourlyPoint>();

  for (let i = 23; i >= 0; i--) {
    const bucketStart = currentHourMs - i * 3600_000;
    const d = new Date(bucketStart);
    const label = `${String(d.getHours()).padStart(2, '0')}:00`;
    const pt: HourlyPoint = { bucket: label, form: 0, social: 0, total: 0 };
    hourlyLast24Series.push(pt);
    last24Index.set(bucketStart, pt);
  }

  // All-days hour-of-day distribution (00:00 - 23:00)
  const hourlyByDayHourSeries: HourlyPoint[] = Array.from({ length: 24 }, (_, h) => ({
    bucket: `${String(h).padStart(2, '0')}:00`,
    form: 0,
    social: 0,
    total: 0,
  }));

  for (const e of entries) {
    const ms = getEntryMs(e);
    const d = new Date(ms);
    const h = d.getHours();
    const overallPt = hourlyByDayHourSeries[h];
    if (e.channel === 'form') overallPt.form += 1;
    else overallPt.social += 1;
    overallPt.total += 1;

    const floored = new Date(ms);
    floored.setMinutes(0, 0, 0);
    const pt24 = last24Index.get(floored.getTime());
    if (pt24) {
      if (e.channel === 'form') pt24.form += 1;
      else pt24.social += 1;
      pt24.total += 1;
    }
  }

  const peakHour24 = hourlyLast24Series.reduce(
    (best, pt) => (pt.total > best.count ? { label: pt.bucket, count: pt.total } : best),
    { label: '—', count: 0 }
  );
  const peakHourOverall = hourlyByDayHourSeries.reduce(
    (best, pt) => (pt.total > best.count ? { label: pt.bucket, count: pt.total } : best),
    { label: '—', count: 0 }
  );

  // Build chronological daily velocity buckets
  const bucketMap = new Map<string, { form: number; social: number; sortKey: number }>();
  for (const e of entries) {
    const d = new Date(getEntryMs(e));
    const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const dayKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const existing = bucketMap.get(label) || { form: 0, social: 0, sortKey: dayKey };
    if (e.channel === 'form') existing.form += 1;
    else existing.social += 1;
    bucketMap.set(label, existing);
  }

  const velocitySeries: VelocityPoint[] = Array.from(bucketMap.entries())
    .sort((a, b) => a[1].sortKey - b[1].sortKey)
    .map(([bucket, vals]) => ({
      bucket,
      form: vals.form,
      social: vals.social,
      total: vals.form + vals.social,
    }));

  const topMotivationItem = motivationBreakdown[0];
  const topPlatformItem = platformBreakdown[0];
  const excitedRate = total ? Math.round((positiveTotal / total) * 100) : 0;
  const doubtfulOrNegativePct = total ? Math.round((doubtfulOrNegativeCount / total) * 100) : 0;
  const topWords = extractTopWords(entries, 28);

  const whyEnteredSummary =
    total === 0
      ? 'No entries yet to analyze motivations and comment tone.'
      : `Most participants entered as ${topMotivationItem?.label ?? 'engaged fans'} (${topMotivationItem?.pct ?? 0}%), led by ${topPlatformItem?.label ?? 'direct channels'} (${topPlatformItem?.pct ?? 0}%). Measured tone is ${excitedRate}% positive or excited${
          doubtfulOrNegativeCount > 0
            ? `, with ${doubtfulOrNegativeCount} doubtful or negative comment${doubtfulOrNegativeCount === 1 ? '' : 's'} (${doubtfulOrNegativePct}%).`
            : ' with no doubtful or negative comments detected.'
        }`;

  return {
    total,
    qualifiedCount,
    eligibleCount,
    qualifiedRate: total ? Math.round((qualifiedCount / total) * 100) : 0,
    formCount,
    socialCount,
    emailCaptureCount,
    emailCaptureRate: total ? Math.round((emailCaptureCount / total) * 100) : 0,
    winnerCount,
    uniqueRegions: regionBreakdown.filter((r) => r.label !== 'Unspecified').length,
    topAgeGroup: ageBreakdown.find((a) => a.label !== 'unspecified')?.label || '—',
    topMotivation: topMotivationItem?.label || '—',
    topMotivationPct: topMotivationItem?.pct || 0,
    topPlatform: topPlatformItem?.label || '—',
    topPlatformCount: topPlatformItem?.count || 0,
    topPlatformPct: topPlatformItem?.pct || 0,
    lastHourCount,
    excitedRate,
    doubtfulCount,
    negativeCount,
    doubtfulOrNegativeCount,
    doubtfulOrNegativePct,
    totalTurnedAway,
    ageBreakdown,
    regionBreakdown,
    genderBreakdown,
    motivationBreakdown,
    interestBreakdown,
    sourceBreakdown,
    platformBreakdown,
    sentimentBreakdown,
    detailedSentiment,
    whyEnteredSummary,
    rejectionReasons,
    topWords,
    velocitySeries,
    hourlyLast24Series,
    hourlyByDayHourSeries,
    peakHour24,
    peakHourOverall,
  };
}

export function computeCustomFieldSummaries(
  entries: Entry[],
  customFields: CustomFieldDef[]
): CustomFieldSummary[] {
  return customFields.map((field) => {
    const answered = entries.filter((e) => {
      const val = e.customAnswers?.[field.id];
      return typeof val === 'string' && val.trim().length > 0;
    });
    return {
      fieldId: field.id,
      label: field.label,
      type: field.type,
      responseCount: answered.length,
      breakdown: buildDistribution(answered, (e) => e.customAnswers[field.id], 5),
    };
  });
}

export function exportEntriesToCsv(entries: Entry[], campaignTitle: string): void {
  const headers = [
    'Display Name',
    'Channel',
    'Platform',
    'Handle',
    'Email',
    'Qualified',
    'Winner',
    'Age Group',
    'Gender',
    'Region',
    'Primary Interest',
    'Motivation',
    'Discovery Source',
    'Sentiment',
    'Comment / Note',
  ];

  const escape = (val: string | boolean) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = entries.map((e) => [
    e.displayName,
    e.channel,
    e.platform,
    e.handle,
    e.email,
    e.qualified ? 'Yes' : 'No',
    e.isWinner ? 'Yes' : 'No',
    e.ageGroup,
    e.gender,
    e.region,
    e.primaryInterest,
    e.motivation,
    e.discoverySource,
    e.sentiment,
    e.commentText,
  ]);

  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = campaignTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'giveaway';
  link.href = url;
  link.download = `${slug}-entries.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface CohortFilterCriteria {
  channel: 'all' | 'form' | 'social';
  motivation: string;
  region: string;
  ageGroup: string;
  sentiment: string;
  qualifiedOnly: boolean;
}

export function filterCohortEntries(entries: Entry[], criteria: CohortFilterCriteria): Entry[] {
  return entries.filter((e) => {
    if (criteria.qualifiedOnly && !e.qualified) return false;
    if (criteria.channel !== 'all' && e.channel !== criteria.channel) return false;
    if (criteria.motivation !== 'all' && e.motivation !== criteria.motivation) return false;
    if (criteria.region !== 'all' && e.region !== criteria.region) return false;
    if (criteria.ageGroup !== 'all' && e.ageGroup !== criteria.ageGroup) return false;
    if (criteria.sentiment !== 'all' && e.sentiment !== criteria.sentiment) return false;
    return true;
  });
}

/**
 * Exports an ad-platform-ready audience cohort CSV (Meta/Google/TikTok Customer Match style columns).
 */
export function exportCohortForAds(
  cohortEntries: Entry[],
  campaignTitle: string,
  cohortName: string
): void {
  const headers = [
    'email',
    'fn',
    'ln',
    'country_region',
    'age_bracket',
    'social_handle',
    'source_platform',
    'primary_interest',
    'motivation_segment',
    'sentiment',
    'discovery_source',
  ];

  const escape = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const rows = cohortEntries.map((e) => {
    const nameParts = e.displayName.trim().split(/\s+/);
    const fn = nameParts[0] || '';
    const ln = nameParts.slice(1).join(' ');
    return [
      e.email,
      fn,
      ln,
      e.region,
      e.ageGroup,
      e.handle,
      e.platform,
      e.primaryInterest,
      e.motivation,
      e.sentiment,
      e.discoverySource,
    ];
  });

  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = `${campaignTitle}-${cohortName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 56);
  link.href = url;
  link.download = `${slug}-ad-cohort.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

