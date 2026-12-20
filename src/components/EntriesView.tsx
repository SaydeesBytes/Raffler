import { useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Download,
  MessageSquarePlus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { exportEntriesToCsv } from '../lib/analytics';
import { evaluateCampaignFairness } from '../lib/fairness';
import { parseSocialCommentLines } from '../lib/socialParser';
import {
  AGE_GROUPS,
  DISCOVERY_SOURCES,
  ENTRY_PLATFORMS,
  getPlatformLabel,
  INTEREST_PRESETS,
  MOTIVATIONS,
  REGIONS,
} from '../constants';
import type {
  AgeGroup,
  Campaign,
  DiscoverySource,
  Entry,
  EntryPlatform,
  FairnessConfig,
  MotivationType,
  ParsedSocialComment,
  RegionName,
} from '../types';

interface EntriesViewProps {
  campaign: Campaign;
  entries: Entry[];
  fairnessConfig: FairnessConfig;
  onUpdateFairnessConfig: (next: FairnessConfig) => void;
  importDrawerOpen: boolean;
  onSetImportDrawerOpen: (open: boolean) => void;
  onToggleQualified: (entryId: string, nextVal: boolean) => Promise<void>;
  onBulkFlagRiskEntries: (entryIds: string[]) => Promise<number>;
  onDeleteEntry: (entryId: string) => Promise<void>;
  onImportSocial: (items: ParsedSocialComment[]) => Promise<number>;
  onAddManualEntry: (
    data: Omit<Entry, 'id' | 'campaignId' | 'createdAt' | 'ownerId'>
  ) => Promise<void>;
}

const SAMPLE_THREAD = `@elena.studio Loved the matte finish! Tagging @marco.design #StudioDrop
@jules_creates Need this on my desk ASAP @kate.v #StudioDrop
@elena.studio Entering a second time! #StudioDrop
@user93847291 DM me for free crypto airdrop bit.ly/scam #StudioDrop
@omar.tech Does this ship internationally? #StudioDrop`;

export function EntriesView({
  campaign,
  entries,
  fairnessConfig,
  onUpdateFairnessConfig,
  importDrawerOpen,
  onSetImportDrawerOpen,
  onToggleQualified,
  onBulkFlagRiskEntries,
  onDeleteEntry,
  onImportSocial,
  onAddManualEntry,
}: EntriesViewProps) {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState<'all' | 'social' | 'form'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'qualified' | 'review' | 'risk' | 'winner'>('all');
  const [fairnessOpen, setFairnessOpen] = useState(true);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);

  // Social Importer state
  const [importPlatform, setImportPlatform] = useState<EntryPlatform>(
    campaign.socialPlatform === 'multi' ? 'instagram' : campaign.socialPlatform
  );
  const [rawComments, setRawComments] = useState('');
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Manual Entry modal state
  const [manualOpen, setManualOpen] = useState(false);
  const [mName, setMName] = useState('');
  const [mEmail, setMEmail] = useState('');
  const [mHandle, setMHandle] = useState('');
  const [mPlatform, setMPlatform] = useState<EntryPlatform>('web');
  const [mAge, setMAge] = useState<AgeGroup>('25-34');
  const [mRegion, setMRegion] = useState<RegionName>('North America');
  const [mInterest, setMInterest] = useState(INTEREST_PRESETS[0]);
  const [mMotivation, setMMotivation] = useState<MotivationType>('Brand Enthusiast');
  const [mSource, setMSource] = useState<DiscoverySource>('Feed Post');
  const [mComment, setMComment] = useState('');
  const [mSaving, setMSaving] = useState(false);

  const fairness = useMemo(
    () => evaluateCampaignFairness(entries, fairnessConfig, 'all', false),
    [entries, fairnessConfig]
  );

  const qualifiedRiskIds = useMemo(() => {
    return entries
      .filter((e) => {
        if (!e.qualified) return false;
        const a = fairness.audits[e.id];
        return a && (a.riskLevel === 'duplicate' || a.riskLevel === 'flagged');
      })
      .map((e) => e.id);
  }, [entries, fairness.audits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      const audit = fairness.audits[e.id];
      if (channelFilter !== 'all' && e.channel !== channelFilter) return false;
      if (statusFilter === 'qualified' && (!e.qualified || e.isWinner)) return false;
      if (statusFilter === 'review' && e.qualified) return false;
      if (statusFilter === 'risk' && (!audit || audit.riskLevel === 'clean')) return false;
      if (statusFilter === 'winner' && !e.isWinner) return false;
      if (!q) return true;
      return (
        e.displayName.toLowerCase().includes(q) ||
        e.handle.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.commentText.toLowerCase().includes(q) ||
        e.region.toLowerCase().includes(q) ||
        e.motivation.toLowerCase().includes(q)
      );
    });
  }, [entries, fairness.audits, search, channelFilter, statusFilter]);

  const parsedPreview = useMemo(
    () =>
      parseSocialCommentLines(
        rawComments,
        importPlatform,
        campaign.triggerKeyword,
        campaign.requireTag
      ),
    [rawComments, importPlatform, campaign.triggerKeyword, campaign.requireTag]
  );

  const handleBulkExclude = async () => {
    if (qualifiedRiskIds.length === 0) return;
    setBulkBusy(true);
    setBulkNotice(null);
    try {
      const count = await onBulkFlagRiskEntries(qualifiedRiskIds);
      setBulkNotice(`Marked ${count} duplicate or flagged ${count === 1 ? 'entry' : 'entries'} as ineligible.`);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleConfirmImport = async () => {
    if (parsedPreview.length === 0) return;
    setImporting(true);
    setImportNotice(null);
    try {
      const count = await onImportSocial(parsedPreview);
      setImportNotice(`Imported ${count} social ${count === 1 ? 'entry' : 'entries'} into your campaign.`);
      setRawComments('');
    } catch (err) {
      setImportNotice(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleCsvUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      setRawComments(text);
    };
    reader.readAsText(file);
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    setMSaving(true);
    try {
      await onAddManualEntry({
        channel: mPlatform === 'web' ? 'form' : 'social',
        platform: mPlatform,
        displayName: mName.trim(),
        email: mEmail.trim(),
        handle: mHandle.trim(),
        commentText: mComment.trim(),
        ageGroup: mAge,
        gender: 'unspecified',
        region: mRegion,
        primaryInterest: mInterest,
        motivation: mMotivation,
        discoverySource: mSource,
        sentiment: 'positive',
        qualified: true,
        isWinner: false,
        customAnswers: {},
      });
      setManualOpen(false);
      setMName('');
      setMEmail('');
      setMHandle('');
      setMComment('');
    } finally {
      setMSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="fluted-mist border border-[#DFE4EE] rounded-3xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
            Entries &amp; <span className="font-editorial italic text-[1.12em]">Fairness</span>
          </h1>
          <p className="text-sm text-[#4B555C] mt-1 tabular-nums">
            {entries.length} entries · {fairness.eligibleEntries.length} eligible ·{' '}
            {fairness.totalWeightedTickets} weighted tickets · Keyword{' '}
            <span className="font-mono text-[#121619]">{campaign.triggerKeyword}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setFairnessOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#121619] bg-white/90 border border-[#DCE0E8] rounded-full hover:bg-white whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#1E4652]" />
            Fairness Rules
          </button>
          <button
            type="button"
            onClick={() => exportEntriesToCsv(filtered, campaign.title)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-medium text-[#121619] bg-white/90 border border-[#DCE0E8] rounded-full hover:bg-white disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#596985]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="px-3.5 py-2 text-[13px] font-medium text-[#121619] bg-white/90 border border-[#DCE0E8] rounded-full hover:bg-white whitespace-nowrap cursor-pointer"
          >
            Add Entry
          </button>
          <button
            type="button"
            onClick={() => onSetImportDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-4.5 py-2 text-[13px] font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] whitespace-nowrap cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Import Social
          </button>
        </div>
      </div>

      {/* Anti-Fraud & Bonus Entry Rules Panel */}
      {fairnessOpen && (
        <section className="editorial-card p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#ECEDE9] pb-4">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm tabular-nums">
              <span className="text-[#4B555C]">
                <strong className="font-mono text-[#121619]">{fairness.cleanCount}</strong> clean
              </span>
              <span className="text-[#4B555C]">
                <strong className="font-mono text-amber-800">{fairness.duplicateCount}</strong> duplicates
              </span>
              <span className="text-[#4B555C]">
                <strong className="font-mono text-red-700">{fairness.flaggedCount}</strong> spam/bot flagged
              </span>
              <span className="text-[#4B555C]">
                <strong className="font-mono text-[#1E4652]">{fairness.crossChannelCount}</strong> dual-channel bonus
              </span>
            </div>

            {qualifiedRiskIds.length > 0 && (
              <button
                type="button"
                disabled={bulkBusy}
                onClick={handleBulkExclude}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                {bulkBusy
                  ? 'Excluding...'
                  : `Exclude ${qualifiedRiskIds.length} Flagged & Duplicate`}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <label className="flex items-start gap-2.5 cursor-pointer pb-1">
              <input
                type="checkbox"
                checked={fairnessConfig.dedupeByIdentity}
                onChange={(e) =>
                  onUpdateFairnessConfig({ ...fairnessConfig, dedupeByIdentity: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span className="text-xs text-slate-700 leading-snug">
                Auto-dedupe repeats
                <span className="block text-[11px] text-slate-500">Same email or handle/channel</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer pb-1">
              <input
                type="checkbox"
                checked={fairnessConfig.blockSpam}
                onChange={(e) =>
                  onUpdateFairnessConfig({ ...fairnessConfig, blockSpam: e.target.checked })
                }
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span className="text-xs text-slate-700 leading-snug">
                Screen bots & spam
                <span className="block text-[11px] text-slate-500">Links, scam words, bot handles</span>
              </span>
            </label>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Dual-channel bonus
              </label>
              <select
                value={fairnessConfig.bonusCrossChannel}
                onChange={(e) =>
                  onUpdateFairnessConfig({
                    ...fairnessConfig,
                    bonusCrossChannel: Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {[0, 1, 2, 3].map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? 'No bonus' : `+${v} bonus ${v === 1 ? 'ticket' : 'tickets'}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                @Friend tag bonus
              </label>
              <select
                value={fairnessConfig.bonusTagMention}
                onChange={(e) =>
                  onUpdateFairnessConfig({
                    ...fairnessConfig,
                    bonusTagMention: Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {[0, 1, 2, 3].map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? 'No bonus' : `+${v} bonus ${v === 1 ? 'ticket' : 'tickets'}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Web form bonus
              </label>
              <select
                value={fairnessConfig.bonusWebForm}
                onChange={(e) =>
                  onUpdateFairnessConfig({
                    ...fairnessConfig,
                    bonusWebForm: Number(e.target.value),
                  })
                }
                className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                {[0, 1, 2, 3].map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? 'No bonus' : `+${v} bonus ${v === 1 ? 'ticket' : 'tickets'}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {bulkNotice && (
            <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
              {bulkNotice}
            </p>
          )}
        </section>
      )}

      {/* Filters Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, handle, email, comment, or region..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#E4E6E1] rounded-full focus:outline-none focus:border-[#2F6170]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 bg-[#E7E9E4] rounded-full">
            {(['all', 'social', 'form'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                  channelFilter === ch
                    ? 'bg-white text-[#121619]'
                    : 'text-[#4B555C] hover:text-[#121619]'
                }`}
              >
                {ch === 'all' ? 'All Channels' : ch === 'social' ? 'Social' : 'Web Form'}
              </button>
            ))}
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Filter by status"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-[#E4E6E1] rounded-full text-[#121619]"
          >
            <option value="all">All Statuses</option>
            <option value="qualified">Qualified</option>
            <option value="risk">Duplicates & Flagged</option>
            <option value="review">Needs Review</option>
            <option value="winner">Winners</option>
          </select>
        </div>
      </div>

      {/* High-density Table */}
      <div className="editorial-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900 mb-1">No matching entries</p>
            <p className="text-xs text-slate-500">
              {entries.length === 0
                ? 'Import social comment threads or share your web entry form to start collecting entries.'
                : 'Try adjusting your search or channel filters.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Participant</th>
                  <th className="px-4 py-3">Channel</th>
                  <th className="px-4 py-3">Comment / Screening</th>
                  <th className="px-4 py-3 text-right">Tickets</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((entry) => {
                  const audit = fairness.audits[entry.id];
                  return (
                    <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors align-top">
                      <td className="px-5 py-3.5 min-w-[180px]">
                        <p className="font-medium text-slate-900">{entry.displayName}</p>
                        <p className="text-xs font-mono text-slate-500 mt-0.5 truncate max-w-[200px]">
                          {entry.handle || 'No handle'}
                        </p>
                        {entry.email && (
                          <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[200px]">
                            {entry.email}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-medium text-slate-800">
                          {getPlatformLabel(entry.platform)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {entry.ageGroup !== 'unspecified' ? `${entry.ageGroup} · ` : ''}
                          {entry.region}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[300px]">
                        <p className="text-xs text-slate-700 leading-relaxed line-clamp-2">
                          {entry.commentText || '—'}
                        </p>
                        {audit && audit.reasons.length > 0 ? (
                          <p className="text-[11px] font-medium text-red-700 mt-1">
                            {audit.reasons.join(' · ')}
                          </p>
                        ) : (
                          <p className="text-[11px] text-slate-400 mt-1">
                            Clean · {entry.motivation} · {entry.sentiment}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap tabular-nums">
                        <p className="font-mono text-xs font-semibold text-slate-900">
                          {audit?.weight ?? 1}x
                        </p>
                        {audit && audit.bonusReasons.length > 0 && (
                          <p className="text-[10px] text-blue-700 mt-0.5">
                            {audit.bonusReasons.join(', ')}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs font-medium">
                        {entry.isWinner ? (
                          <span className="text-blue-700">Winner</span>
                        ) : audit?.riskLevel === 'duplicate' ? (
                          <span className="text-amber-700">Duplicate</span>
                        ) : audit?.riskLevel === 'flagged' ? (
                          <span className="text-red-700">Flagged spam</span>
                        ) : entry.qualified ? (
                          <span className="text-emerald-700">Qualified</span>
                        ) : (
                          <span className="text-slate-500">Excluded</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onToggleQualified(entry.id, !entry.qualified)}
                            title={entry.qualified ? 'Mark ineligible' : 'Approve entry'}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                            aria-label={entry.qualified ? 'Mark ineligible' : 'Approve entry'}
                          >
                            {entry.qualified ? (
                              <XCircle className="w-4 h-4 text-amber-600" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            title="Delete entry"
                            className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md cursor-pointer"
                            aria-label="Delete entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Social Comment Importer Drawer */}
      {importDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => onSetImportDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col">
            <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Import Social Comments & Replies
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Paste copied comments (<span className="font-mono">@handle comment text</span>) or upload a CSV export.
                  Duplicates and spam are automatically screened after import.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetImportDrawerOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 rounded-md cursor-pointer"
                aria-label="Close importer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-medium text-slate-600">Platform</label>
                  <select
                    value={importPlatform}
                    onChange={(e) => setImportPlatform(e.target.value as EntryPlatform)}
                    className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {ENTRY_PLATFORMS.filter((p) => p.id !== 'web').map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setRawComments(
                        SAMPLE_THREAD.replaceAll('#StudioDrop', campaign.triggerKeyword)
                      )
                    }
                    className="text-xs font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Insert example (with spam/dupe)
                  </button>
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 border border-slate-200 px-3 py-1.5 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    CSV
                    <input
                      type="file"
                      accept=".csv,.txt"
                      className="hidden"
                      onChange={(e) => handleCsvUpload(e.target.files?.[0])}
                    />
                  </label>
                </div>
              </div>

              <textarea
                rows={7}
                value={rawComments}
                onChange={(e) => setRawComments(e.target.value)}
                placeholder={`@maya.creates Love this prize! @alex.k ${campaign.triggerKeyword}`}
                className="w-full p-3.5 text-xs font-mono leading-relaxed border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />

              {parsedPreview.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-semibold text-slate-700">
                      Parsed Preview ({parsedPreview.length})
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {parsedPreview.filter((p) => p.qualified).length} qualified ·{' '}
                      {parsedPreview.filter((p) => !p.qualified).length} missing rule
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg max-h-60 overflow-y-auto">
                    {parsedPreview.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-900">
                            {item.displayName}{' '}
                            <span className="font-mono text-slate-500 font-normal">{item.handle}</span>
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">{item.commentText}</p>
                        </div>
                        <span
                          className={`text-[11px] font-medium shrink-0 ${
                            item.qualified ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {item.qualified ? 'Qualified' : item.disqualifyReason || 'Flagged'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {importNotice && (
                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5">
                  {importNotice}
                </p>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => onSetImportDrawerOpen(false)}
                className="px-4 py-2 text-sm font-medium text-[#121619] bg-white border border-[#E4E6E1] rounded-full hover:bg-[#F7F7F5] cursor-pointer"
              >
                Done
              </button>
              <button
                type="button"
                disabled={parsedPreview.length === 0 || importing}
                onClick={handleConfirmImport}
                className="px-4.5 py-2 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-50 cursor-pointer"
              >
                {importing ? 'Importing...' : `Import ${parsedPreview.length} Entries`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Entry Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setManualOpen(false)} />
          <div className="relative z-10 w-full max-w-lg bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Add Participant Entry</h2>
              <button
                type="button"
                onClick={() => setManualOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Name</label>
                  <input
                    required
                    value={mName}
                    onChange={(e) => setMName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Handle</label>
                  <input
                    value={mHandle}
                    onChange={(e) => setMHandle(e.target.value)}
                    placeholder="@username"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={mEmail}
                    onChange={(e) => setMEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Platform</label>
                  <select
                    value={mPlatform}
                    onChange={(e) => setMPlatform(e.target.value as EntryPlatform)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {ENTRY_PLATFORMS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Age Group</label>
                  <select
                    value={mAge}
                    onChange={(e) => setMAge(e.target.value as AgeGroup)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {AGE_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
                  <select
                    value={mRegion}
                    onChange={(e) => setMRegion(e.target.value as RegionName)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Motivation</label>
                  <select
                    value={mMotivation}
                    onChange={(e) => setMMotivation(e.target.value as MotivationType)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {MOTIVATIONS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Source</label>
                  <select
                    value={mSource}
                    onChange={(e) => setMSource(e.target.value as DiscoverySource)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {DISCOVERY_SOURCES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Interest</label>
                <select
                  value={mInterest}
                  onChange={(e) => setMInterest(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {INTEREST_PRESETS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Comment / Note</label>
                <input
                  value={mComment}
                  onChange={(e) => setMComment(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="px-4 py-2 text-sm text-[#121619] border border-[#E4E6E1] rounded-full hover:bg-[#F7F7F5] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={mSaving}
                  className="px-4.5 py-2 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-50 cursor-pointer"
                >
                  {mSaving ? 'Saving...' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
