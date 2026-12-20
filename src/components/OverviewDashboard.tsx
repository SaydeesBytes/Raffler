import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Download,
  Megaphone,
  MessageSquareQuote,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import {
  computeAnalytics,
  computeCustomFieldSummaries,
  exportCohortForAds,
  exportEntriesToCsv,
  filterCohortEntries,
  type CohortFilterCriteria,
} from '../lib/analytics';
import { evaluateCampaignFairness } from '../lib/fairness';
import {
  AGE_GROUPS,
  DEFAULT_FAIRNESS_CONFIG,
  getPlatformLabel,
  MOTIVATIONS,
  REGIONS,
} from '../constants';
import type { Campaign, DrawRecord, Entry, FairnessConfig, WorkspaceView } from '../types';

interface OverviewDashboardProps {
  campaign: Campaign;
  entries: Entry[];
  draws: DrawRecord[];
  fairnessConfig?: FairnessConfig;
  loading: boolean;
  onNavigate: (view: WorkspaceView) => void;
  onOpenImport: () => void;
}

const CHART_COLORS = ['#1E4652', '#121619', '#6C82B5', '#4E6B73', '#B89F76', '#94A3A8'];
const MINI_DIAL_TICKS = Array.from({ length: 36 }, (_, i) => i * 10);

type TimeMode = 'last24' | 'hourOfDay' | 'daily';

