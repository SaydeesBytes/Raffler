import { useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Download,
  Image as ImageIcon,
  Palette,
  Play,
  RotateCcw,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ASPECT_RATIOS,
  DRAW_TEMPLATES,
  getEffectiveLogoUrl,
  getPlatformLabel,
} from '../constants';
import { evaluateCampaignFairness, pickWeightedRandomEntry } from '../lib/fairness';
import {
  downloadBlob,
  isCanvasRecordingSupported,
  startCanvasRecording,
} from '../lib/videoRecorder';
import { BallotDrawCanvas } from './drawTemplates/BallotDrawCanvas';
import { ScratchCardCanvas } from './drawTemplates/ScratchCardCanvas';
import { SpinWheelCanvas, type DrawTemplateHandle } from './drawTemplates/SpinWheelCanvas';
import { WinnerCardModal } from './WinnerCardModal';
import type {
  Campaign,
  DrawRecord,
  DrawRole,
  DrawTemplate,
  Entry,
  FairnessConfig,
  VideoAspectRatio,
  WorkspaceView,
} from '../types';

interface SelectionStudioProps {
  campaign: Campaign;
  entries: Entry[];
  draws: DrawRecord[];
  fairnessConfig: FairnessConfig;
  onChangeDefaultTemplate: (template: DrawTemplate) => Promise<void>;
  onRecordWinner: (
    winner: Entry,
    template: DrawTemplate,
    poolSize: number,
    weightedPoolSize: number,
    drawRole: DrawRole
  ) => Promise<DrawRecord>;
  onNavigate: (view: WorkspaceView) => void;
}

