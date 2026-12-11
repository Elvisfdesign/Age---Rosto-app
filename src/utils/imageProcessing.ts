import type { ShareCardStyle, ShareFormat } from '../types/agelens';

export interface CropParams {
  rotationDeg: number; // 0, 90, 180, 270
  zoom: number; // 1 to 2.5
  offsetX: number; // -0.5 to 0.5 normalized
  offsetY: number; // -0.5 to 0.5 normalized
  aspectRatio: '3:4' | '1:1';
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for processing.'));
    img.src = src;
  });
}

/**
 * Renders the user's rotated, zoomed, cropped portrait into an optimized JPEG
 * under ~1.2MB (max 1200px tall) for crisp AI analysis and fast upload.
 */
export async function exportCroppedPortrait(
  sourceDataUrl: string,
  crop: CropParams
): Promise<{ dataUrl: string; base64: string; mimeType: string; aspectRatio: '3:4' | '1:1' }> {
  const img = await loadImageElement(sourceDataUrl);

  const outWidth = crop.aspectRatio === '1:1' ? 960 : 900;
  const outHeight = crop.aspectRatio === '1:1' ? 960 : 1200;

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.fillStyle = '#191B19';
  ctx.fillRect(0, 0, outWidth, outHeight);

  const rad = (crop.rotationDeg * Math.PI) / 180;
  const isRotatedOdd = Math.abs(crop.rotationDeg % 180) === 90;
  const srcW = isRotatedOdd ? img.naturalHeight : img.naturalWidth;
  const srcH = isRotatedOdd ? img.naturalWidth : img.naturalHeight;

  const baseScale = Math.max(outWidth / srcW, outHeight / srcH);
  const finalScale = baseScale * crop.zoom;

  ctx.save();
  ctx.translate(
    outWidth / 2 + crop.offsetX * outWidth * 0.5,
    outHeight / 2 + crop.offsetY * outHeight * 0.5
  );
  ctx.rotate(rad);
  ctx.scale(finalScale, finalScale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, 0.9);
  const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');

  return { dataUrl, base64, mimeType, aspectRatio: crop.aspectRatio };
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export interface ShareCardOptions {
  format: ShareFormat;
  style: ShareCardStyle;
  theme: 'light' | 'dark';
  customBgColor?: string;
  showAgeLabels: boolean;
  showActualComparison: boolean;
  estimatedAge: number;
  ageRange?: [number, number] | null;
  actualAge?: number | null;
  portraits: Array<{
    key: 'younger' | 'today' | 'older';
    title: string;
    ageLabel: string;
    imageSrc: string;
  }>;
}

const FORMAT_DIMENSIONS: Record<ShareFormat, { w: number; h: number }> = {
  'ig-post': { w: 1080, h: 1350 },
  square: { w: 1080, h: 1080 },
  'ig-story': { w: 1080, h: 1920 },
  landscape: { w: 1920, h: 1080 },
};

function drawRoundedImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();

  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = w / h;
  let drawW = w;
  let drawH = h;
  let offsetX = x;
  let offsetY = y;

  if (imgRatio > boxRatio) {
    drawW = h * imgRatio;
    offsetX = x - (drawW - w) / 2;
  } else {
    drawH = w / imgRatio;
    offsetY = y - (drawH - h) / 2;
  }

  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  ctx.restore();
}