export function OverviewDashboard({
  campaign,
  entries,
  draws,
  fairnessConfig = DEFAULT_FAIRNESS_CONFIG,
  loading,
  onNavigate,
  onOpenImport,
}: OverviewDashboardProps) {
  // Keep rolling last-hour count and last-24h buckets live every 30s
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [timeMode, setTimeMode] = useState<TimeMode>('last24');
  const [includeHashtags, setIncludeHashtags] = useState(true);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const fairness = useMemo(
    () => evaluateCampaignFairness(entries, fairnessConfig),
    [entries, fairnessConfig]
  );

  const analytics = useMemo(
    () => computeAnalytics(entries, fairness, nowMs),
    [entries, fairness, nowMs]
  );

  const customFieldSummaries = useMemo(
    () => computeCustomFieldSummaries(entries, campaign.customFields),
    [entries, campaign.customFields]
  );
  const peakKnownAge = analytics.topAgeGroup;

  const [cohort, setCohort] = useState<CohortFilterCriteria>({
    channel: 'all',
    motivation: 'all',
    region: 'all',
    ageGroup: 'all',
    sentiment: 'all',
    qualifiedOnly: true,
  });

  const matchingCohort = useMemo(
    () => filterCohortEntries(entries, cohort),
    [entries, cohort]
  );

  const visibleWords = useMemo(() => {
    const list = includeHashtags
      ? analytics.topWords
      : analytics.topWords.filter((w) => !w.isHashtag);
    return list.slice(0, 22);
  }, [analytics.topWords, includeHashtags]);

  const activeWordItem = useMemo(
    () => visibleWords.find((w) => w.word === selectedWord) ?? null,
    [visibleWords, selectedWord]
  );

  const maxWordCount = useMemo(
    () => visibleWords.reduce((m, w) => Math.max(m, w.count), 1),
    [visibleWords]
  );

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 bg-white border border-[#E4E6E1] rounded-2xl" />
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#E4E6E1] rounded-2xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-white border border-[#E4E6E1] rounded-2xl" />
          <div className="lg:col-span-4 h-80 bg-white border border-[#E4E6E1] rounded-2xl" />
        </div>
      </div>
    );
  }

  const formShare = analytics.total ? Math.round((analytics.formCount / analytics.total) * 100) : 0;
  const socialShare = analytics.total ? 100 - formShare : 0;
  const lastUpdatedLabel = new Date(nowMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const activeHourlyPeak =
    timeMode === 'last24' ? analytics.peakHour24 : analytics.peakHourOverall;

  const rejectionColor = (cat: 'duplicate' | 'spam' | 'manual' | 'winner') => {
    if (cat === 'spam') return '#B85450';
    if (cat === 'duplicate') return '#C89D54';
    if (cat === 'winner') return '#1E4652';
    return '#6C82B5';
  };

  return (
    <div className="space-y-7">
      {/* Editorial Fluted Periwinkle Hero Header Strip */}
      <section className="relative overflow-hidden fluted-mist border border-[#DFE4EE] rounded-3xl px-6 sm:px-8 py-7 sm:py-8">
        <svg
          viewBox="0 0 360 360"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:block absolute -right-16 -bottom-24 w-[280px] h-[280px] opacity-85"
        >
          <circle cx="180" cy="180" r="154" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="26" />
          <circle
            cx="180"
            cy="180"
            r="112"
            fill="#CBD5EE"
            fillOpacity="0.45"
            stroke="#FFFFFF"
            strokeOpacity="0.85"
            strokeWidth="1.2"
          />
          {MINI_DIAL_TICKS.map((deg) => (
            <line
              key={deg}
              x1="180"
              y1="26"
              x2="180"
              y2="42"
              stroke="#FFFFFF"
              strokeOpacity="0.9"
              strokeWidth="1.5"
              strokeLinecap="round"
              transform={`rotate(${deg} 180 180)`}
            />
          ))}
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#4A5878] mb-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                {campaign.brandKit.brandName} · {getPlatformLabel(campaign.socialPlatform)} ·
                Keyword <span className="font-mono text-[#121619]">{campaign.triggerKeyword}</span>
                {campaign.endsAt ? ` · Ends ${campaign.endsAt}` : ''}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#1E4652] font-mono text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" aria-hidden="true" />
                Live · {lastUpdatedLabel}
              </span>
            </p>
            <h1 className="font-display text-2xl sm:text-[34px] font-medium leading-[1.12] tracking-[-0.025em] text-[#121619]">
              {campaign.prizeTitle}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenImport}
              className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-[#121619] bg-white/90 hover:bg-white border border-[#DCE0E8] rounded-full whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#596985]" />
              Import Replies
            </button>
            <button
              type="button"
              onClick={() => exportEntriesToCsv(entries, campaign.title)}
              disabled={entries.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-medium text-[#121619] bg-white/90 hover:bg-white border border-[#DCE0E8] rounded-full whitespace-nowrap shrink-0 disabled:opacity-50 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-[#596985]" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-2 px-4.5 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Run Draw
            </button>
          </div>
        </div>
      </section>

      {entries.length === 0 ? (
        <div className="editorial-card p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-[#121619] mb-2">
            Waiting for your first giveaway entries
          </h2>
          <p className="text-sm text-[#4B555C] max-w-md mx-auto mb-6 leading-relaxed">
            Share the live entry page so participants can submit the custom form, or paste social
            media comments and replies to populate real-time engagement, demographics, and
            psychographics here.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenImport}
              className="px-5 py-2.5 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] cursor-pointer"
            >
              Import social comments
            </button>
            <button
              type="button"
              onClick={() => onNavigate('forms')}
              className="px-5 py-2.5 text-sm font-medium text-[#121619] bg-[#F2F3F0] hover:bg-[#E7E9E4] rounded-full cursor-pointer"
            >
              Customize entry form
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Real-Time Count KPI Strip (6 live metrics) */}
          <section className="editorial-card overflow-hidden">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#ECEDE9]">
              <div className="p-5">
                <p className="text-xs font-medium text-[#6A737A]">Entries So Far</p>
                <p className="font-mono text-[28px] font-medium text-[#121619] tabular-nums mt-1.5 tracking-tight">
                  {analytics.total}
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5 tabular-nums">
                  {analytics.socialCount} social · {analytics.formCount} form
                </p>
              </div>
              <div className="p-5 border-l border-[#ECEDE9] md:border-l-0">
                <p className="text-xs font-medium text-[#6A737A]">Largest Platform</p>
                <p className="font-mono text-[28px] font-medium text-[#1E4652] tabular-nums mt-1.5 tracking-tight">
                  {analytics.topPlatformPct}%
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5 truncate">
                  {analytics.topPlatform} ({analytics.topPlatformCount})
                </p>
              </div>
              <div className="p-5 xl:border-t-0 border-t border-[#ECEDE9]">
                <p className="text-xs font-medium text-[#6A737A]">Last Hour</p>
                <p className="font-mono text-[28px] font-medium text-[#121619] tabular-nums mt-1.5 tracking-tight">
                  {analytics.lastHourCount}
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5">
                  Entries in past 60m
                </p>
              </div>
              <div className="p-5 border-l md:border-l-0 xl:border-t-0 border-t border-[#ECEDE9]">
                <p className="text-xs font-medium text-[#6A737A]">Eligible to Win</p>
                <p className="font-mono text-[28px] font-medium text-[#121619] tabular-nums mt-1.5 tracking-tight">
                  {analytics.eligibleCount}
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5 tabular-nums">
                  {fairness.totalWeightedTickets} weighted tickets
                </p>
              </div>
              <div className="p-5 xl:border-t-0 border-t border-[#ECEDE9]">
                <p className="text-xs font-medium text-[#6A737A]">Positive Comments</p>
                <p className="font-mono text-[28px] font-medium text-emerald-700 tabular-nums mt-1.5 tracking-tight">
                  {analytics.excitedRate}%
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5">
                  Excited &amp; positive tone
                </p>
              </div>
              <div className="p-5 border-l md:border-l-0 xl:border-t-0 border-t border-[#ECEDE9]">
                <p className="text-xs font-medium text-[#6A737A]">Doubtful / Negative</p>
                <p
                  className={`font-mono text-[28px] font-medium tabular-nums mt-1.5 tracking-tight ${
                    analytics.doubtfulOrNegativeCount > 0 ? 'text-[#B85450]' : 'text-[#121619]'
                  }`}
                >
                  {analytics.doubtfulOrNegativeCount}
                </p>
                <p className="text-[11.5px] text-[#6A737A] mt-1.5 tabular-nums">
                  {analytics.doubtfulCount} doubtful · {analytics.negativeCount} negative
                </p>
              </div>
            </div>
          </section>

          {/* Entries per Hour + Where Entries Came From */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-8 editorial-card p-6 flex flex-col">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#121619] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#1E4652]" />
                    Entries per Hour
                  </h2>
                  <p className="text-xs text-[#6A737A] mt-0.5">
                    {timeMode === 'last24'
                      ? `Rolling 24-hour inflow · Peak hour: ${activeHourlyPeak.label} (${activeHourlyPeak.count})`
                      : timeMode === 'hourOfDay'
                      ? `All-time distribution by hour of day · Peak: ${activeHourlyPeak.label} (${activeHourlyPeak.count})`
                      : 'Daily inflow from social comments/replies versus web form submissions'}
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-[#F2F3F0] rounded-full shrink-0">
                  {(
                    [
                      { id: 'last24', label: 'Last 24h' },
                      { id: 'hourOfDay', label: 'By Hour' },
                      { id: 'daily', label: 'Daily' },
                    ] as { id: TimeMode; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTimeMode(opt.id)}
                      className={`px-3 py-1 text-xs font-medium rounded-full transition-colors cursor-pointer whitespace-nowrap ${
                        timeMode === opt.id
                          ? 'bg-[#121619] text-white'
                          : 'text-[#4B555C] hover:text-[#121619]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-[#4B555C] mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1E4652]" aria-hidden="true" />
                  Social ({analytics.socialCount})
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#6C82B5]" aria-hidden="true" />
                  Web Form ({analytics.formCount})
                </span>
              </div>

              <div className="h-[260px] w-full mt-auto">
                <ResponsiveContainer width="100%" height="100%">
                  {timeMode === 'daily' ? (
                    <AreaChart
                      data={analytics.velocitySeries}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="socialGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1E4652" stopOpacity={0.26} />
                          <stop offset="95%" stopColor="#1E4652" stopOpacity={0.0} />
                        </linearGradient>
                        <linearGradient id="formGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6C82B5" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#6C82B5" stopOpacity={0.0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECEDE9" vertical={false} />
                      <XAxis
                        dataKey="bucket"
                        tick={{ fill: '#6A737A', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#6A737A', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E4E6E1',
                          borderRadius: '12px',
                          fontSize: '12px',
                          boxShadow: '0 8px 24px rgba(18,22,25,0.06)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="social"
                        name="Social"
                        stroke="#1E4652"
                        strokeWidth={2}
                        fill="url(#socialGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="form"
                        name="Web Form"
                        stroke="#6C82B5"
                        strokeWidth={2}
                        fill="url(#formGrad)"
                      />
                    </AreaChart>
                  ) : (
                    <BarChart
                      data={
                        timeMode === 'last24'
                          ? analytics.hourlyLast24Series
                          : analytics.hourlyByDayHourSeries
                      }
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECEDE9" vertical={false} />
                      <XAxis
                        dataKey="bucket"
                        interval={2}
                        tick={{ fill: '#6A737A', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#6A737A', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E4E6E1',
                          borderRadius: '12px',
                          fontSize: '12px',
                          boxShadow: '0 8px 24px rgba(18,22,25,0.06)',
                        }}
                      />
                      <Bar dataKey="social" name="Social" stackId="a" fill="#1E4652" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="form" name="Web Form" stackId="a" fill="#6C82B5" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </section>

            {/* Where Entries Came From (Platform + Discovery Source) */}
            <section className="lg:col-span-4 editorial-card p-6 flex flex-col gap-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#121619]">
                  Where Entries Came From
                </h2>
                <p className="text-xs text-[#6A737A] mt-0.5">
                  Platform share and how participants discovered the campaign
                </p>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-[#4B555C] mb-1.5 tabular-nums">
                  <span>Social {socialShare}%</span>
                  <span>Web Form {formShare}%</span>
                </div>
                <div className="h-2.5 w-full bg-[#F2F3F0] rounded-full overflow-hidden flex">
                  <div className="bg-[#1E4652] h-full" style={{ width: `${socialShare}%` }} />
                  <div className="bg-[#6C82B5] h-full" style={{ width: `${formShare}%` }} />
                </div>
              </div>

              <div className="space-y-2.5">
                {analytics.platformBreakdown.map((item, idx) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#121619]">{item.label}</span>
                      <span className="font-mono text-xs text-[#6A737A] tabular-nums">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#F2F3F0] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(item.pct, 4)}%`,
                          backgroundColor: idx === 0 ? '#1E4652' : '#121619',
                          opacity: idx === 0 ? 1 : Math.max(0.32, 0.9 - idx * 0.12),
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-[#ECEDE9] mt-auto">
                <p className="text-xs font-medium text-[#6A737A] mb-2.5">Discovery Source</p>
                <div className="space-y-1.5">
                  {analytics.sourceBreakdown.slice(0, 5).map((src) => (
                    <div
                      key={src.label}
                      className="flex items-center justify-between text-xs text-[#4B555C]"
                    >
                      <span className="truncate pr-2">{src.label}</span>
                      <span className="font-mono tabular-nums text-[#121619] shrink-0">
                        {src.count} <span className="text-[#6A737A]">({src.pct}%)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Why Entries Were Turned Away + Why They Entered & Sentiment */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <section className="lg:col-span-5 editorial-card p-6 flex flex-col">
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4.5 h-4.5 text-[#B85450] mt-0.5 shrink-0" />
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#121619]">
                      Why Entries Were Turned Away
                    </h2>
                    <p className="text-xs text-[#6A737A] mt-0.5">
                      {analytics.totalTurnedAway} entr{analytics.totalTurnedAway === 1 ? 'y' : 'ies'}{' '}
                      filtered or excluded from the active draw pool
                    </p>
                  </div>
                </div>
              </div>

              {analytics.rejectionReasons.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8 bg-[#F7F8F5] rounded-2xl border border-[#ECEDE9] px-5">
                  <ShieldCheck className="w-6 h-6 text-[#1E4652] mb-2" />
                  <p className="text-sm font-medium text-[#121619]">Zero rejections so far</p>
                  <p className="text-xs text-[#6A737A] mt-1">
                    Every submitted entry passed duplicate and spam screening.
                  </p>
                </div>
              ) : (
                <div className="space-y-3.5">
                  {analytics.rejectionReasons.map((item) => (
                    <div key={item.reason} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <span className="text-[#121619] truncate">{item.reason}</span>
                        <span className="font-mono text-xs text-[#4B555C] tabular-nums shrink-0">
                          {item.count} <span className="text-[#6A737A]">({item.pct}%)</span>
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#F2F3F0] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(item.pct, 6)}%`,
                            backgroundColor: rejectionColor(item.category),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-auto pt-5 border-t border-[#ECEDE9] flex items-center justify-between gap-3">
                <p className="text-[11.5px] text-[#6A737A] tabular-nums">
                  {fairness.duplicateCount} dup · {fairness.flaggedCount} flagged ·{' '}
                  {fairness.crossChannelCount} dual-channel bonus
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('entries')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4652] hover:text-[#121619] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Screening rules <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </section>

            {/* Why They Entered (Summary + Sentiment % Breakdown + Motivations) */}
            <section className="lg:col-span-7 editorial-card p-6 flex flex-col gap-5">
              <div>
                <h2 className="font-display text-base font-semibold text-[#121619]">
                  Why They Entered &amp;{' '}
                  <span className="font-editorial italic font-normal text-[1.15em]">Sentiment</span>
                </h2>
                <p className="text-xs text-[#6A737A] mt-0.5">
                  Auto-generated summary of participant intent and measured comment tone
                </p>
              </div>

              <p className="text-[13.5px] text-[#121619] leading-relaxed bg-[#F7F8F5] border border-[#ECEDE9] rounded-2xl px-4 py-3.5">
                {analytics.whyEnteredSummary}
              </p>

              {/* Stacked Sentiment Meter + 6-Tone Breakdown */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-medium text-[#4B555C]">
                  <span>Measured Comment Sentiment</span>
                  <span className="font-mono tabular-nums text-[#121619]">
                    {analytics.total} entries analyzed
                  </span>
                </div>
                <div className="h-3 w-full bg-[#F2F3F0] rounded-full overflow-hidden flex">
                  {analytics.detailedSentiment
                    .filter((s) => s.count > 0)
                    .map((s) => (
                      <div
                        key={s.label}
                        title={`${s.label}: ${s.count} (${s.pct}%)`}
                        style={{
                          width: `${(s.count / Math.max(analytics.total, 1)) * 100}%`,
                          backgroundColor: s.color,
                        }}
                        className="h-full transition-all"
                      />
                    ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {analytics.detailedSentiment.map((item) => (
                    <div
                      key={item.label}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAFAF8] border border-[#ECEDE9]"
                    >
                      <span className="inline-flex items-center gap-2 text-xs text-[#121619]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                          aria-hidden="true"
                        />
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-[#4B555C] tabular-nums">
                        {item.pct}% <span className="text-[#848C92]">({item.count})</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Participation Motivations */}
              <div className="pt-4 border-t border-[#ECEDE9]">
                <p className="text-xs font-medium text-[#6A737A] mb-3">Participation Motivations</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                  {analytics.motivationBreakdown.map((item, idx) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#121619] truncate pr-2">{item.label}</span>
                        <span className="font-mono text-[#6A737A] tabular-nums shrink-0">
                          {item.count} · {item.pct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-[#F2F3F0] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(item.pct, 4)}%`,
                            backgroundColor: idx === 0 ? '#1E4652' : '#121619',
                            opacity: Math.max(0.32, 1 - idx * 0.14),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Most Used Words in Comments */}
          <section className="editorial-card p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <MessageSquareQuote className="w-4.5 h-4.5 text-[#1E4652] mt-0.5 shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#121619]">
                    Most Used Words in{' '}
                    <span className="font-editorial italic font-normal text-[1.15em]">Comments</span>
                  </h2>
                  <p className="text-xs text-[#6A737A] mt-0.5">
                    Click any word to read real participant comments mentioning it
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 p-1 bg-[#F2F3F0] rounded-full shrink-0">
                <button
                  type="button"
                  onClick={() => setIncludeHashtags(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer transition-colors ${
                    includeHashtags ? 'bg-[#121619] text-white' : 'text-[#4B555C] hover:text-[#121619]'
                  }`}
                >
                  Include #tags
                </button>
                <button
                  type="button"
                  onClick={() => setIncludeHashtags(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer transition-colors ${
                    !includeHashtags ? 'bg-[#121619] text-white' : 'text-[#4B555C] hover:text-[#121619]'
                  }`}
                >
                  Words only
                </button>
              </div>
            </div>

            {visibleWords.length === 0 ? (
              <p className="text-sm text-[#6A737A]">No comment text captured yet.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {visibleWords.map((item) => {
                  const ratio = item.count / maxWordCount;
                  const sizeClass =
                    ratio >= 0.72
                      ? 'text-[17px] px-4 py-2 font-semibold'
                      : ratio >= 0.42
                      ? 'text-[14.5px] px-3.5 py-1.5 font-medium'
                      : 'text-[12.5px] px-3 py-1 font-normal';
                  const isActive = selectedWord === item.word;
                  return (
                    <button
                      key={item.word}
                      type="button"
                      onClick={() => setSelectedWord(isActive ? null : item.word)}
                      className={`inline-flex items-center gap-1.5 rounded-full border transition-colors cursor-pointer ${sizeClass} ${
                        isActive
                          ? 'bg-[#121619] text-white border-[#121619]'
                          : ratio >= 0.65
                          ? 'bg-[#EFF3F5] text-[#1E4652] border-[#D5E0E3] hover:bg-[#E3ECEF]'
                          : 'bg-[#F7F8F5] text-[#121619] border-[#E4E6E1] hover:bg-[#ECEEE9]'
                      }`}
                    >
                      <span>{item.word}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          isActive ? 'text-white/75' : 'text-[#6A737A]'
                        }`}
                      >
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeWordItem && (
              <div className="mt-2 p-4 rounded-2xl bg-[#F7F8F5] border border-[#E4E6E1] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-[#121619]">
                    Comments mentioning{' '}
                    <span className="font-mono text-[#1E4652]">“{activeWordItem.word}”</span> (
                    {activeWordItem.count} total)
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedWord(null)}
                    className="text-xs text-[#6A737A] hover:text-[#121619] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-2">
                  {activeWordItem.sampleComments.map((quote, idx) => (
                    <p
                      key={idx}
                      className="text-[13px] text-[#4B555C] leading-relaxed pl-3 border-l-2 border-[#1E4652]/40"
                    >
                      “{quote}”
                    </p>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* One-Click Audience Cohort Export for Ads */}
          <section className="editorial-card p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Megaphone className="w-4.5 h-4.5 text-[#1E4652] mt-0.5 shrink-0" />
                <div>
                  <h2 className="font-display text-base font-semibold text-[#121619]">
                    Export Audience Cohorts for Ads
                  </h2>
                  <p className="text-xs text-[#6A737A] mt-0.5">
                    Build customer-match CSV segments for Meta, TikTok, or Google Ads directly from
                    live entries.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={matchingCohort.length === 0}
                onClick={() =>
                  exportCohortForAds(
                    matchingCohort,
                    campaign.title,
                    `${cohort.channel}-${cohort.motivation}`
                  )
                }
                className="inline-flex items-center gap-2 px-4.5 py-2 text-[13px] font-medium text-white bg-[#1E4652] rounded-full hover:bg-[#163741] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export {matchingCohort.length} in Cohort
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#6A737A] mr-1">Quick presets:</span>
              <button
                type="button"
                onClick={() =>
                  exportCohortForAds(
                    entries.filter((e) => e.channel === 'form' && e.email),
                    campaign.title,
                    'web-form-leads'
                  )
                }
                className="px-3.5 py-1.5 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer transition-colors"
              >
                Web Form Email Leads ({entries.filter((e) => e.channel === 'form' && e.email).length})
              </button>
              <button
                type="button"
                onClick={() =>
                  exportCohortForAds(
                    entries.filter((e) => e.sentiment === 'excited' || e.sentiment === 'positive'),
                    campaign.title,
                    'high-sentiment-advocates'
                  )
                }
                className="px-3.5 py-1.5 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer transition-colors"
              >
                Excited Advocates (
                {
                  entries.filter((e) => e.sentiment === 'excited' || e.sentiment === 'positive')
                    .length
                }
                )
              </button>
              <button
                type="button"
                onClick={() =>
                  exportCohortForAds(
                    entries.filter(
                      (e) =>
                        e.motivation === 'Early Adopter' || e.motivation === 'Brand Enthusiast'
                    ),
                    campaign.title,
                    'brand-loyalists'
                  )
                }
                className="px-3.5 py-1.5 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer transition-colors"
              >
                Early Adopters &amp; Loyalists (
                {
                  entries.filter(
                    (e) => e.motivation === 'Early Adopter' || e.motivation === 'Brand Enthusiast'
                  ).length
                }
                )
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-3 border-t border-[#ECEDE9]">
              <select
                value={cohort.channel}
                onChange={(e) =>
                  setCohort((c) => ({
                    ...c,
                    channel: e.target.value as CohortFilterCriteria['channel'],
                  }))
                }
                className="px-3 py-2 text-xs border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
              >
                <option value="all">All Channels</option>
                <option value="form">Web Form (Email)</option>
                <option value="social">Social Handles</option>
              </select>
              <select
                value={cohort.motivation}
                onChange={(e) => setCohort((c) => ({ ...c, motivation: e.target.value }))}
                className="px-3 py-2 text-xs border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
              >
                <option value="all">All Motivations</option>
                {MOTIVATIONS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={cohort.region}
                onChange={(e) => setCohort((c) => ({ ...c, region: e.target.value }))}
                className="px-3 py-2 text-xs border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
              >
                <option value="all">All Regions</option>
                {REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <select
                value={cohort.ageGroup}
                onChange={(e) => setCohort((c) => ({ ...c, ageGroup: e.target.value }))}
                className="px-3 py-2 text-xs border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
              >
                <option value="all">All Ages</option>
                {AGE_GROUPS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
              <select
                value={cohort.sentiment}
                onChange={(e) => setCohort((c) => ({ ...c, sentiment: e.target.value }))}
                className="px-3 py-2 text-xs border border-[#E4E6E1] rounded-xl bg-[#FAFAF8]"
              >
                <option value="all">Any Sentiment</option>
                <option value="excited">Excited</option>
                <option value="positive">Positive</option>
                <option value="curious">Curious</option>
                <option value="neutral">Neutral</option>
              </select>
            </div>
          </section>

          {/* Demographics & Affinity Section */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#E4E6E1] pb-3">
              <div>
                <h2 className="font-display text-xl font-medium tracking-[-0.015em] text-[#121619]">
                  Demographic &amp;{' '}
                  <span className="font-editorial italic text-[1.12em]">Affinity</span> Profile
                </h2>
                <p className="text-xs text-[#6A737A] mt-0.5">
                  Age brackets, geographic distribution, self-reported identity, and lifestyle interests
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="editorial-card p-6">
                <h3 className="text-sm font-semibold text-[#121619] mb-4">Age Groups</h3>
                <div className="h-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.ageBreakdown}
                      margin={{ top: 4, right: 4, left: -24, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#ECEDE9" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#6A737A', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: '#6A737A', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E4E6E1',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" name="Participants" radius={[6, 6, 0, 0]}>
                        {analytics.ageBreakdown.map((entry) => (
                          <Cell
                            key={entry.label}
                            fill={
                              entry.label === peakKnownAge
                                ? '#1E4652'
                                : entry.label === 'unspecified'
                                ? '#B8BEC0'
                                : '#6C82B5'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="editorial-card p-6">
                <h3 className="text-sm font-semibold text-[#121619] mb-4">Geographic Regions</h3>
                <div className="space-y-3">
                  {analytics.regionBreakdown.map((item, idx) => (
                    <div key={item.label} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#121619] truncate pr-2">{item.label}</span>
                        <span className="font-mono text-xs text-[#6A737A] tabular-nums shrink-0">
                          {item.count} · {item.pct}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#F2F3F0] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(item.pct, 4)}%`,
                            backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="editorial-card p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#121619] mb-4">Identity Breakdown</h3>
                  <div className="space-y-3">
                    {analytics.genderBreakdown.map((item) => (
                      <div
                        key={item.label}
                        className="flex items-center justify-between text-sm pb-2 border-b border-[#ECEDE9] last:border-b-0"
                      >
                        <span className="text-[#121619]">{item.label}</span>
                        <span className="font-mono text-xs text-[#121619] tabular-nums">
                          {item.count} <span className="text-[#6A737A]">({item.pct}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[11.5px] text-[#6A737A] mt-4 pt-3 border-t border-[#ECEDE9]">
                  Social-only imports default to unspecified until enriched via form entry.
                </p>
              </div>

              <div className="editorial-card p-6">
                <h3 className="text-sm font-semibold text-[#121619] mb-4">Top Affinity Interests</h3>
                <div className="divide-y divide-[#ECEDE9]">
                  {analytics.interestBreakdown.map((item) => (
                    <div
                      key={item.label}
                      className="py-2.5 flex items-center justify-between text-sm"
                    >
                      <span className="text-[#121619] truncate pr-2">{item.label}</span>
                      <span className="font-mono text-xs text-[#4B555C] tabular-nums shrink-0">
                        {item.pct}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Custom Form Responses Section */}
          {customFieldSummaries.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between border-b border-[#E4E6E1] pb-3">
                <div>
                  <h2 className="font-display text-xl font-medium tracking-[-0.015em] text-[#121619]">
                    Custom Form{' '}
                    <span className="font-editorial italic text-[1.12em]">Responses</span>
                  </h2>
                  <p className="text-xs text-[#6A737A] mt-0.5">
                    Zero-party insights captured from your on-site entry questions
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {customFieldSummaries.map((field) => (
                  <div key={field.fieldId} className="editorial-card p-6 flex flex-col">
                    <h3 className="text-sm font-semibold text-[#121619]">{field.label}</h3>
                    <p className="text-xs text-[#6A737A] mt-0.5 mb-4 tabular-nums">
                      {field.responseCount} responses recorded
                    </p>
                    {field.breakdown.length === 0 ? (
                      <p className="text-xs text-[#848C92]">No responses yet.</p>
                    ) : (
                      <div className="space-y-3 mt-auto">
                        {field.breakdown.map((item, idx) => (
                          <div key={item.label} className="space-y-1">
                            <div className="flex justify-between text-sm">
                              <span className="text-[#121619] truncate pr-2">{item.label}</span>
                              <span className="font-mono text-xs text-[#6A737A] tabular-nums shrink-0">
                                {item.count} ({item.pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 w-full bg-[#F2F3F0] rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(item.pct, 4)}%`,
                                  backgroundColor: idx === 0 ? '#1E4652' : '#6C82B5',
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent Activity & Winner Log */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 editorial-card overflow-hidden">
              <div className="px-6 py-4 border-b border-[#ECEDE9] flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#121619]">
                  Recent Entries
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('entries')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4652] hover:text-[#121619] cursor-pointer"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#ECEDE9] text-xs font-medium text-[#6A737A]">
                      <th className="px-6 py-3">Participant</th>
                      <th className="px-4 py-3">Source</th>
                      <th className="px-4 py-3">Motivation</th>
                      <th className="px-6 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEDE9]">
                    {entries.slice(0, 6).map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#F7F7F5] transition-colors">
                        <td className="px-6 py-3">
                          <p className="font-medium text-[#121619]">{entry.displayName}</p>
                          <p className="text-xs text-[#6A737A] font-mono truncate max-w-[200px]">
                            {entry.handle || entry.email || '—'}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B555C] whitespace-nowrap">
                          {getPlatformLabel(entry.platform)}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B555C] whitespace-nowrap">
                          {entry.motivation}
                        </td>
                        <td className="px-6 py-3 text-xs text-right whitespace-nowrap font-medium">
                          {entry.isWinner ? (
                            <span className="text-[#1E4652]">Winner</span>
                          ) : entry.qualified ? (
                            <span className="text-emerald-700">Qualified</span>
                          ) : (
                            <span className="text-amber-700">Needs review</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-4 editorial-card p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-semibold text-[#121619]">Winner Log</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('studio')}
                  className="text-xs font-medium text-[#1E4652] hover:text-[#121619] cursor-pointer"
                >
                  Open studio
                </button>
              </div>
              {draws.length === 0 ? (
                <p className="text-sm text-[#6A737A] leading-relaxed">
                  No draws recorded yet. Head to Selection Studio to run your first spin wheel,
                  ballot box pick, or scratch card reveal.
                </p>
              ) : (
                <div className="divide-y divide-[#ECEDE9]">
                  {draws.slice(0, 5).map((draw) => (
                    <div key={draw.id} className="py-3 first:pt-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-sm font-medium text-[#121619] truncate">
                          {draw.winnerName}
                          {draw.drawRole === 'backup' && (
                            <span className="text-[11px] font-normal text-amber-700 ml-1.5">
                              Backup
                            </span>
                          )}
                        </p>
                        <span className="font-mono text-[11px] text-[#6A737A] shrink-0">
                          {draw.verificationCode}
                        </span>
                      </div>
                      <p className="text-xs text-[#6A737A] mt-0.5">
                        {draw.templateUsed} · {getPlatformLabel(draw.winnerPlatform)} · Pool of{' '}
                        {draw.poolSize}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
