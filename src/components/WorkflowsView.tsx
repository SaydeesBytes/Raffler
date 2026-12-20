import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ClipboardList,
  Download,
  Gift,
  Plus,
  Sparkles,
  Star,
  Target,
  UserCheck,
} from 'lucide-react';
import {
  CREATOR_TIERS,
  getPlatformLabel,
  RESEARCH_FIELD_PACKS,
  SCOUTING_STATUSES,
  WORKFLOW_PLAYBOOKS,
  type WorkflowPlaybook,
} from '../constants';
import type {
  Campaign,
  CreatorTier,
  CustomFieldDef,
  Entry,
  ScoutingStatus,
  WorkspaceView,
} from '../types';

interface WorkflowsViewProps {
  activeCampaign: Campaign | null;
  entries: Entry[];
  onLaunchPlaybook: (playbook: WorkflowPlaybook) => Promise<void>;
  onAppendFields: (fields: CustomFieldDef[]) => Promise<void>;
  onUpdateScouting: (
    entryId: string,
    tier: CreatorTier,
    status: ScoutingStatus,
    score: number
  ) => Promise<void>;
  onNavigate: (view: WorkspaceView) => void;
}

const PLAYBOOK_ICONS = {
  giveaway: Gift,
  creators: UserCheck,
  survey: ClipboardList,
  leads: Target,
};