export async function renderShareCardCanvas(options: ShareCardOptions): Promise<string> {
  const { w, h } = FORMAT_DIMENSIONS[options.format];
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  const isDark = options.theme === 'dark';
  const defaultBg =
    options.style === 'cinematic'
      ? '#121411'
      : options.style === 'classic'
      ? isDark
        ? '#1A1C19'
        : '#F4F1EA'
      : isDark
      ? '#121411'
      : '#F7F7F2';

  const bg = options.customBgColor || defaultBg;
  const useLightInk =
    bg === '#121411' ||
    bg === '#1D211C' ||
    bg === '#1A1C19' ||
    bg === '#223329' ||
    (isDark && !options.customBgColor) ||
    options.style === 'cinematic';

  const primaryText = useLightInk ? '#F4F5EF' : '#191B19';
  const secondaryText = useLightInk ? '#A4ACA1' : '#686C68';
  const cardSurface = useLightInk ? 'rgba(255,255,255,0.06)' : '#FFFFFF';
  const borderCol = useLightInk ? 'rgba(255,255,255,0.14)' : '#E2E5DE';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Safe margins for social platforms
  const marginX = options.format === 'landscape' ? 96 : 72;
  const marginTop = options.format === 'ig-story' ? 140 : 76;
  const marginBottom = options.format === 'ig-story' ? 140 : 68;

  // Header brand + headline
  ctx.fillStyle = primaryText;
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('AgeLens', marginX, marginTop + 28);

  ctx.fillStyle = secondaryText;
  ctx.font = '500 22px "DM Sans", sans-serif';
  const subtitle = 'Discover yourself through time';
  const subMetrics = ctx.measureText(subtitle);
  ctx.fillText(subtitle, w - marginX - subMetrics.width, marginTop + 26);

  // Apparent age hero statement
  const heroY = marginTop + (options.format === 'ig-story' ? 110 : 88);
  ctx.fillStyle = secondaryText;
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText('Estimated apparent age', marginX, heroY);

  ctx.fillStyle = primaryText;
  ctx.font = '700 64px "Plus Jakarta Sans", sans-serif';
  const ageHeadline = `${options.estimatedAge} years`;
  ctx.fillText(ageHeadline, marginX, heroY + 68);

  let comparisonLine = '';
  if (options.ageRange) {
    comparisonLine = `Range ${options.ageRange[0]}–${options.ageRange[1]} years`;
  }
  if (options.showActualComparison && options.actualAge) {
    const diff = options.actualAge - options.estimatedAge;
    const diffText =
      diff === 0
        ? `Matches actual age (${options.actualAge})`
        : diff > 0
        ? `Actual age ${options.actualAge} · ${diff} years younger`
        : `Actual age ${options.actualAge} · ${Math.abs(diff)} years older`;
    comparisonLine = comparisonLine ? `${comparisonLine}  ·  ${diffText}` : diffText;
  }

  if (comparisonLine) {
    ctx.fillStyle = secondaryText;
    ctx.font = '500 24px "DM Sans", sans-serif';
    ctx.fillText(comparisonLine, marginX, heroY + 112);
  }

  // Load images
  const loaded = await Promise.all(
    options.portraits.map(async (p) => ({
      ...p,
      img: await loadImageElement(p.imageSrc),
    }))
  );

  const contentTop = heroY + (comparisonLine ? 160 : 120);
  const contentBottom = h - marginBottom - 64;
  const availW = w - marginX * 2;
  const availH = contentBottom - contentTop;

  const count = loaded.length;
  const isVerticalStack = options.format === 'ig-story' && count > 1;
  const gap = 28;
  const radius = options.style === 'minimal' ? 8 : options.style === 'classic' ? 4 : 20;

  if (isVerticalStack && count === 3) {
    // Story: 1 larger top or 3 clean rows / 2+1 grid
    const rowH = (availH - gap) / 2;
    const topW = (availW - gap) / 2;
    const items = [
      { x: marginX, y: contentTop, w: topW, h: rowH, item: loaded[0] },
      { x: marginX + topW + gap, y: contentTop, w: topW, h: rowH, item: loaded[2] },
      { x: marginX, y: contentTop + rowH + gap, w: availW, h: rowH, item: loaded[1] },
    ];
    for (const slot of items) {
      if (options.style === 'classic') {
        ctx.fillStyle = cardSurface;
        ctx.fillRect(slot.x, slot.y, slot.w, slot.h);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(slot.x, slot.y, slot.w, slot.h);
      }
      const imgPad = options.style === 'classic' ? 16 : 0;
      const labelSpace = options.showAgeLabels ? 56 : 0;
      drawRoundedImage(
        ctx,
        slot.item.img,
        slot.x + imgPad,
        slot.y + imgPad,
        slot.w - imgPad * 2,
        slot.h - imgPad * 2 - labelSpace,
        radius
      );
      if (options.showAgeLabels) {
        ctx.fillStyle = primaryText;
        ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(slot.item.title, slot.x + imgPad, slot.y + slot.h - 22);
        ctx.fillStyle = secondaryText;
        ctx.font = '500 22px "DM Sans", sans-serif';
        const m = ctx.measureText(slot.item.ageLabel);
        ctx.fillText(
          slot.item.ageLabel,
          slot.x + slot.w - imgPad - m.width,
          slot.y + slot.h - 22
        );
      }
    }
  } else {
    const colW = (availW - gap * (count - 1)) / count;
    const labelSpace = options.showAgeLabels ? 64 : 0;
    const cardH = Math.min(availH, colW * 1.38 + labelSpace);
    const startY = contentTop + (availH - cardH) / 2;

    loaded.forEach((item, idx) => {
      const x = marginX + idx * (colW + gap);
      const y = startY;
      if (options.style === 'classic') {
        ctx.fillStyle = cardSurface;
        ctx.fillRect(x, y, colW, cardH);
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, colW, cardH);
      }
      const imgPad = options.style === 'classic' ? 18 : 0;
      drawRoundedImage(
        ctx,
        item.img,
        x + imgPad,
        y + imgPad,
        colW - imgPad * 2,
        cardH - imgPad * 2 - labelSpace,
        radius
      );
      if (options.showAgeLabels) {
        ctx.fillStyle = primaryText;
        ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(item.title, x + imgPad, y + cardH - 28);
        ctx.fillStyle = secondaryText;
        ctx.font = '500 22px "DM Sans", sans-serif';
        ctx.fillText(item.ageLabel, x + imgPad, y + cardH - 2);
      }
    });
  }

  // Footer disclosure
  ctx.fillStyle = secondaryText;
  ctx.font = '400 20px "DM Sans", sans-serif';
  ctx.fillText(
    'Apparent age estimate & AI-generated visual interpretations · agelens.app',
    marginX,
    h - marginBottom + 20
  );

  return canvas.toDataURL('image/png');
}
