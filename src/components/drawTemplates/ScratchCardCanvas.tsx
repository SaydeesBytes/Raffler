import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import type { BrandKit, DrawRole, Entry, VideoAspectRatio } from '../../types';
import { getInitials } from '../../constants';
import {
  createFoilGradient,
  drawBrandBackdrop,
  drawBrandFooter,
  drawBrandHeader,
  drawRoundedRect,
  getBrandDisplayFont,
  getStageDimensions,
  hexToRgba,
  loadImageSafe,
} from './canvasBranding';
import type { DrawTemplateHandle } from './SpinWheelCanvas';

interface ScratchCardCanvasProps {
  entries: Entry[];
  brandKit: BrandKit;
  prizeTitle: string;
  logoUrl: string;
  candidateWinner: Entry | null;
  aspectRatio?: VideoAspectRatio;
  drawRole?: DrawRole;
  onWinnerRevealed?: (winner: Entry) => void;
}

export const ScratchCardCanvas = forwardRef<DrawTemplateHandle, ScratchCardCanvasProps>(
  function ScratchCardCanvas(
    {
      entries,
      brandKit,
      prizeTitle,
      logoUrl,
      candidateWinner,
      aspectRatio = '16:9',
      drawRole = 'winner',
      onWinnerRevealed,
    },
    ref
  ) {
    const { w, h } = getStageDimensions(aspectRatio);
    const cardW = aspectRatio === '16:9' ? 800 : aspectRatio === '1:1' ? 860 : 620;
    const cardH = aspectRatio === '16:9' ? 408 : aspectRatio === '1:1' ? 500 : 540;
    const cardX = (w - cardW) / 2;
    const cardY = aspectRatio === '16:9' ? 178 : (h - cardH) / 2 + 24;

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const foilMaskRef = useRef<HTMLCanvasElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const isScratchingRef = useRef(false);
    const winnerRef = useRef<Entry | null>(candidateWinner);
    const roleRef = useRef<DrawRole>(drawRole);
    const revealedNotifiedRef = useRef(false);
    const lastPosRef = useRef<{ x: number; y: number } | null>(null);
    const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);

    useEffect(() => {
      winnerRef.current = candidateWinner;
    }, [candidateWinner]);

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

    const buildFoilLayer = useCallback(() => {
      const displayFont = getBrandDisplayFont(brandKit);
      const mask = foilMaskRef.current || document.createElement('canvas');
      mask.width = cardW;
      mask.height = cardH;
      const mctx = mask.getContext('2d');
      if (!mctx) return;

      mctx.globalCompositeOperation = 'source-over';
      mctx.clearRect(0, 0, cardW, cardH);

      mctx.fillStyle = createFoilGradient(mctx, 0, 0, cardW, cardH, brandKit.foilStyle);
      drawRoundedRect(mctx, 0, 0, cardW, cardH, 22);
      mctx.fill();

      mctx.save();
      drawRoundedRect(mctx, 0, 0, cardW, cardH, 22);
      mctx.clip();
      mctx.strokeStyle = 'rgba(255,255,255,0.12)';
      mctx.lineWidth = 2;
      for (let i = -cardH; i < cardW + cardH; i += 22) {
        mctx.beginPath();
        mctx.moveTo(i, 0);
        mctx.lineTo(i - cardH * 0.5, cardH);
        mctx.stroke();
      }
      mctx.restore();

      const isLightFoil = brandKit.foilStyle === 'silver' || brandKit.foilStyle === 'gold';
      mctx.fillStyle = isLightFoil ? 'rgba(15, 23, 42, 0.85)' : 'rgba(255, 255, 255, 0.94)';
      mctx.textAlign = 'center';
      mctx.textBaseline = 'middle';

      mctx.font = '600 14px "IBM Plex Mono", monospace';
      mctx.fillText(brandKit.brandName.toUpperCase(), cardW / 2, cardH / 2 - 48);

      mctx.font = `800 ${aspectRatio === '9:16' ? 32 : 38}px ${displayFont}`;
      mctx.fillText('Scratch to Reveal Winner', cardW / 2, cardH / 2 + 2);

      mctx.font = '500 15px "DM Sans", sans-serif';
      mctx.fillText('Drag across this foil or click Auto Reveal', cardW / 2, cardH / 2 + 52);

      foilMaskRef.current = mask;
    }, [aspectRatio, brandKit, cardH, cardW]);

    const composite = useCallback(
      (winner: Entry | null) => {
        const displayFont = getBrandDisplayFont(brandKit);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        drawBrandBackdrop(ctx, w, h, brandKit);
        drawBrandHeader(ctx, w, brandKit, prizeTitle, logoImg, entries.length);

        ctx.fillStyle = hexToRgba(brandKit.secondaryColor, 0.14);
        drawRoundedRect(ctx, cardX, cardY + 14, cardW, cardH, 22);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
        ctx.fill();
        ctx.strokeStyle = brandKit.primaryColor;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.save();
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
        ctx.clip();
        ctx.fillStyle = brandKit.primaryColor;
        ctx.fillRect(cardX, cardY, cardW, 12);
        ctx.restore();

        const cx = cardX + cardW / 2;
        const cyOffset = (cardH - 408) / 2;

        if (logoImg) {
          ctx.save();
          drawRoundedRect(ctx, cx - 28, cardY + 42 + cyOffset * 0.5, 56, 56, 12);
          ctx.clip();
          ctx.drawImage(logoImg, cx - 28, cardY + 42 + cyOffset * 0.5, 56, 56);
          ctx.restore();
        } else {
          ctx.fillStyle = brandKit.primaryColor;
          drawRoundedRect(ctx, cx - 28, cardY + 42 + cyOffset * 0.5, 56, 56, 12);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `800 20px ${displayFont}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(getInitials(brandKit.brandName), cx, cardY + 71 + cyOffset * 0.5);
        }

        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = brandKit.primaryColor;
        ctx.font = '600 13px "IBM Plex Mono", monospace';
        ctx.fillText(
          roleRef.current === 'backup' ? 'BACKUP RUNNER-UP REVEAL' : 'OFFICIAL WINNER REVEAL',
          cx,
          cardY + 132 + cyOffset * 0.65
        );

        const displayWinner = winner?.displayName || 'Ready to Reveal';
        ctx.fillStyle = '#0F172A';
        ctx.font = `800 ${aspectRatio === '9:16' ? 42 : 50}px ${displayFont}`;
        ctx.fillText(
          displayWinner.length > 20 ? `${displayWinner.slice(0, 19)}…` : displayWinner,
          cx,
          cardY + 198 + cyOffset * 0.85
        );

        ctx.fillStyle = '#475569';
        ctx.font = '500 22px "IBM Plex Mono", monospace';
        ctx.fillText(
          winner ? winner.handle || winner.platform.toUpperCase() : 'SELECT A DRAW POOL',
          cx,
          cardY + 242 + cyOffset * 0.9
        );

        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cardX + 90, cardY + 282 + cyOffset);
        ctx.lineTo(cardX + cardW - 90, cardY + 282 + cyOffset);
        ctx.stroke();

        ctx.fillStyle = '#0F172A';
        ctx.font = `600 18px ${displayFont}`;
        ctx.fillText(prizeTitle.slice(0, 44), cx, cardY + 322 + cyOffset);

        ctx.fillStyle = '#64748B';
        ctx.font = '500 12px "IBM Plex Mono", monospace';
        ctx.fillText(
          winner
            ? `SOURCE: ${winner.platform.toUpperCase()} · POOL OF ${entries.length}`
            : brandKit.brandName.toUpperCase(),
          cx,
          cardY + 356 + cyOffset
        );

        if (foilMaskRef.current) {
          ctx.drawImage(foilMaskRef.current, cardX, cardY);
        }

        drawBrandFooter(
          ctx,
          w,
          h,
          brandKit,
          revealedNotifiedRef.current && winner
            ? `${winner.displayName} revealed via scratch card`
            : 'Interactive Scratch Card Template'
        );
      },
      [aspectRatio, brandKit, cardH, cardW, cardX, cardY, entries.length, h, logoImg, prizeTitle, w]
    );

    useEffect(() => {
      buildFoilLayer();
      revealedNotifiedRef.current = false;
      composite(winnerRef.current);
    }, [buildFoilLayer, composite]);

    const eraseFoilSegment = useCallback(
      (x: number, y: number, radius = 48) => {
        const mask = foilMaskRef.current;
        if (!mask) return;
        const mctx = mask.getContext('2d');
        if (!mctx) return;

        const lx = x - cardX;
        const ly = y - cardY;
        if (lx < -radius || lx > cardW + radius || ly < -radius || ly > cardH + radius) return;

        mctx.save();
        mctx.globalCompositeOperation = 'destination-out';
        mctx.beginPath();
        mctx.arc(lx, ly, radius, 0, Math.PI * 2);
        mctx.fill();

        if (lastPosRef.current) {
          mctx.lineWidth = radius * 2;
          mctx.lineCap = 'round';
          mctx.beginPath();
          mctx.moveTo(lastPosRef.current.x - cardX, lastPosRef.current.y - cardY);
          mctx.lineTo(lx, ly);
          mctx.stroke();
        }
        mctx.restore();
        lastPosRef.current = { x, y };
      },
      [cardH, cardW, cardX, cardY]
    );

    const checkRevealCompletion = useCallback(() => {
      const mask = foilMaskRef.current;
      if (!mask || revealedNotifiedRef.current || !winnerRef.current) return;
      const mctx = mask.getContext('2d');
      if (!mctx) return;
      const sample = mctx.getImageData(80, 80, cardW - 160, cardH - 160).data;
      let cleared = 0;
      const step = 32;
      let total = 0;
      for (let i = 3; i < sample.length; i += step * 4) {
        total++;
        if (sample[i] < 40) cleared++;
      }
      if (total > 0 && cleared / total > 0.54) {
        revealedNotifiedRef.current = true;
        mctx.clearRect(0, 0, cardW, cardH);
        composite(winnerRef.current);
        onWinnerRevealed?.(winnerRef.current);
      }
    }, [cardH, cardW, composite, onWinnerRevealed]);

    const toCanvasCoords = (e: PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * w,
        y: ((e.clientY - rect.top) / rect.height) * h,
      };
    };

    const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!winnerRef.current) return;
      isScratchingRef.current = true;
      lastPosRef.current = null;
      const pt = toCanvasCoords(e);
      eraseFoilSegment(pt.x, pt.y, 50);
      composite(winnerRef.current);
    };

    const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
      if (!isScratchingRef.current || !winnerRef.current) return;
      const pt = toCanvasCoords(e);
      eraseFoilSegment(pt.x, pt.y, 50);
      composite(winnerRef.current);
    };

    const handlePointerUp = () => {
      if (!isScratchingRef.current) return;
      isScratchingRef.current = false;
      lastPosRef.current = null;
      checkRevealCompletion();
    };

    useImperativeHandle(
      ref,
      () => ({
        getCanvas: () => canvasRef.current,
        reset: () => {
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          revealedNotifiedRef.current = false;
          lastPosRef.current = null;
          buildFoilLayer();
          composite(winnerRef.current);
        },
        triggerReveal: (winner: Entry, role?: DrawRole) =>
          new Promise<void>((resolve) => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            winnerRef.current = winner;
            if (role) roleRef.current = role;
            revealedNotifiedRef.current = false;
            lastPosRef.current = null;
            buildFoilLayer();
            composite(winner);

            const duration = 3400;
            const start = performance.now();
            const waypoints = [
              { x: cardX + 70, y: cardY + 95 },
              { x: cardX + cardW - 70, y: cardY + 125 },
              { x: cardX + 90, y: cardY + cardH * 0.45 },
              { x: cardX + cardW - 80, y: cardY + cardH * 0.58 },
              { x: cardX + 90, y: cardY + cardH * 0.78 },
              { x: cardX + cardW - 70, y: cardY + cardH * 0.86 },
            ];

            const step = (now: number) => {
              const t = Math.min(1, (now - start) / duration);
              const segCount = waypoints.length - 1;
              const scaled = t * segCount;
              const idx = Math.min(segCount - 1, Math.floor(scaled));
              const localT = scaled - idx;
              const p0 = waypoints[idx];
              const p1 = waypoints[idx + 1];
              const bx = p0.x + (p1.x - p0.x) * localT;
              const by = p0.y + (p1.y - p0.y) * localT;

              eraseFoilSegment(bx, by, 78);
              composite(winner);

              if (t < 1) {
                rafRef.current = requestAnimationFrame(step);
              } else {
                const mctx = foilMaskRef.current?.getContext('2d');
                mctx?.clearRect(0, 0, cardW, cardH);
                revealedNotifiedRef.current = true;
                composite(winner);
                onWinnerRevealed?.(winner);
                resolve();
              }
            };

            rafRef.current = requestAnimationFrame(step);
          }),
      }),
      [buildFoilLayer, cardH, cardW, cardX, cardY, composite, eraseFoilSegment, onWinnerRevealed]
    );

    return (
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-auto block rounded-lg touch-none cursor-crosshair"
      />
    );
  }
);