function exportCreatorRosterCsv(entries: Entry[], campaignTitle: string) {
  const headers = [
    'Name',
    'Handle',
    'Platform',
    'Email',
    'Creator Tier',
    'Shortlist Status',
    'Fit Score',
    'Region',
    'Interest',
    'Comment / Pitch',
  ];
  const escape = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = entries.map((e) => [
    e.displayName,
    e.handle,
    e.platform,
    e.email,
    e.scoutingTier || 'none',
    e.scoutingStatus || 'new',
    e.scoutingScore ?? 0,
    e.region,
    e.primaryInterest,
    e.commentText,
  ]);
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = campaignTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'creators';
  link.href = url;
  link.download = `${slug}-scouting-roster.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function WorkflowsView({
  activeCampaign,
  entries,
  onLaunchPlaybook,
  onAppendFields,
  onUpdateScouting,
  onNavigate,
}: WorkflowsViewProps) {
  const [launchingId, setLaunchingId] = useState<string | null>(null);
  const [appendedPackId, setAppendedPackId] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredRoster = useMemo(() => {
    return entries.filter((e) => {
      const tier = e.scoutingTier || 'none';
      const status = e.scoutingStatus || 'new';
      if (tierFilter !== 'all' && tier !== tierFilter) return false;
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      return true;
    });
  }, [entries, tierFilter, statusFilter]);

  const tierSummary = useMemo(() => {
    const counts = { ugc: 0, nano: 0, micro: 0, mid: 0, macro: 0, shortlisted: 0 };
    for (const e of entries) {
      if (e.scoutingTier === 'ugc') counts.ugc += 1;
      if (e.scoutingTier === 'nano') counts.nano += 1;
      if (e.scoutingTier === 'micro') counts.micro += 1;
      if (e.scoutingTier === 'mid') counts.mid += 1;
      if (e.scoutingTier === 'macro') counts.macro += 1;
      if (e.scoutingStatus === 'shortlisted' || e.scoutingStatus === 'contacted' || e.scoutingStatus === 'approved') {
        counts.shortlisted += 1;
      }
    }
    return counts;
  }, [entries]);

  const handleLaunch = async (pb: WorkflowPlaybook) => {
    setLaunchingId(pb.id);
    try {
      await onLaunchPlaybook(pb);
    } finally {
      setLaunchingId(null);
    }
  };

  const handleAppendPack = async (packId: string, fields: CustomFieldDef[]) => {
    if (!activeCampaign) return;
    await onAppendFields(fields);
    setAppendedPackId(packId);
    window.setTimeout(() => setAppendedPackId(null), 2200);
  };

  return (
    <div className="space-y-7">
      <div className="fluted-teal-soft border border-[#DAE3E5] rounded-3xl px-6 sm:px-8 py-6">
        <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
          Dedicated <span className="font-editorial italic text-[1.12em]">Workflows</span>
        </h1>
        <p className="text-sm text-[#4B555C] mt-1.5 max-w-2xl">
          Launch purpose-built campaigns for giveaways, creator &amp; UGC scouting, zero-party
          surveys, or qualified lead generation.
        </p>
      </div>

      {/* Playbook Launcher */}
      <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {WORKFLOW_PLAYBOOKS.map((pb) => {
          const Icon = PLAYBOOK_ICONS[pb.id];
          return (
            <div
              key={pb.id}
              className="editorial-card p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="w-8 h-8 rounded-full bg-[#F2F6F7] border border-[#DCE5E7] inline-flex items-center justify-center">
                    <Icon className="w-4 h-4 text-[#1E4652]" />
                  </span>
                  <span className="text-[11px] font-medium text-[#6A737A]">{pb.tagline}</span>
                </div>
                <h2 className="font-display text-[15px] font-semibold text-[#121619]">
                  {pb.label}
                </h2>
                <p className="text-xs text-[#4B555C] mt-1.5 leading-relaxed">{pb.description}</p>
                <p className="text-[11px] text-[#6A737A] mt-3">
                  Pre-fills {pb.customFields.length} custom fields · {pb.defaultKeyword}
                </p>
              </div>
              <button
                type="button"
                disabled={launchingId === pb.id}
                onClick={() => handleLaunch(pb)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] disabled:opacity-60 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {launchingId === pb.id ? 'Creating...' : 'Launch Playbook'}
              </button>
            </div>
          );
        })}
      </section>

      {/* One-Click Research & Vetting Question Packs */}
      {activeCampaign && (
        <section className="editorial-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-[#121619]">
                Add Research &amp; Vetting Packs to &ldquo;{activeCampaign.title}&rdquo;
              </h2>
              <p className="text-xs text-[#6A737A] mt-0.5">
                Current form uses {activeCampaign.customFields.length}/8 custom fields.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('forms')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1E4652] hover:text-[#121619] cursor-pointer"
            >
              Open Form Builder <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {RESEARCH_FIELD_PACKS.map((pack) => {
              const remaining = Math.max(0, 8 - activeCampaign.customFields.length);
              const disabled = remaining === 0;
              return (
                <div
                  key={pack.id}
                  className="border border-[#E4E6E1] bg-[#FAFAF8] rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#121619]">{pack.label}</p>
                    <p className="text-xs text-[#6A737A] mt-0.5">{pack.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleAppendPack(pack.id, pack.fields)}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-medium text-[#121619] bg-white border border-[#E4E6E1] hover:bg-[#F2F3F0] rounded-full disabled:opacity-40 shrink-0 cursor-pointer transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {appendedPackId === pack.id ? 'Added' : 'Add'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Creator & UGC Scouting Pipeline */}
      {activeCampaign && (
        <section className="editorial-card overflow-hidden">
          <div className="p-6 border-b border-[#ECEDE9] space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#121619]">
                  Creator, UGC &amp; Lead Scouting Pipeline
                </h2>
                <p className="text-xs text-[#6A737A] mt-0.5">
                  Classify participants by creator tier (nano, micro, mid, macro, UGC), score fit,
                  and export outreach rosters for partnerships.
                </p>
              </div>
              <button
                type="button"
                disabled={filteredRoster.length === 0}
                onClick={() => exportCreatorRosterCsv(filteredRoster, activeCampaign.title)}
                className="inline-flex items-center gap-2 px-4.5 py-2 text-[13px] font-medium text-white bg-[#1E4652] rounded-full hover:bg-[#163741] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export {filteredRoster.length} Roster CSV
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 pt-2">
              <div className="p-3 bg-[#F6F7F4] rounded-xl">
                <p className="text-[11px] text-[#6A737A]">UGC</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.ugc}
                </p>
              </div>
              <div className="p-3 bg-[#F6F7F4] rounded-xl">
                <p className="text-[11px] text-[#6A737A]">Nano</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.nano}
                </p>
              </div>
              <div className="p-3 bg-[#F6F7F4] rounded-xl">
                <p className="text-[11px] text-[#6A737A]">Micro</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.micro}
                </p>
              </div>
              <div className="p-3 bg-[#F6F7F4] rounded-xl">
                <p className="text-[11px] text-[#6A737A]">Mid-Tier</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.mid}
                </p>
              </div>
              <div className="p-3 bg-[#F6F7F4] rounded-xl">
                <p className="text-[11px] text-[#6A737A]">Macro</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.macro}
                </p>
              </div>
              <div className="p-3 bg-[#EEF3F4] border border-[#D4E1E4] rounded-xl">
                <p className="text-[11px] text-[#1E4652]">Shortlisted+</p>
                <p className="font-mono text-lg font-medium text-[#121619] tabular-nums">
                  {tierSummary.shortlisted}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E4E6E1] rounded-full bg-[#FAFAF8]"
              >
                <option value="all">All Tiers</option>
                {CREATOR_TIERS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 text-xs border border-[#E4E6E1] rounded-full bg-[#FAFAF8]"
              >
                <option value="all">All Pipeline Stages</option>
                {SCOUTING_STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#ECEDE9] text-xs font-medium text-[#6A737A] bg-[#FAFAF8]">
                  <th className="px-6 py-3">Candidate</th>
                  <th className="px-4 py-3">Platform</th>
                  <th className="px-4 py-3">Creator Tier</th>
                  <th className="px-4 py-3">Pipeline Stage</th>
                  <th className="px-6 py-3 text-right">Fit Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEDE9]">
                {filteredRoster.slice(0, 40).map((entry) => {
                  const tier = entry.scoutingTier || 'none';
                  const status = entry.scoutingStatus || 'new';
                  const score = entry.scoutingScore ?? 0;
                  return (
                    <tr key={entry.id} className="hover:bg-[#F7F7F5] transition-colors">
                      <td className="px-6 py-3">
                        <p className="font-medium text-[#121619]">{entry.displayName}</p>
                        <p className="text-xs text-[#6A737A] font-mono truncate max-w-[240px]">
                          {entry.handle || entry.email || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4B555C] whitespace-nowrap">
                        {getPlatformLabel(entry.platform)}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={tier}
                          onChange={(e) =>
                            onUpdateScouting(
                              entry.id,
                              e.target.value as CreatorTier,
                              status,
                              score
                            )
                          }
                          className="px-2.5 py-1 text-xs border border-[#E4E6E1] rounded-lg bg-white"
                        >
                          {CREATOR_TIERS.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={status}
                          onChange={(e) =>
                            onUpdateScouting(
                              entry.id,
                              tier,
                              e.target.value as ScoutingStatus,
                              score
                            )
                          }
                          className="px-2.5 py-1 text-xs border border-[#E4E6E1] rounded-lg bg-white"
                        >
                          {SCOUTING_STATUSES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((starVal) => (
                            <button
                              key={starVal}
                              type="button"
                              onClick={() =>
                                onUpdateScouting(
                                  entry.id,
                                  tier,
                                  status,
                                  score === starVal ? 0 : starVal
                                )
                              }
                              className="p-0.5 cursor-pointer"
                              aria-label={`Score ${starVal} out of 5`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  starVal <= score
                                    ? 'fill-[#C89D54] text-[#B8893E]'
                                    : 'text-[#D3D6CF]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredRoster.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-[#6A737A]">
                      No entries match those tier or pipeline filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
