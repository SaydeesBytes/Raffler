import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { BrandKit, DrawRole, Entry, VideoAspectRatio } from '../../types';
import { ASSETS, getInitials } from '../../constants';
import {
  drawBrandBackdrop,
  drawBrandFooter,
  drawBrandHeader,
  drawRoundedRect,
  easeInOutCubic,
  easeOutCubic,
  getBrandDisplayFont,
  getStageDimensions,
  hexToRgba,
  loadImageSafe,
} from './canvasBranding';
import type { DrawTemplateHandle } from './SpinWheelCanvas';

interface BallotDrawCanvasProps {
  entries: Entry[];
  brandKit: BrandKit;
  prizeTitle: string;
  logoUrl: string;
  aspectRatio?: VideoAspectRatio;
  drawRole?: DrawRole;
  onWinnerRevealed?: (winner: Entry) => void;
}

export const BallotDrawCanvas = forwardRef<DrawTemplateHandle, BallotDrawCanvasProps>(
  function BallotDrawCanvas(
    {
      entries,
      brandKit,
      prizeTitle,
      logoUrl,
      aspectRatio = '16:9',
      drawRole = 'winner',
      onWinnerRevealed,
    },
    ref
  ) {
    const { w, h } = getStageDimensions(aspectRatio);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const progressRef = useRef(0);
    const winnerRef = useRef<Entry | null>(null);
    const roleRef = useRef<DrawRole>(drawRole);
    const [logoImg, setLogoImg] = useState<HTMLImageElement | null>(null);
    const [paperImg, setPaperImg] = useState<HTMLImageElement | null>(null);

    useEffect(() => {
      roleRef.current = drawRole;
    }, [drawRole]);

    useEffect(() => {
      let active = true;
      loadImageSafe(logoUrl).then((img) => {
        if (active) setLogoImg(img);
      });
      loadImageSafe(ASSETS.ballotPaper).then((img) => {
        if (active) setPaperImg(img);
      });
      return () => {
        active = false;
      };
    }, [logoUrl]);

    const drawHandAndWrist = useCallback(
      (
        ctx: CanvasRenderingContext2D,
        pinchX: number,
        pinchY: number,
        openness: number,
        wristAngle: number
      ) => {
        ctx.save();
        ctx.translate(pinchX, pinchY);
        ctx.rotate(wristAngle);

        ctx.fillStyle = brandKit.primaryColor;
        drawRoundedRect(ctx, -46, -420, 92, 275, 22);
        ctx.fill();

        ctx.fillStyle = '#F8FAFC';
        drawRoundedRect(ctx, -44, -155, 88, 30, 8);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(brandKit.secondaryColor, 0.16);
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#E8B898';
        ctx.beginPath();
        ctx.moveTo(-36, -126);
        ctx.quadraticCurveTo(-48, -68, -32, -26);
        ctx.quadraticCurveTo(0, -4, 34, -26);
        ctx.quadraticCurveTo(48, -68, 36, -126);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(130, 74, 48, 0.12)';
        ctx.beginPath();
        ctx.ellipse(12, -72, 16, 36, 0.1, 0, Math.PI * 2);
        ctx.fill();

        const spread = openness * 20;
        ctx.fillStyle = '#DCAA88';
        drawRoundedRect(ctx, -32 - spread * 0.4, -38, 22, 54, 11);
        ctx.fill();
        drawRoundedRect(ctx, 10 + spread * 0.4, -40, 22, 52, 11);
        ctx.fill();

        ctx.save();
        ctx.translate(-12 - spread * 0.6, -24);
        ctx.rotate(openness * 0.25);
        ctx.fillStyle = '#E8B898';
        drawRoundedRect(ctx, -10, -6, 20, 56, 10);
        ctx.fill();
        ctx.fillStyle = '#F4D5C0';
        drawRoundedRect(ctx, -6, 34, 12, 12, 5);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(14 + spread * 0.6, -22);
        ctx.rotate(-openness * 0.35 - 0.12);
        ctx.fillStyle = '#E2AE8C';
        drawRoundedRect(ctx, -10, -6, 20, 48, 10);
        ctx.fill();
        ctx.fillStyle = '#F4D5C0';
        drawRoundedRect(ctx, -6, 28, 12, 10, 5);
        ctx.fill();
        ctx.restore();

        ctx.restore();
      },
      [brandKit.primaryColor, brandKit.secondaryColor]
    );

    const drawFrame = useCallback(
      (p: number, winner: Entry | null) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const displayFont = getBrandDisplayFont(brandKit);
        const isVertical = aspectRatio === '9:16';

        drawBrandBackdrop(ctx, w, h, brandKit);
        drawBrandHeader(ctx, w, brandKit, prizeTitle, logoImg, entries.length);

        // Work in normalized centered coordinate box scaled nicely into w × h
        const scale = aspectRatio === '1:1' ? 1.15 : isVertical ? 1.05 : 1;
        const anchorX = w / 2;
        const anchorY = aspectRatio === '16:9' ? h / 2 : h * 0.54;

        ctx.save();
        ctx.translate(anchorX, anchorY);
        ctx.scale(scale, scale);
        ctx.translate(-640, -360);

        const boxW = 460;
        const boxH = 260;
        const boxX = (1280 - boxW) / 2;
        const boxBaseY = 368;

        const rustleIntensity =
          p > 0.38 && p < 0.6
            ? Math.sin((p - 0.38) * 95) * (1 - Math.abs(p - 0.49) / 0.11)
            : 0;
        const shakeX = rustleIntensity * 9;
        const boxY = boxBaseY + (p > 0.72 ? easeInOutCubic((p - 0.72) / 0.28) * 32 : 0);

        ctx.fillStyle = hexToRgba(brandKit.secondaryColor, 0.12);
        ctx.beginPath();
        ctx.ellipse(640 + shakeX * 0.5, boxBaseY + boxH + 22, 260, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(shakeX, 0);
        ctx.fillStyle = brandKit.secondaryColor;
        drawRoundedRect(ctx, boxX, boxY - 34, boxW, 66, 10);
        ctx.fill();

        ctx.fillStyle = '#090D16';
        drawRoundedRect(ctx, boxX + 86, boxY - 14, boxW - 172, 28, 8);
        ctx.fill();

        for (let i = 0; i < 6; i++) {
          const sx = boxX + 95 + i * 44;
          const jitter = Math.sin(i * 2.1 + rustleIntensity * 2.2) * (rustleIntensity * 6 + 3);
          ctx.save();
          ctx.translate(sx, boxY + 12 + jitter);
          ctx.rotate(((i % 3) - 1) * 0.22 + rustleIntensity * 0.08);
          ctx.fillStyle = i % 2 === 0 ? '#FAF8F5' : '#EFECE6';
          drawRoundedRect(ctx, -20, -24, 40, 48, 3);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();

        let slipX = 640;
        let slipY = boxY + 40;
        let slipVisible = false;
        let slipW = 148;
        let slipH = 92;
        let unfoldProgress = 0;

        let handY = -120;
        let handX = 652;
        let handOpenness = 0.7;
        let wristAngle = -0.06;

        if (p === 0) {
          handY = 185;
          handX = 656;
          handOpenness = 0.85;
          wristAngle = -0.08;
        } else if (p < 0.2) {
          const t = easeInOutCubic(p / 0.2);
          handY = 165 + t * 155;
          handX = 654 - t * 10;
          handOpenness = 0.85 - t * 0.2;
          wristAngle = -0.08 + t * 0.05;
        } else if (p < 0.42) {
          const t = easeInOutCubic((p - 0.2) / 0.22);
          handY = 320 + t * 90;
          handX = 640 + Math.sin(t * Math.PI * 2) * 16;
          handOpenness = 0.7;
          wristAngle = Math.sin(t * Math.PI * 2) * 0.05;
        } else if (p < 0.56) {
          const t = (p - 0.42) / 0.14;
          handY = 410 - Math.sin(t * Math.PI) * 10;
          handX = 640 + Math.sin(t * 24) * 18;
          handOpenness = 0.7 * (1 - t);
          wristAngle = Math.sin(t * 20) * 0.06;
        } else if (p < 0.76) {
          const t = easeOutCubic((p - 0.56) / 0.2);
          handY = 408 - t * 198;
          handX = 640 + t * 4;
          handOpenness = 0;
          wristAngle = -t * 0.04;
          slipVisible = true;
          slipX = handX;
          slipY = handY + 46;
        } else {
          const t = easeOutCubic((p - 0.76) / 0.24);
          handY = 210 - t * 360;
          handX = 644 + t * 40;
          handOpenness = 0.45 * t;
          wristAngle = -0.04 - t * 0.1;
          slipVisible = true;
          unfoldProgress = Math.min(1, t * 1.15);
          slipX = 640;
          slipY = 256 + t * 124;
          slipW = 148 + unfoldProgress * (isVertical ? 410 : 468);
          slipH = 92 + unfoldProgress * 228;
        }

        if (p < 0.76) {
          if (slipVisible) {
            ctx.save();
            ctx.translate(slipX, slipY);
            ctx.rotate(-0.04);
            ctx.fillStyle = '#FAF8F5';
            drawRoundedRect(ctx, -slipW / 2, -slipH / 2, slipW, slipH, 6);
            ctx.fill();
            ctx.strokeStyle = '#CBD5E1';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
            ctx.beginPath();
            ctx.moveTo(0, -slipH / 2 + 6);
            ctx.lineTo(0, slipH / 2 - 6);
            ctx.stroke();
            ctx.restore();
          }
          drawHandAndWrist(ctx, handX, handY, handOpenness, wristAngle);
        }

        ctx.save();
        ctx.translate(shakeX, 0);
        const bodyGrad = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
        bodyGrad.addColorStop(0, brandKit.primaryColor);
        bodyGrad.addColorStop(1, brandKit.secondaryColor);
        ctx.fillStyle = bodyGrad;
        drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
        ctx.fill();

        const winX = boxX + 42;
        const winY = boxY + 46;
        const winW = boxW - 84;
        const winH = 148;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        drawRoundedRect(ctx, winX, winY, winW, winH, 10);
        ctx.fill();

        ctx.save();
        drawRoundedRect(ctx, winX, winY, winW, winH, 10);
        ctx.clip();

        const visibleSlips = Math.min(Math.max(entries.length, 6), 14);
        for (let i = 0; i < visibleSlips; i++) {
          const col = i % 5;
          const row = Math.floor(i / 5);
          const bx = winX + 42 + col * 72 + ((row % 2) * 14 - 7);
          const by = winY + winH - 24 - row * 28;
          const tilt = (((i * 37) % 19) - 9) * 0.032 + rustleIntensity * 0.06;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(tilt);
          ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : '#F1F5F9';
          drawRoundedRect(ctx, -38, -20, 76, 40, 3);
          ctx.fill();
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
          ctx.font = '500 8px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          const slipLabel = entries[i]?.handle || entries[i]?.displayName || 'ENTRY';
          ctx.fillText(slipLabel.slice(0, 10), 0, 3);
          ctx.restore();
        }

        const sheen = ctx.createLinearGradient(winX, winY, winX + winW, winY + winH);
        sheen.addColorStop(0, 'rgba(255,255,255,0.45)');
        sheen.addColorStop(0.35, 'rgba(255,255,255,0.0)');
        sheen.addColorStop(0.6, 'rgba(255,255,255,0.18)');
        sheen.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sheen;
        ctx.fillRect(winX, winY, winW, winH);
        ctx.restore();

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.5;
        drawRoundedRect(ctx, winX, winY, winW, winH, 10);
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.font = '600 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${brandKit.brandName.toUpperCase()} · OFFICIAL BALLOT BOX`, 640, boxY + boxH - 26);
        ctx.restore();

        if (p >= 0.76) {
          drawHandAndWrist(ctx, handX, handY, handOpenness, wristAngle);

          if (slipVisible) {
            ctx.save();
            ctx.translate(slipX, slipY);

            ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
            drawRoundedRect(ctx, -slipW / 2 + 2, -slipH / 2 + 16, slipW, slipH, 10);
            ctx.fill();

            ctx.save();
            drawRoundedRect(ctx, -slipW / 2, -slipH / 2, slipW, slipH, 10);
            ctx.clip();
            if (paperImg) {
              ctx.drawImage(paperImg, -slipW / 2, -slipH / 2, slipW, slipH);
            } else {
              ctx.fillStyle = '#FAF8F4';
              ctx.fillRect(-slipW / 2, -slipH / 2, slipW, slipH);
            }
            const creaseAlpha = (1 - unfoldProgress) * 0.22;
            if (creaseAlpha > 0.01) {
              ctx.fillStyle = `rgba(15, 23, 42, ${creaseAlpha})`;
              ctx.fillRect(-2, -slipH / 2, 4, slipH);
            }
            ctx.fillStyle = brandKit.primaryColor;
            ctx.fillRect(-slipW / 2, -slipH / 2, slipW, 8);
            ctx.restore();

            ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
            ctx.lineWidth = 1.5;
            drawRoundedRect(ctx, -slipW / 2, -slipH / 2, slipW, slipH, 10);
            ctx.stroke();

            if (unfoldProgress > 0.45 && winner) {
              ctx.globalAlpha = Math.min(1, (unfoldProgress - 0.45) / 0.45);
              ctx.textAlign = 'center';
              ctx.fillStyle = brandKit.primaryColor;
              ctx.font = '600 13px "IBM Plex Mono", monospace';
              ctx.fillText(
                roleRef.current === 'backup' ? 'BACKUP RUNNER-UP SLIP' : 'DRAWN BALLOT WINNER',
                0,
                -90
              );

              ctx.fillStyle = '#0F172A';
              ctx.font = `800 42px ${displayFont}`;
              const display =
                winner.displayName.length > 20
                  ? `${winner.displayName.slice(0, 19)}…`
                  : winner.displayName;
              ctx.fillText(display, 0, -24);

              ctx.fillStyle = '#475569';
              ctx.font = '500 22px "IBM Plex Mono", monospace';
              ctx.fillText(winner.handle || winner.platform.toUpperCase(), 0, 18);

              ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(-200, 52);
              ctx.lineTo(200, 52);
              ctx.stroke();

              ctx.fillStyle = '#475569';
              ctx.font = `600 16px ${displayFont}`;
              ctx.fillText(prizeTitle.slice(0, 42), 0, 88);

              ctx.fillStyle = '#64748B';
              ctx.font = '500 12px "IBM Plex Mono", monospace';
              ctx.fillText(
                `${brandKit.brandName.toUpperCase()} · ${getInitials(brandKit.brandName)} SEAL · POOL OF ${entries.length}`,
                0,
                122
              );
              ctx.globalAlpha = 1;
            }
            ctx.restore();
          }
        }

        ctx.restore();

        drawBrandFooter(
          ctx,
          w,
          h,
          brandKit,
          winner && p >= 0.98
            ? `${winner.displayName} drawn from ballot box`
            : 'Ballot Box Hand-Pick Template'
        );
      },
      [aspectRatio, brandKit, drawHandAndWrist, entries, h, logoImg, paperImg, prizeTitle, w]
    );

    useEffect(() => {
      drawFrame(progressRef.current, winnerRef.current);
    }, [drawFrame]);

    useImperativeHandle(
      ref,
      () => ({
        getCanvas: () => canvasRef.current,
        reset: () => {
          if (rafRef.current) cancelAnimationFrame(rafRef.current);
          progressRef.current = 0;
          winnerRef.current = null;
          drawFrame(0, null);
        },
        triggerReveal: (winner: Entry, role?: DrawRole) =>
          new Promise<void>((resolve) => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            winnerRef.current = winner;
            if (role) roleRef.current = role;
            progressRef.current = 0;
            const duration = 5600;
            const startTime = performance.now();

            const step = (now: number) => {
              const t = Math.min(1, (now - startTime) / duration);
              progressRef.current = t;
              drawFrame(t, winner);
              if (t < 1) {
                rafRef.current = requestAnimationFrame(step);
              } else {
                onWinnerRevealed?.(winner);
                resolve();
              }
            };

            rafRef.current = requestAnimationFrame(step);
          }),
      }),
      [drawFrame, onWinnerRevealed]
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
