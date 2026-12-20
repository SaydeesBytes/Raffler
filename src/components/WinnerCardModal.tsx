import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, ExternalLink, X } from 'lucide-react';
import { ASPECT_RATIOS, getEffectiveLogoUrl, getInitials, getPlatformLabel } from '../constants';
import type { Campaign, DrawRecord, VideoAspectRatio } from '../types';
import {
  drawBrandBackdrop,
  drawRoundedRect,
  getBrandDisplayFont,
  getStageDimensions,
  hexToRgba,
  loadImageSafe,
} from './drawTemplates/canvasBranding';

interface WinnerCardModalProps {
  open: boolean;
  campaign: Campaign;
  draw: DrawRecord | null;
  onClose: () => void;
}

export function WinnerCardModal({ open, campaign, draw, onClose }: WinnerCardModalProps) {
  const [ratio, setRatio] = useState<VideoAspectRatio>('1:1');
  const [copied, setCopied] = useState(false);
  const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const logoUrl = getEffectiveLogoUrl(campaign.id, campaign.brandKit.logoUrl);

  useEffect(() => {
    if (!open) return;
    let active = true;
    loadImageSafe(logoUrl).then((img) => {
      if (active) setLogoImg(img);
    });
    return () => {
      active = false;
    };
  }, [open, logoUrl]);

  useEffect(() => {
    if (!open || !draw) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { w, h } = getStageDimensions(ratio);
    canvas.width = w;
    canvas.height = h;
    const displayFont = getBrandDisplayFont(campaign.brandKit);
    const kit = campaign.brandKit;

    drawBrandBackdrop(ctx, w, h, kit);

    const isWide = ratio === '16:9';
    const pad = isWide ? 64 : 56;
    const cardW = w - pad * 2;
    const cardH = h - pad * 2;

    // Soft elevated card
    ctx.fillStyle = hexToRgba(kit.secondaryColor, 0.1);
    drawRoundedRect(ctx, pad, pad + 12, cardW, cardH, 28);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
    ctx.fill();

    ctx.save();
    drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
    ctx.clip();
    ctx.fillStyle = kit.primaryColor;
    ctx.fillRect(pad, pad, cardW, 14);
    ctx.restore();

    ctx.strokeStyle = hexToRgba(kit.secondaryColor, 0.14);
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
    ctx.stroke();

    const cx = w / 2;
    const brandY = pad + (isWide ? 72 : 110);

    // Logo / monogram
    if (logoImg) {
      ctx.save();
      drawRoundedRect(ctx, cx - 34, brandY, 68, 68, 16);
      ctx.clip();
      ctx.drawImage(logoImg, cx - 34, brandY, 68, 68);
      ctx.restore();
    } else {
      ctx.fillStyle = kit.primaryColor;
      drawRoundedRect(ctx, cx - 34, brandY, 68, 68, 16);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 24px ${displayFont}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(getInitials(kit.brandName), cx, brandY + 35);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#0F172A';
    ctx.font = `700 24px ${displayFont}`;
    ctx.fillText(kit.brandName, cx, brandY + 106);

    // Main role label
    const midY = h * (isWide ? 0.52 : 0.49);
    ctx.fillStyle = kit.primaryColor;
    ctx.font = '600 15px "IBM Plex Mono", monospace';
    ctx.fillText(
      draw.drawRole === 'backup' ? 'BACKUP RUNNER-UP ANNOUNCEMENT' : 'OFFICIAL GIVEAWAY WINNER',
      cx,
      midY - (isWide ? 48 : 70)
    );

    // Winner name
    ctx.fillStyle = '#0F172A';
    ctx.font = `800 ${isWide ? 62 : ratio === '9:16' ? 54 : 68}px ${displayFont}`;
    const name = draw.winnerName.length > 20 ? `${draw.winnerName.slice(0, 19)}…` : draw.winnerName;
    ctx.fillText(name, cx, midY + (isWide ? 18 : 10));

    // Handle
    ctx.fillStyle = '#475569';
    ctx.font = `500 ${isWide ? 26 : 28}px "IBM Plex Mono", monospace`;
    ctx.fillText(draw.winnerHandle || getPlatformLabel(draw.winnerPlatform), cx, midY + (isWide ? 60 : 62));

    // Divider
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - Math.min(260, cardW * 0.34), midY + (isWide ? 96 : 112));
    ctx.lineTo(cx + Math.min(260, cardW * 0.34), midY + (isWide ? 96 : 112));
    ctx.stroke();

    // Prize
    ctx.fillStyle = '#64748B';
    ctx.font = '500 14px "DM Sans", sans-serif';
    ctx.fillText(campaign.title, cx, midY + (isWide ? 128 : 154));

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 ${isWide ? 24 : 26}px ${displayFont}`;
    const prizeShort = draw.prizeTitle.length > 38 ? `${draw.prizeTitle.slice(0, 36)}…` : draw.prizeTitle;
    ctx.fillText(prizeShort, cx, midY + (isWide ? 162 : 194));

    // Verification footer inside card
    ctx.fillStyle = '#64748B';
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    ctx.fillText(
      `PROOF CODE: ${draw.verificationCode} · POOL OF ${draw.poolSize} · ${draw.templateUsed.toUpperCase()}`,
      cx,
      pad + cardH - 38
    );
  }, [campaign, draw, logoImg, open, ratio]);

  if (!open || !draw) return null;

  const verifyUrl = `${window.location.origin}${window.location.pathname}?verify=${draw.verificationCode}`;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${campaign.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}-${draw.verificationCode}-${ratio.replace(':', 'x')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyVerify = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#121619]/45 backdrop-blur-[2px]" onClick={onClose} aria-hidden="true" />
      <div className="relative z-10 w-full max-w-3xl max-h-[92vh] overflow-y-auto editorial-frame p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              Winner Announcement Card & Proof
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download a brand-matched PNG graphic for social posts and share the verification link.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex p-1 bg-[#F2F3F0] rounded-full">
            {ASPECT_RATIOS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRatio(opt.id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-full cursor-pointer ${
                  ratio === opt.id ? 'bg-white text-[#121619]' : 'text-[#4B555C] hover:text-[#121619]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-2 px-4.5 py-2 text-sm font-medium text-white bg-[#121619] rounded-full hover:bg-[#252C31] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download PNG Card
          </button>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className={`rounded-lg border border-slate-200 shadow-none ${
              ratio === '9:16'
                ? 'max-h-[420px] w-auto'
                : ratio === '1:1'
                ? 'max-h-[380px] w-auto'
                : 'w-full h-auto'
            }`}
          />
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">Public fairness verification URL</p>
            <p className="text-xs font-mono text-slate-800 truncate">{verifyUrl}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyVerify}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121619] bg-[#F2F3F0] rounded-full hover:bg-[#E7E9E4] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>
            <a
              href={verifyUrl}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121619] border border-[#E4E6E1] rounded-full hover:bg-[#F7F7F5]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open Proof
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