export function SelectionStudio({
  campaign,
  entries,
  draws,
  fairnessConfig,
  onChangeDefaultTemplate,
  onRecordWinner,
  onNavigate,
}: SelectionStudioProps) {
  const [template, setTemplate] = useState<DrawTemplate>(campaign.drawTemplate);
  const [aspectRatio, setAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [poolFilter, setPoolFilter] = useState<'all' | 'social' | 'form'>('all');
  const [excludePastWinners, setExcludePastWinners] = useState(true);
  const [drawRole, setDrawRole] = useState<DrawRole>('winner');
  const [batchWinners, setBatchWinners] = useState<number>(1);
  const [batchBackups, setBatchBackups] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [drawStatusText, setDrawStatusText] = useState<string | null>(null);
  const [lastWinner, setLastWinner] = useState<Entry | null>(null);
  const [lastDrawRecord, setLastDrawRecord] = useState<DrawRecord | null>(null);
  const [cardModalDraw, setCardModalDraw] = useState<DrawRecord | null>(null);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stageRef = useRef<DrawTemplateHandle | null>(null);
  const logoUrl = getEffectiveLogoUrl(campaign.id, campaign.brandKit.logoUrl);

  const fairness = useMemo(
    () => evaluateCampaignFairness(entries, fairnessConfig, poolFilter, excludePastWinners),
    [entries, fairnessConfig, poolFilter, excludePastWinners]
  );

  const scratchCandidate = useMemo(() => {
    if (lastWinner) return lastWinner;
    return fairness.eligibleEntries[0] || null;
  }, [fairness.eligibleEntries, lastWinner]);

  const handleSelectTemplate = async (next: DrawTemplate) => {
    if (isDrawing) return;
    setTemplate(next);
    setLastWinner(null);
    setLastDrawRecord(null);
    setNotice(null);
    await onChangeDefaultTemplate(next);
  };

  const fireConfetti = () => {
    confetti({
      particleCount: 90,
      spread: 72,
      origin: { y: 0.6 },
      colors: [
        campaign.brandKit.primaryColor,
        campaign.brandKit.accentColor,
        '#FFFFFF',
        '#0F172A',
      ],
    });
  };

  const handleRunDraw = async (recordVideo: boolean) => {
    if (isDrawing) return;
    const totalNeeded = Math.max(1, batchWinners + batchBackups);
    if (fairness.eligibleWeightedEntries.length === 0) {
      setNotice(
        'No clean eligible entries match your pool & fairness rules. Check Entries & Anti-Fraud.'
      );
      return;
    }

    setIsDrawing(true);
    setNotice(null);
    setLastDrawRecord(null);
    if (recordedVideoUrl) {
      URL.revokeObjectURL(recordedVideoUrl);
      setRecordedVideoUrl(null);
      setRecordedBlob(null);
    }

    const workingPool = [...fairness.eligibleWeightedEntries];
    const slots: DrawRole[] = [];
    for (let i = 0; i < batchWinners; i++) slots.push('winner');
    for (let i = 0; i < batchBackups; i++) slots.push('backup');
    if (slots.length === 1) slots[0] = drawRole;

    const canvas = stageRef.current?.getCanvas();
    const session = recordVideo && canvas ? startCanvasRecording(canvas, 60) : null;
    if (session) setIsRecording(true);

    try {
      const actualSlots = Math.min(totalNeeded, workingPool.length);
      let latestSaved: DrawRecord | null = null;

      for (let idx = 0; idx < actualSlots; idx++) {
        const slotRole = slots[idx] || 'backup';
        const chosen = pickWeightedRandomEntry(workingPool);
        if (!chosen) break;

        const poolSizeNow = workingPool.length;
        const weightedPoolNow = workingPool.reduce((sum, item) => sum + item.weight, 0);

        setDrawStatusText(
          actualSlots > 1
            ? `Drawing ${idx + 1} of ${actualSlots} (${slotRole === 'backup' ? 'Backup' : 'Winner'})`
            : recordVideo
            ? 'Recording Draw...'
            : 'Selecting Winner...'
        );
        setLastWinner(chosen);
        setDrawRole(slotRole);

        await stageRef.current?.triggerReveal(chosen, slotRole);
        fireConfetti();

        latestSaved = await onRecordWinner(
          chosen,
          template,
          poolSizeNow,
          weightedPoolNow,
          slotRole
        );
        setLastDrawRecord(latestSaved);

        // Remove picked entrant from the working batch pool
        const removeIdx = workingPool.findIndex((i) => i.entry.id === chosen.id);
        if (removeIdx >= 0) workingPool.splice(removeIdx, 1);

        if (idx < actualSlots - 1) {
          await new Promise((r) => window.setTimeout(r, 1100));
        }
      }

      if (session) {
        await new Promise((r) => window.setTimeout(r, 1400));
        const blob = await session.stop();
        setRecordedBlob(blob);
        setRecordedVideoUrl(URL.createObjectURL(blob));
        setIsRecording(false);
      }

      if (actualSlots < totalNeeded) {
        setNotice(
          `Drew ${actualSlots} of ${totalNeeded} requested slots because the eligible pool ran out.`
        );
      }
    } catch (err) {
      session?.cancel();
      setIsRecording(false);
      setNotice(err instanceof Error ? err.message : 'Unable to save draw result.');
    } finally {
      setIsDrawing(false);
      setDrawStatusText(null);
    }
  };

  const handleReset = () => {
    if (isDrawing) return;
    setLastWinner(null);
    setLastDrawRecord(null);
    setNotice(null);
    stageRef.current?.reset();
  };

  const handleDownloadVideo = () => {
    if (!recordedBlob) return;
    const slug = campaign.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'draw';
    const ext = recordedBlob.type.includes('mp4') ? 'mp4' : 'webm';
    downloadBlob(
      recordedBlob,
      `${slug}-${template}-${aspectRatio.replace(':', 'x')}-winner.${ext}`
    );
  };

  const canRecord = isCanvasRecordingSupported();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="fluted-teal-soft border border-[#DAE3E5] rounded-3xl px-6 sm:px-8 py-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[#121619]">
            Selection <span className="font-editorial italic text-[1.12em]">Studio</span>
          </h1>
          <p className="text-sm text-[#4B555C] mt-1">
            Weighted bonus-ticket draws in 16:9, 1:1, or 9:16 with public verification proof and
            downloadable PNG cards.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121619] bg-white/90 border border-[#D4E1E4] rounded-full hover:bg-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            {soundEnabled ? 'Sound on' : 'Muted'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('brand')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-medium text-[#121619] bg-white/90 border border-[#D4E1E4] rounded-full hover:bg-white whitespace-nowrap cursor-pointer"
          >
            <Palette className="w-3.5 h-3.5 text-[#1E4652]" />
            Adapt Brand Assets
          </button>
        </div>
      </div>

      {/* Template Picker + Aspect Ratio Bar */}
      <div className="flex flex-col lg:flex-row lg:items-stretch justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
          {DRAW_TEMPLATES.map((tpl) => {
            const active = template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                disabled={isDrawing}
                className={`p-4 text-left rounded-2xl border transition-colors cursor-pointer disabled:opacity-60 ${
                  active
                    ? 'bg-white border-[#121619] ring-1 ring-[#121619]'
                    : 'bg-white border-[#E4E6E1] hover:border-[#C2C6BF]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <span className="font-display font-semibold text-sm text-[#121619]">
                    {tpl.label}
                  </span>
                  <span className="text-[11px] font-medium text-[#6A737A]">{tpl.bestFor}</span>
                </div>
                <p className="text-xs text-[#6A737A] line-clamp-2">{tpl.shortDesc}</p>
              </button>
            );
          })}
        </div>

        <div className="editorial-card p-3 flex flex-col justify-center shrink-0">
          <span className="text-[11px] font-medium text-[#6A737A] mb-1.5 px-1">Video Format</span>
          <div className="inline-flex p-1 bg-[#F2F3F0] rounded-full gap-0.5">
            {ASPECT_RATIOS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={isDrawing}
                onClick={() => setAspectRatio(opt.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                  aspectRatio === opt.id
                    ? 'bg-white text-[#121619]'
                    : 'text-[#4B555C] hover:text-[#121619]'
                }`}
              >
                {opt.id}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Canvas Stage + Right Rail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-9 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4">
            <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-3 flex items-center justify-center">
              <div
                className={
                  aspectRatio === '9:16'
                    ? 'max-w-[340px] w-full'
                    : aspectRatio === '1:1'
                    ? 'max-w-[520px] w-full'
                    : 'w-full'
                }
              >
                {template === 'wheel' && (
                  <SpinWheelCanvas
                    key={`wheel-${aspectRatio}`}
                    ref={stageRef}
                    entries={fairness.eligibleEntries}
                    brandKit={campaign.brandKit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={logoUrl}
                    soundEnabled={soundEnabled}
                    aspectRatio={aspectRatio}
                    drawRole={drawRole}
                  />
                )}
                {template === 'ballot' && (
                  <BallotDrawCanvas
                    key={`ballot-${aspectRatio}`}
                    ref={stageRef}
                    entries={fairness.eligibleEntries}
                    brandKit={campaign.brandKit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={logoUrl}
                    aspectRatio={aspectRatio}
                    drawRole={drawRole}
                  />
                )}
                {template === 'scratch' && (
                  <ScratchCardCanvas
                    key={`scratch-${aspectRatio}`}
                    ref={stageRef}
                    entries={fairness.eligibleEntries}
                    brandKit={campaign.brandKit}
                    prizeTitle={campaign.prizeTitle}
                    logoUrl={logoUrl}
                    candidateWinner={scratchCandidate}
                    aspectRatio={aspectRatio}
                    drawRole={drawRole}
                    onWinnerRevealed={(winner) => {
                      if (!isDrawing && !lastDrawRecord) {
                        fireConfetti();
                        setLastWinner(winner);
                        onRecordWinner(
                          winner,
                          'scratch',
                          fairness.eligibleEntries.length,
                          fairness.totalWeightedTickets,
                          drawRole
                        ).then(setLastDrawRecord);
                      }
                    }}
                  />
                )}
              </div>
            </div>

            {/* Stage Action Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleRunDraw(false)}
                  disabled={isDrawing || fairness.eligibleEntries.length === 0}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  {isDrawing
                    ? drawStatusText || (isRecording ? 'Recording...' : 'Selecting...')
                    : batchWinners + batchBackups > 1
                    ? `Draw ${batchWinners} Winner${batchWinners > 1 ? 's' : ''}${
                        batchBackups > 0 ? ` + ${batchBackups} Backup` : ''
                      }`
                    : template === 'wheel'
                    ? 'Spin Wheel'
                    : template === 'ballot'
                    ? 'Draw Ballot Slip'
                    : 'Auto-Reveal Card'}
                </button>

                {canRecord && (
                  <button
                    type="button"
                    onClick={() => handleRunDraw(true)}
                    disabled={isDrawing || fairness.eligibleEntries.length === 0}
                    className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-medium text-[#121619] bg-[#F2F3F0] border border-[#E4E6E1] rounded-full hover:bg-[#E7E9E4] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-red-600" />
                    Record {aspectRatio} Video
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleReset}
                  disabled={isDrawing}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#4B555C] hover:text-[#121619] rounded-full hover:bg-[#F2F3F0] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              </div>

              {recordedBlob && (
                <button
                  type="button"
                  onClick={handleDownloadVideo}
                  className="inline-flex items-center gap-2 px-4.5 py-2.5 text-sm font-medium text-white bg-[#1E4652] rounded-full hover:bg-[#163741] whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download Video
                </button>
              )}
            </div>

            {notice && (
              <p className="mt-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                {notice}
              </p>
            )}
          </div>

          {recordedVideoUrl && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  {aspectRatio} branded selection video ready
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Captured at 60fps with {campaign.brandKit.brandName} brand assets and weighted selection.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownloadVideo}
                className="inline-flex items-center gap-2 px-4.5 py-2 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Save Clip
              </button>
            </div>
          )}
        </div>

        {/* Pool, Multi-Winner Controls & Draw History */}
        <aside className="xl:col-span-3 space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Weighted Draw Pool
            </h2>

            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-100">
              <div>
                <p className="text-[11px] text-slate-500">Participants</p>
                <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums mt-0.5">
                  {fairness.eligibleEntries.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Total tickets</p>
                <p className="font-mono text-2xl font-medium text-[#1E4652] tabular-nums mt-0.5">
                  {fairness.totalWeightedTickets}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Winners
                </label>
                <select
                  value={batchWinners}
                  onChange={(e) => setBatchWinners(Number(e.target.value))}
                  disabled={isDrawing}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {[1, 2, 3, 5].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'winner' : 'winners'}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] font-medium text-slate-600 block mb-1">
                  Backup Draws
                </label>
                <select
                  value={batchBackups}
                  onChange={(e) => setBatchBackups(Number(e.target.value))}
                  disabled={isDrawing}
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                >
                  {[0, 1, 2, 3].map((n) => (
                    <option key={n} value={n}>
                      {n} backup{n === 1 ? '' : 's'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-medium text-slate-600 block mb-1">
                Channel filter
              </label>
              <select
                value={poolFilter}
                onChange={(e) => setPoolFilter(e.target.value as typeof poolFilter)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
              >
                <option value="all">All Qualified & Clean</option>
                <option value="social">Social Comments Only</option>
                <option value="form">Web Form Entries Only</option>
              </select>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={excludePastWinners}
                onChange={(e) => setExcludePastWinners(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span className="text-xs text-slate-600 leading-snug">
                Exclude previous winners
              </span>
            </label>

            {lastDrawRecord && (
              <div className="pt-4 border-t border-slate-100 space-y-2.5">
                <div>
                  <p className="text-[11px] font-medium text-blue-700">
                    {lastDrawRecord.drawRole === 'backup'
                      ? 'Latest Backup Runner-Up'
                      : 'Latest Confirmed Winner'}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {lastDrawRecord.winnerName}
                  </p>
                  <p className="text-xs font-mono text-slate-500">
                    {lastDrawRecord.winnerHandle || getPlatformLabel(lastDrawRecord.winnerPlatform)}
                  </p>
                  <p className="text-[11px] font-mono text-slate-400 mt-1">
                    {lastDrawRecord.verificationCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCardModalDraw(lastDrawRecord)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Winner Graphic & Proof
                </button>
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h2 className="font-display text-sm font-semibold text-slate-900 mb-3">
              Draw History ({draws.length})
            </h2>
            {draws.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Completed winners and backups are logged with public verification codes.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                {draws.map((d) => (
                  <div key={d.id} className="py-2.5 first:pt-0 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {d.winnerName}
                        {d.drawRole === 'backup' && (
                          <span className="text-[10px] font-normal text-amber-700 ml-1.5">
                            Backup
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {d.templateUsed} · Pool {d.poolSize}
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                        {d.verificationCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCardModalDraw(d)}
                      title="Open Winner Card & Verification Link"
                      className="p-1.5 text-slate-400 hover:text-blue-700 hover:bg-blue-50 rounded-md cursor-pointer shrink-0"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      <WinnerCardModal
        open={Boolean(cardModalDraw)}
        campaign={campaign}
        draw={cardModalDraw}
        onClose={() => setCardModalDraw(null)}
      />
    </div>
  );
}
