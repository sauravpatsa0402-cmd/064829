import imageCompression from 'browser-image-compression';
import type { CropState, DimensionUnit, NameDateOptions, OutputFormat, ProcessedImageResult } from '../types/formready';

export function convertToPixels(value: number, unit: DimensionUnit, dpi = 300): number {
  if (!Number.isFinite(value) || value <= 0) return 100;
  switch (unit) {
    case 'px':
      return Math.round(value);
    case 'cm':
      return Math.round((value / 2.54) * dpi);
    case 'mm':
      return Math.round((value / 25.4) * dpi);
    case 'in':
      return Math.round(value * dpi);
  }
}

export function formatBytesToKB(bytes: number): number {
  return bytes / 1024;
}

export function formatKBLabel(kb: number): string {
  if (kb >= 1024) {
    return `${(kb / 1024).toFixed(2)} MB`;
  }
  return `${kb.toFixed(1)} KB`;
}

export function getMimeType(format: OutputFormat): string {
  return format === 'png' ? 'image/png' : 'image/jpeg';
}

export function getFileExtension(format: OutputFormat): string {
  if (format === 'jpeg') return 'jpeg';
  if (format === 'png') return 'png';
  return 'jpg';
}

export function sanitizeFileName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'sarkariresize-output';
}

export async function loadImageFromSource(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image. Please upload a valid JPG, PNG, or WebP file.'));
    img.src = src;
  });
}

/**
 * Downscale oversized camera uploads (>2.5MB) smoothly using browser-image-compression
 * so mobile browsers never crash while cropping.
 */
