import type { BrandKit, FoilStyle, VideoAspectRatio } from '../../types';
import { getInitials, resolveBrandFontCss } from '../../constants';

export const STAGE_W = 1280;
export const STAGE_H = 720;

export function getStageDimensions(aspectRatio: VideoAspectRatio): { w: number; h: number } {
  if (aspectRatio === '1:1') return { w: 1080, h: 1080 };
  if (aspectRatio === '9:16') return { w: 720, h: 1280 };
  return { w: 1280, h: 720 };
}

export function getBrandDisplayFont(brandKit: BrandKit): string {
  return resolveBrandFontCss(brandKit.fontFamily);
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 3 && clean.length !== 6) {
    return `rgba(29, 78, 216, ${alpha})`;
  }
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawBrandBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brandKit: BrandKit
): void {
  ctx.fillStyle = brandKit.surfaceColor || '#F8FAFC';
  ctx.fillRect(0, 0, w, h);

  const g1 = ctx.createRadialGradient(w * 0.14, h * 0.14, 20, w * 0.14, h * 0.14, Math.max(w, h) * 0.65);
  g1.addColorStop(0, hexToRgba(brandKit.primaryColor, 0.11));
  g1.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  const g2 = ctx.createRadialGradient(w * 0.86, h * 0.86, 20, w * 0.86, h * 0.86, Math.max(w, h) * 0.55);
  g2.addColorStop(0, hexToRgba(brandKit.accentColor, 0.09));
  g2.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const patColor = hexToRgba(brandKit.secondaryColor, 0.06);
  if (brandKit.backgroundPattern === 'grid') {
    ctx.strokeStyle = patColor;
    ctx.lineWidth = 1;
    const step = 44;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  } else if (brandKit.backgroundPattern === 'dots') {
    ctx.fillStyle = hexToRgba(brandKit.secondaryColor, 0.11);
    const step = 32;
    for (let x = 16; x < w; x += step) {
      for (let y = 16; y < h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (brandKit.backgroundPattern === 'diagonal') {
    ctx.strokeStyle = patColor;
    ctx.lineWidth = 1;
    const step = 38;
    for (let i = -h; i < w + h; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - h * 0.6, h);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawBrandHeader(
  ctx: CanvasRenderingContext2D,
  w: number,
  brandKit: BrandKit,
  prizeTitle: string,
  logoImg: HTMLImageElement | null,
  poolCount: number
): number {
  const displayFont = getBrandDisplayFont(brandKit);
  const isVertical = w <= 760;
  const padX = isVertical ? 40 : 56;
  const topY = isVertical ? 42 : 40;

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, padX, topY, 44, 44, 10);
    ctx.clip();
    ctx.drawImage(logoImg, padX, topY, 44, 44);
    ctx.restore();
  } else {
    ctx.fillStyle = brandKit.primaryColor;
    drawRoundedRect(ctx, padX, topY, 44, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 17px ${displayFont}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(brandKit.brandName), padX + 22, topY + 23);
  }

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#0F172A';
  ctx.font = `700 20px ${displayFont}`;
  ctx.fillText(brandKit.brandName, padX + 58, topY + 20);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "DM Sans", sans-serif';
  ctx.fillText(brandKit.tagline || 'Official Giveaway Draw', padX + 58, topY + 39);

  if (isVertical) {
    const lineY = topY + 66;
    ctx.fillStyle = '#64748B';
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillText(`${poolCount} ELIGIBLE ENTRIES`, padX, lineY + 18);

    ctx.fillStyle = '#0F172A';
    ctx.font = `700 22px ${displayFont}`;
    const pShort = prizeTitle.length > 36 ? `${prizeTitle.slice(0, 34)}…` : prizeTitle;
    ctx.fillText(pShort, padX, lineY + 46);

    const dividerY = lineY + 68;
    ctx.strokeStyle = hexToRgba(brandKit.secondaryColor, 0.12);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, dividerY);
    ctx.lineTo(w - padX, dividerY);
    ctx.stroke();
    return dividerY;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 12px "IBM Plex Mono", monospace';
  ctx.fillText(`${poolCount} ELIGIBLE ENTRIES`, w - padX, topY + 18);

  ctx.fillStyle = '#0F172A';
  ctx.font = `600 17px ${displayFont}`;
  const truncatedPrize = prizeTitle.length > 40 ? `${prizeTitle.slice(0, 38)}…` : prizeTitle;
  ctx.fillText(truncatedPrize, w - padX, topY + 41);

  ctx.strokeStyle = hexToRgba(brandKit.secondaryColor, 0.12);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, 102);
  ctx.lineTo(w - padX, 102);
  ctx.stroke();
  return 102;
}

export function drawBrandFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brandKit: BrandKit,
  caption: string
): void {
  const isVertical = w <= 760;
  const padX = isVertical ? 40 : 56;
  ctx.strokeStyle = hexToRgba(brandKit.secondaryColor, 0.1);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, h - 56);
  ctx.lineTo(w - padX, h - 56);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#64748B';
  ctx.font = '500 13px "DM Sans", sans-serif';
  const shortCaption = isVertical && caption.length > 34 ? `${caption.slice(0, 32)}…` : caption;
  ctx.fillText(shortCaption, padX, h - 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#475569';
  ctx.font = '500 11px "IBM Plex Mono", monospace';
  ctx.fillText(isVertical ? 'VERIFIED DRAW' : 'VERIFIED RANDOM SELECTION', w - padX, h - 30);
}

export function createFoilGradient(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: FoilStyle
): CanvasGradient {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  if (style === 'gold') {
    grad.addColorStop(0, '#92400E');
    grad.addColorStop(0.28, '#F59E0B');
    grad.addColorStop(0.52, '#FDE68A');
    grad.addColorStop(0.75, '#D97706');
    grad.addColorStop(1, '#78350F');
  } else if (style === 'silver') {
    grad.addColorStop(0, '#64748B');
    grad.addColorStop(0.3, '#CBD5E1');
    grad.addColorStop(0.52, '#F8FAFC');
    grad.addColorStop(0.76, '#94A3B8');
    grad.addColorStop(1, '#475569');
  } else if (style === 'matte') {
    grad.addColorStop(0, '#0F172A');
    grad.addColorStop(0.45, '#334155');
    grad.addColorStop(1, '#0F172A');
  } else {
    grad.addColorStop(0, '#1E3A8A');
    grad.addColorStop(0.3, '#2563EB');
    grad.addColorStop(0.52, '#93C5FD');
    grad.addColorStop(0.78, '#1D4ED8');
    grad.addColorStop(1, '#1E3A8A');
  }
  return grad;
}

export function loadImageSafe(url: string): Promise<HTMLImageElement | null> {
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!url.startsWith('data:') && !url.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function playSoftTick(volume = 0.08): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.03);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.045);
    window.setTimeout(() => ctx.close().catch(() => {}), 80);
  } catch {
    // Audio unavailable
  }
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
