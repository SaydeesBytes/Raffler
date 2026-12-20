import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { BrandKit, DrawRole, Entry, VideoAspectRatio } from '../../types';
import { getInitials } from '../../constants';
import {
  drawBrandBackdrop,
  drawBrandFooter,
  drawBrandHeader,
  drawRoundedRect,
  easeOutQuint,
  getBrandDisplayFont,
  getStageDimensions,
  hexToRgba,
  loadImageSafe,
  playSoftTick,
} from './canvasBranding';

export interface DrawTemplateHandle {
  triggerReveal: (winner: Entry, role?: DrawRole) => Promise<void>;
  reset: () => void;
  getCanvas: () => HTMLCanvasElement | null;
}

interface SpinWheelCanvasProps {
  entries: Entry[];
  brandKit: BrandKit;
  prizeTitle: string;
  logoUrl: string;
  soundEnabled: boolean;
  aspectRatio?: VideoAspectRatio;
  drawRole?: DrawRole;
  onWinnerRevealed?: (winner: Entry) => void;
}

export const SpinWheelCanvas = forwardRef<DrawTemplateHandle, SpinWheelCanvasProps>(
  function SpinWheelCanvas(
    {
      entries,
      brandKit,
      prizeTitle,
      logoUrl,
      soundEnabled,
      aspectRatio = '16:9',
      drawRole = 'winner',
      onWinnerRevealed,
    },
    ref
  ) {
    const { w, h } = getStageDimensions(aspectRatio);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const angleRef = useRef(0);
    const rafRef = useRef<number | null>(null);
    const revealedRef = useRef<Entry | null>(null);
    const roleRef = useRef<DrawRole>(drawRole);
    const lastSliceRef = useRef(-1);
    const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

    useEffect(() => {
      roleRef.current = drawRole;
    }, [drawRole]);

    useEffect(() => {
      let active = true;
      loadImageSafe(logoUrl).then((img) => {
        if (active) setLogoImg(img);
      });
      return () => {
        active = false;
      };
    }, [logoUrl]);

    const wheelSlices = entries.length > 0 ? entries.slice(0, 18) : [];

    const drawFrame = useCallback(
      (angle: number, winner: Entry | null, pointerDeflect = 0) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const displayFont = getBrandDisplayFont(brandKit);
        const isWide = aspectRatio === '16:9';
        const isSquare = aspectRatio === '1:1';

        drawBrandBackdrop(ctx, w, h, brandKit);
        const headerBottom = drawBrandHeader(ctx, w, brandKit, prizeTitle, logoImg, entries.length);

        const contentTop = headerBottom + 24;
        const contentBottom = h - 76;
        const availH = contentBottom - contentTop;

        const cx = isWide ? (winner ? 430 : w / 2) : w / 2;
        const cy = isWide
          ? contentTop + availH / 2
          : winner
          ? isSquare
            ? contentTop + availH * 0.34
            : contentTop + availH * 0.34
          : contentTop + availH / 2;

        const radius = isWide
          ? winner
            ? 210
            : 234
          : isSquare
          ? winner
            ? 235
            : 340
          : winner
          ? 245
          : 278;

        // Soft shadow
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy + 12, radius + 12, 0, Math.PI * 2);
        ctx.fillStyle = hexToRgba(brandKit.secondaryColor, 0.14);
        ctx.fill();
        ctx.restore();

        // Outer rim
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 14, 0, Math.PI * 2);
        ctx.fillStyle = brandKit.secondaryColor;
        ctx.fill();

        const palette = [
          brandKit.primaryColor,
          '#FFFFFF',
          brandKit.secondaryColor,
          hexToRgba(brandKit.accentColor, 0.16),
        ];

        const count = Math.max(wheelSlices.length, 6);
        const arc = (Math.PI * 2) / count;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        for (let i = 0; i < count; i++) {
          const start = i * arc;
          const end = start + arc;
          const fill = palette[i % palette.length];
          const isDark = fill === brandKit.primaryColor || fill === brandKit.secondaryColor;

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, start, end);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.strokeStyle = hexToRgba(brandKit.secondaryColor, 0.18);
          ctx.lineWidth = 1.5;
          ctx.stroke();

          const label = wheelSlices[i]?.displayName || wheelSlices[i]?.handle || `Entry ${i + 1}`;
          const shortLabel = label.length > 15 ? `${label.slice(0, 14)}…` : label;

          ctx.save();
          ctx.rotate(start + arc / 2);
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A';
          ctx.font = count > 12 ? '600 13px "DM Sans", sans-serif' : '600 15px "DM Sans", sans-serif';
          ctx.fillText(shortLabel, radius - 22, 0);
          ctx.restore();
        }

        for (let i = 0; i < count; i++) {
          const a = i * arc;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * (radius + 7), Math.sin(a) * (radius + 7), 4, 0, Math.PI * 2);
          ctx.fillStyle = '#F8FAFC';
          ctx.fill();
        }
        ctx.restore();

        // Center hub
        const hubR = isWide ? 46 : 52;
        ctx.beginPath();
        ctx.arc(cx, cy, hubR, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = brandKit.secondaryColor;
        ctx.stroke();

        if (logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, hubR - 8, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(logoImg, cx - (hubR - 8), cy - (hubR - 8), (hubR - 8) * 2, (hubR - 8) * 2);
          ctx.restore();
        } else {
          ctx.fillStyle = brandKit.primaryColor;
          ctx.font = `800 22px ${displayFont}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(getInitials(brandKit.brandName), cx, cy + 1);
        }

        // Top flipper pointer
        ctx.save();
        ctx.translate(cx, cy - radius - 22);
        ctx.rotate(pointerDeflect);
        ctx.beginPath();
        ctx.moveTo(0, 38);
        ctx.lineTo(-16, -6);
        ctx.lineTo(16, -6);
        ctx.closePath();
        ctx.fillStyle = brandKit.accentColor;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -4, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.restore();

        // Winner Reveal Panel
        if (winner) {
          const roleLabel = roleRef.current === 'backup' ? 'BACKUP RUNNER-UP' : 'SELECTED WINNER';
          const cardW = isWide ? 500 : isSquare ? 820 : 620;
          const cardH = isWide ? 310 : isSquare ? 260 : 300;
          const cardX = isWide ? 710 : (w - cardW) / 2;
          const cardY = isWide ? 230 : contentBottom - cardH - 12;

          ctx.fillStyle = hexToRgba(brandKit.secondaryColor, 0.08);
          drawRoundedRect(ctx, cardX, cardY + 10, cardW, cardH, 20);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 20);
          ctx.fill();
          ctx.strokeStyle = brandKit.primaryColor;
          ctx.lineWidth = 2.5;
          ctx.stroke();

          ctx.textAlign = isWide ? 'left' : 'center';
          const tx = isWide ? cardX + 40 : cardX + cardW / 2;
          ctx.textBaseline = 'alphabetic';
          ctx.fillStyle = brandKit.primaryColor;
          ctx.font = '600 13px "IBM Plex Mono", monospace';
          ctx.fillText(roleLabel, tx, cardY + 52);

          ctx.fillStyle = '#0F172A';
          ctx.font = `800 ${isWide ? 40 : 42}px ${displayFont}`;
          const name = winner.displayName.length > 20 ? `${winner.displayName.slice(0, 19)}…` : winner.displayName;
          ctx.fillText(name, tx, cardY + 108);

          ctx.fillStyle = '#475569';
          ctx.font = '500 20px "IBM Plex Mono", monospace';
          ctx.fillText(winner.handle || winner.platform.toUpperCase(), tx, cardY + 146);

          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cardX + 40, cardY + 178);
          ctx.lineTo(cardX + cardW - 40, cardY + 178);
          ctx.stroke();

          ctx.fillStyle = '#0F172A';
          ctx.font = `600 18px ${displayFont}`;
          const pTitle = prizeTitle.length > 36 ? `${prizeTitle.slice(0, 34)}…` : prizeTitle;
          ctx.fillText(pTitle, tx, cardY + 216);

          ctx.fillStyle = '#64748B';
          ctx.font = '500 12px "IBM Plex Mono", monospace';
          ctx.fillText(
            `CHANNEL: ${winner.platform.toUpperCase()} · POOL: ${entries.length}`,
            tx,
            cardY + 250
          );
        }

        drawBrandFooter(
          ctx,
          w,
          h,
          brandKit,
          winner ? `${winner.displayName} selected · ${prizeTitle}` : 'Spin Wheel Selection Template'
        );
      },
      [aspectRatio, brandKit, entries.length, h, logoImg, prizeTitle, w, wheelSlices]
    );

    useEffect(() => {
      drawFrame(angleRef.current, revealedRef.current, 0);
    }, [drawFrame]);

    useImperativeHandle(
      ref,
      () => ({
        getCanvas: () => canvasRef.current,
        reset: () => {
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          revealedRef.current = null;
          drawFrame(angleRef.current, null, 0);
        },
        triggerReveal: (winner: Entry, role?: DrawRole) =>
          new Promise<void>((resolve) => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            revealedRef.current = null;
            if (role) roleRef.current = role;

            const count = Math.max(wheelSlices.length, 6);
            const arc = (Math.PI * 2) / count;
            let winnerIdx = wheelSlices.findIndex((e) => e.id === winner.id);
            if (winnerIdx < 0) winnerIdx = Math.floor(Math.random() * count);

            const targetSliceCenter = -Math.PI / 2 - (winnerIdx + 0.5) * arc;
            const startAngle = angleRef.current;
            const spins = 6 * Math.PI * 2;
            const normalizedDelta =
              ((targetSliceCenter - startAngle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
            const endAngle = startAngle + spins + normalizedDelta;

            const duration = 5000;
            const startTime = performance.now();
            lastSliceRef.current = -1;

            const step = (now: number) => {
              const t = Math.min(1, (now - startTime) / duration);
              const eased = easeOutQuint(t);
              const current = startAngle + (endAngle - startAngle) * eased;
              angleRef.current = current;

              const sliceIdx = Math.floor(
                (((-Math.PI / 2 - current) % (Math.PI * 2)) + Math.PI * 2) / arc
              );
              let deflect = 0;
              if (sliceIdx !== lastSliceRef.current && t < 0.96) {
                lastSliceRef.current = sliceIdx;
                deflect = -0.28 * (1 - t * 0.5);
                if (soundEnabled) playSoftTick(0.06);
              }

              drawFrame(current, null, deflect);

              if (t < 1) {
                rafRef.current = requestAnimationFrame(step);
              } else {
                revealedRef.current = winner;
                drawFrame(current, winner, 0);
                onWinnerRevealed?.(winner);
                resolve();
              }
            };

            rafRef.current = requestAnimationFrame(step);
          }),
      }),
      [drawFrame, onWinnerRevealed, soundEnabled, wheelSlices]
    );

    return (
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        className="w-full h-auto block rounded-lg"
      />
    );
  }
);