export async function prepareUploadedImageFile(file: File): Promise<{ url: string; width: number; height: number; originalKB: number }> {
  const originalKB = file.size / 1024;
  let workingFile: File = file;

  if (file.size > 2.8 * 1024 * 1024 && file.type.startsWith('image/')) {
    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: 2.2,
        maxWidthOrHeight: 2400,
        useWebWorker: true,
        initialQuality: 0.9,
      });
      workingFile = compressed as File;
    } catch {
      workingFile = file;
    }
  }

  const url = URL.createObjectURL(workingFile);
  try {
    const img = await loadImageFromSource(url);
    return {
      url,
      width: img.naturalWidth,
      height: img.naturalHeight,
      originalKB,
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

/**
 * Inserts ISO/IEC 10918-1 compliant JPEG COM (0xFFFE) comment marker segments
 * right before the EOI marker (0xFFD9) when an already-max-quality JPEG is smaller
 * than the exam portal's strict minimum KB requirement.
 * Preserves 100% original visual quality and remains readable by every portal and viewer.
 */
export async function padJpegToMinBytes(blob: Blob, minBytes: number): Promise<{ blob: Blob; addedBytes: number }> {
  if (blob.size >= minBytes) {
    return { blob, addedBytes: 0 };
  }

  const buffer = await blob.arrayBuffer();
  const src = new Uint8Array(buffer);

  // Verify JPEG header (FF D8) and EOI footer (FF D9)
  if (src.length < 4 || src[0] !== 0xff || src[1] !== 0xd8) {
    return { blob, addedBytes: 0 };
  }

  let insertPos = src.length;
  if (src[src.length - 2] === 0xff && src[src.length - 1] === 0xd9) {
    insertPos = src.length - 2;
  }

  const needed = minBytes - src.length;
  const maxPayloadPerChunk = 65000;
  const chunks: Uint8Array[] = [];
  let remaining = needed;

  while (remaining > 0) {
    // Each COM segment adds 4 header bytes: FF FE LEN_HI LEN_LO
    const payloadLen = Math.min(maxPayloadPerChunk, Math.max(0, remaining - 4));
    const segmentLen = payloadLen + 2; // length field includes its own 2 bytes
    const segment = new Uint8Array(4 + payloadLen);
    segment[0] = 0xff;
    segment[1] = 0xfe;
    segment[2] = (segmentLen >> 8) & 0xff;
    segment[3] = segmentLen & 0xff;
    // Fill with ASCII spaces (0x20) — harmless, standard, universally tolerated
    segment.fill(0x20, 4);
    chunks.push(segment);
    remaining -= segment.length;
    if (remaining <= 0) break;
  }

  const totalAdded = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(src.length + totalAdded);
  out.set(src.subarray(0, insertPos), 0);
  let cursor = insertPos;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  out.set(src.subarray(insertPos), cursor);

  return {
    blob: new Blob([out], { type: 'image/jpeg' }),
    addedBytes: totalAdded,
  };
}

function drawCroppedCanvas(
  img: HTMLImageElement,
  outWidth: number,
  outHeight: number,
  crop: CropState,
  nameDate: NameDateOptions,
  whiteBackground: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is not available in this browser.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (whiteBackground) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outWidth, outHeight);
  } else {
    ctx.clearRect(0, 0, outWidth, outHeight);
  }

  const hasStrip = nameDate.enabled && (nameDate.fullName.trim().length > 0 || nameDate.dateText.trim().length > 0);
  const stripHeight = hasStrip ? Math.max(Math.round(outHeight * 0.175), 34) : 0;
  const photoAreaHeight = Math.max(20, outHeight - stripHeight);

  // Clip photo drawing to area above the white DOP strip
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, outWidth, photoAreaHeight);
  ctx.clip();

  const normalizedRot = ((crop.rotation % 360) + 360) % 360;
  const isRotatedSideways = normalizedRot === 90 || normalizedRot === 270;
  const effW = isRotatedSideways ? img.naturalHeight : img.naturalWidth;
  const effH = isRotatedSideways ? img.naturalWidth : img.naturalHeight;

  // Cover-fit image into the photo area, scaled by crop.zoom
  const coverScale = Math.max(outWidth / effW, photoAreaHeight / effH);
  const finalScale = coverScale * Math.max(0.5, Math.min(4, crop.zoom));

  const centerX = outWidth / 2 + crop.offsetX * outWidth;
  const centerY = photoAreaHeight / 2 + crop.offsetY * photoAreaHeight;

  ctx.translate(centerX, centerY);
  ctx.rotate((normalizedRot * Math.PI) / 180);
  ctx.drawImage(
    img,
    (-img.naturalWidth * finalScale) / 2,
    (-img.naturalHeight * finalScale) / 2,
    img.naturalWidth * finalScale,
    img.naturalHeight * finalScale
  );
  ctx.restore();

  // Optional clean white background & high-contrast ink enhancement for signatures
  if (crop.enhanceSignature) {
    const imgData = ctx.getImageData(0, 0, outWidth, photoAreaHeight);
    const data = imgData.data;
    const threshold = crop.signatureThreshold ?? 170;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum >= threshold) {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else {
        // Darken ink cleanly while preserving anti-aliased edge softness
        const factor = Math.max(0.15, (lum / threshold) * 0.72);
        data[i] = Math.round(r * factor);
        data[i + 1] = Math.round(g * factor);
        data[i + 2] = Math.round(b * factor);
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  // Optional crisp white strip at the bottom for Name & Date of Photo (DOP)
  if (hasStrip) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, photoAreaHeight, outWidth, stripHeight);

    // Subtle hairline top separator inside the photo
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(0, photoAreaHeight, outWidth, Math.max(1, Math.round(outHeight * 0.0025)));

    const nameLine = nameDate.fullName.trim().toUpperCase();
    const rawDate = nameDate.dateText.trim();
    const dateLine = rawDate
      ? nameDate.showDopPrefix && !/^dop[:\s]/i.test(rawDate)
        ? `DOP: ${rawDate}`
        : rawDate
      : '';

    const lines = [nameLine, dateLine].filter(Boolean);
    const maxTextWidth = outWidth * 0.92;
    const paddingY = stripHeight * 0.14;
    const availableHeight = stripHeight - paddingY * 2;
    const baseFontSize = Math.floor(availableHeight / (lines.length === 2 ? 2.25 : 1.35));

    ctx.fillStyle = '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const fitTextFontSize = (text: string, initialSize: number, weight: number) => {
      let size = Math.max(9, initialSize);
      ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
      while (size > 8 && ctx.measureText(text).width > maxTextWidth) {
        size -= 1;
        ctx.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
      }
      return size;
    };

    if (lines.length === 2) {
      const nameSize = fitTextFontSize(lines[0], baseFontSize, 700);
      ctx.font = `700 ${nameSize}px Arial, Helvetica, sans-serif`;
      ctx.fillText(lines[0], outWidth / 2, photoAreaHeight + stripHeight * 0.34);

      const dateSize = fitTextFontSize(lines[1], Math.round(baseFontSize * 0.88), 600);
      ctx.font = `600 ${dateSize}px Arial, Helvetica, sans-serif`;
      ctx.fillText(lines[1], outWidth / 2, photoAreaHeight + stripHeight * 0.72);
    } else if (lines.length === 1) {
      const singleSize = fitTextFontSize(lines[0], baseFontSize, 700);
      ctx.font = `700 ${singleSize}px Arial, Helvetica, sans-serif`;
      ctx.fillText(lines[0], outWidth / 2, photoAreaHeight + stripHeight * 0.52);
    }
  }

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode image in this browser.'));
      },
      mime,
      quality
    );
  });
}

/**
 * Generates an exact-dimension preview & downloadable Blob using binary search
 * over JPEG quality to land strictly between minKB and maxKB (or strictly under maxKB).
 */
export async function processImageToTargetKB(params: {
  sourceUrl: string;
  targetWidth: number;
  targetHeight: number;
  minKB: number;
  maxKB: number;
  format: OutputFormat;
  crop: CropState;
  nameDate: NameDateOptions;
  padToMinKB?: boolean;
}): Promise<ProcessedImageResult> {
  const {
    sourceUrl,
    targetWidth,
    targetHeight,
    minKB,
    maxKB,
    format,
    crop,
    nameDate,
    padToMinKB = true,
  } = params;

  const img = await loadImageFromSource(sourceUrl);
  const safeW = Math.max(40, Math.min(4000, Math.round(targetWidth)));
  const safeH = Math.max(40, Math.min(4000, Math.round(targetHeight)));
  const mime = getMimeType(format);
  const minBytes = Math.max(0, Math.round(minKB * 1024));
  const maxBytes = Math.max(Math.round(maxKB * 1024), minBytes + 1024);

  // PNG output ignores JPEG quality parameter — try exact dimensions first, then scale if over maxKB
  if (format === 'png') {
    let curW = safeW;
    let curH = safeH;
    let canvas = drawCroppedCanvas(img, curW, curH, crop, nameDate, false);
    let blob = await canvasToBlob(canvas, 'image/png');

    let attempts = 0;
    while (blob.size > maxBytes && attempts < 6 && curW > 120 && curH > 120) {
      const ratio = Math.max(0.65, Math.sqrt(maxBytes / blob.size) * 0.94);
      curW = Math.max(80, Math.round(curW * ratio));
      curH = Math.max(80, Math.round(curH * ratio));
      canvas = drawCroppedCanvas(img, curW, curH, crop, nameDate, false);
      blob = await canvasToBlob(canvas, 'image/png');
      attempts++;
    }

    const sizeKB = formatBytesToKB(blob.size);
    const meetsRange = sizeKB <= maxKB + 0.05 && sizeKB >= Math.max(0, minKB - 0.05);
    return {
      blob,
      url: URL.createObjectURL(blob),
      width: curW,
      height: curH,
      sizeBytes: blob.size,
      sizeKB,
      format,
      qualityUsed: 1,
      paddedBytes: 0,
      meetsRange,
      statusNote:
        sizeKB > maxKB
          ? `PNG exceeds ${maxKB} KB — switch to JPG for strict KB limits.`
          : minKB > 0 && sizeKB < minKB
            ? `Saved as PNG (${sizeKB.toFixed(1)} KB). Switch to JPG to auto-meet the ${minKB} KB minimum.`
            : `Ready as lossless PNG (${curW}×${curH} px).`,
    };
  }

  // JPEG / JPG Smart Binary Search over quality (0.06..0.98)
  let outW = safeW;
  let outH = safeH;
  let bestBlob: Blob | null = null;
  let bestQuality = 0.85;

  const searchQualityOnCanvas = async (canvas: HTMLCanvasElement) => {
    let low = 0.06;
    let high = 0.98;
    let foundInside: { blob: Blob; quality: number } | null = null;
    let largestUnderMax: { blob: Blob; quality: number } | null = null;
    let smallestOverall: { blob: Blob; quality: number } | null = null;

    for (let i = 0; i < 10; i++) {
      const mid = (low + high) / 2;
      const b = await canvasToBlob(canvas, 'image/jpeg', mid);

      if (!smallestOverall || b.size < smallestOverall.blob.size) {
        smallestOverall = { blob: b, quality: mid };
      }

      if (b.size <= maxBytes) {
        if (!largestUnderMax || b.size > largestUnderMax.blob.size) {
          largestUnderMax = { blob: b, quality: mid };
        }
        if (b.size >= minBytes) {
          // Prefer crisp upper-middle quality strictly inside [minBytes, maxBytes]
          if (!foundInside || b.size > foundInside.blob.size) {
            foundInside = { blob: b, quality: mid };
          }
        }
        low = mid; // try higher quality to maximize clarity while staying under maxBytes
      } else {
        high = mid; // too big, lower quality
      }
    }

    return { foundInside, largestUnderMax, smallestOverall };
  };

  let canvas = drawCroppedCanvas(img, outW, outH, crop, nameDate, true);
  let search = await searchQualityOnCanvas(canvas);

  if (search.foundInside) {
    bestBlob = search.foundInside.blob;
    bestQuality = search.foundInside.quality;
  } else if (search.largestUnderMax) {
    bestBlob = search.largestUnderMax.blob;
    bestQuality = search.largestUnderMax.quality;
  } else if (search.smallestOverall) {
    bestBlob = search.smallestOverall.blob;
    bestQuality = search.smallestOverall.quality;
  }

  // If even lowest quality JPEG exceeds maxBytes, gently scale dimensions down while maintaining aspect ratio
  let scaleAttempts = 0;
  while (bestBlob && bestBlob.size > maxBytes && scaleAttempts < 6 && outW > 120 && outH > 100) {
    const scaleFactor = Math.max(0.68, Math.sqrt(maxBytes / bestBlob.size) * 0.92);
    outW = Math.max(100, Math.round(outW * scaleFactor));
    outH = Math.max(80, Math.round(outH * scaleFactor));
    canvas = drawCroppedCanvas(img, outW, outH, crop, nameDate, true);
    search = await searchQualityOnCanvas(canvas);
    bestBlob = search.foundInside?.blob ?? search.largestUnderMax?.blob ?? search.smallestOverall?.blob ?? bestBlob;
    bestQuality = search.foundInside?.quality ?? search.largestUnderMax?.quality ?? search.smallestOverall?.quality ?? bestQuality;
    scaleAttempts++;
  }

  if (!bestBlob) {
    throw new Error('Could not compress image.');
  }

  // If max-quality JPEG is naturally below minKB (common on crisp white signatures),
  // pad losslessly with standard JPEG COM marker so it lands strictly inside [minKB, maxKB].
  let paddedBytes = 0;
  if (padToMinKB && minBytes > 0 && bestBlob.size < minBytes) {
    // Target slightly inside [minBytes, maxBytes] so rounding never falls short
    const safetyTarget = Math.min(maxBytes - 512, minBytes + Math.min(2048, Math.floor((maxBytes - minBytes) * 0.2)));
    const targetMin = Math.max(minBytes, safetyTarget);
    const padded = await padJpegToMinBytes(bestBlob, targetMin);
    if (padded.blob.size <= maxBytes) {
      bestBlob = padded.blob;
      paddedBytes = padded.addedBytes;
    }
  }

  const sizeKB = formatBytesToKB(bestBlob.size);
  const meetsRange = sizeKB <= maxKB + 0.05 && sizeKB >= Math.max(0, minKB - 0.05);

  let statusNote = `Strictly optimized to ${sizeKB.toFixed(1)} KB`;
  if (minKB > 0 && meetsRange) {
    statusNote =
      paddedBytes > 0
        ? `Matches ${minKB}–${maxKB} KB limit at full ${Math.round(bestQuality * 100)}% clarity.`
        : `Strictly inside ${minKB}–${maxKB} KB at ${Math.round(bestQuality * 100)}% JPEG quality.`;
  } else if (meetsRange) {
    statusNote = `Strictly under ${maxKB} KB at ${Math.round(bestQuality * 100)}% JPEG quality.`;
  } else if (sizeKB > maxKB) {
    statusNote = `Slightly above ${maxKB} KB. Try a smaller dimension or lower detail crop.`;
  } else {
    statusNote = `File is ${sizeKB.toFixed(1)} KB (below ${minKB} KB min).`;
  }

  return {
    blob: bestBlob,
    url: URL.createObjectURL(bestBlob),
    width: outW,
    height: outH,
    sizeBytes: bestBlob.size,
    sizeKB,
    format,
    qualityUsed: bestQuality,
    paddedBytes,
    meetsRange,
    statusNote,
  };
}

/**
 * Generates clean in-browser sample assets so users can immediately test cropping,
 * DOP strips, signature cleanup, and Image-to-PDF without searching for a file.
 */
export function createSamplePortraitFile(): File {
  const canvas = document.createElement('canvas');
  canvas.width = 700;
  canvas.height = 900;
  const ctx = canvas.getContext('2d')!;

  // Clean light-blue studio backdrop typical for Indian passport photos
  const grad = ctx.createLinearGradient(0, 0, 0, 900);
  grad.addColorStop(0, '#dbeafe');
  grad.addColorStop(1, '#eff6ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 700, 900);

  // Subtle shoulder jacket
  ctx.fillStyle = '#1e3a5f';
  ctx.beginPath();
  ctx.ellipse(350, 910, 270, 260, 0, Math.PI, 0, false);
  ctx.fill();

  // Shirt collar V
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(275, 675);
  ctx.lineTo(350, 825);
  ctx.lineTo(425, 675);
  ctx.closePath();
  ctx.fill();

  // Tie
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.moveTo(334, 710);
  ctx.lineTo(366, 710);
  ctx.lineTo(376, 860);
  ctx.lineTo(324, 860);
  ctx.closePath();
  ctx.fill();

  // Neck
  ctx.fillStyle = '#d6a37a';
  ctx.fillRect(306, 560, 88, 145);

  // Ears
  ctx.fillStyle = '#d49b72';
  ctx.beginPath();
  ctx.ellipse(222, 415, 24, 46, -0.08, 0, Math.PI * 2);
  ctx.ellipse(478, 415, 24, 46, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Face oval
  ctx.fillStyle = '#e0ad86';
  ctx.beginPath();
  ctx.ellipse(350, 410, 128, 168, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.ellipse(350, 315, 134, 108, 0, Math.PI, 0, false);
  ctx.lineTo(484, 382);
  ctx.quadraticCurveTo(465, 310, 350, 304);
  ctx.quadraticCurveTo(235, 310, 216, 382);
  ctx.closePath();
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(268, 372);
  ctx.quadraticCurveTo(298, 360, 326, 372);
  ctx.moveTo(374, 372);
  ctx.quadraticCurveTo(402, 360, 432, 372);
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.ellipse(298, 405, 12, 10, 0, 0, Math.PI * 2);
  ctx.ellipse(402, 405, 12, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(302, 402, 3.5, 0, Math.PI * 2);
  ctx.arc(406, 402, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Nose
  ctx.strokeStyle = '#b9825c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(350, 405);
  ctx.lineTo(342, 466);
  ctx.quadraticCurveTo(350, 474, 364, 465);
  ctx.stroke();

  // Gentle neutral smile
  ctx.strokeStyle = '#9a5a49';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(308, 508);
  ctx.quadraticCurveTo(350, 528, 392, 508);
  ctx.stroke();

  // Subtle camera grain so compression search behaves realistically
  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  return dataUrlToFile(dataUrl, 'sample-passport-photo.jpg', 'image/jpeg');
}

export function createSampleSignatureFile(): File {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  // Slightly warm off-white paper tint so Enhance Signature is visible when toggled
  ctx.fillStyle = '#f1f0ea';
  ctx.fillRect(0, 0, 900, 420);

  // Subtle paper vignette
  const grad = ctx.createRadialGradient(450, 210, 120, 450, 210, 520);
  grad.addColorStop(0, 'rgba(255,255,255,0.25)');
  grad.addColorStop(1, 'rgba(148,163,184,0.18)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 900, 420);

  // Crisp realistic blue-black ballpoint signature stroke
  ctx.strokeStyle = '#0f274c';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(145, 255);
  ctx.bezierCurveTo(185, 110, 260, 108, 228, 260);
  ctx.bezierCurveTo(252, 200, 290, 195, 305, 250);
  ctx.bezierCurveTo(325, 195, 365, 200, 380, 248);
  ctx.bezierCurveTo(410, 185, 455, 192, 468, 248);
  ctx.bezierCurveTo(500, 225, 535, 155, 565, 130);
  ctx.bezierCurveTo(548, 245, 595, 265, 645, 220);
  ctx.bezierCurveTo(680, 190, 725, 225, 760, 212);
  ctx.stroke();

  // Signature underline flourish
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(185, 292);
  ctx.quadraticCurveTo(465, 268, 725, 286);
  ctx.stroke();

  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  return dataUrlToFile(dataUrl, 'sample-signature.jpg', 'image/jpeg');
}

function dataUrlToFile(dataUrl: string, fileName: string, mime: string): File {
  const parts = dataUrl.split(',');
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], fileName, { type: mime });
}
