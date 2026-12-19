import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { MarksheetImageItem, ProcessedPdfResult } from '../types/formready';

// Point PDF.js to the locally bundled Vite worker (zero external CDN requests, 100% private)
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

function bytesToKB(bytes: number): number {
  return bytes / 1024;
}

async function renderPdfPageToJpegBytes(
  page: pdfjsLib.PDFPageProxy,
  scale: number,
  jpegQuality: number
): Promise<{ bytes: Uint8Array; widthPt: number; heightPt: number }> {
  const baseViewport = page.getViewport({ scale: 1 });
  const renderViewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(renderViewport.width));
  canvas.height = Math.max(1, Math.round(renderViewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas for PDF rendering.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvasContext: ctx,
    viewport: renderViewport,
    canvas,
  }).promise;

  const dataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }

  return {
    bytes: out,
    widthPt: baseViewport.width,
    heightPt: baseViewport.height,
  };
}

/**
 * Compresses an existing PDF strictly under targetLimitKB completely client-side.
 * Renders pages with pdfjs-dist and rebuilds a compact PDF via pdf-lib using
 * adaptive scale & JPEG quality passes.
 */
export async function compressPdfUnderLimit(params: {
  file: File;
  targetLimitKB: number;
  onProgress?: (label: string, percent: number) => void;
}): Promise<ProcessedPdfResult> {
  const { file, targetLimitKB, onProgress } = params;
  const targetBytes = Math.max(12 * 1024, Math.round(targetLimitKB * 1024));
  const originalBuffer = await file.arrayBuffer();
  const originalSizeKB = bytesToKB(file.size);

  onProgress?.('Reading PDF pages…', 8);

  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(originalBuffer.slice(0)) });
  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;

  // Quick structural optimization attempt if already near limit
  if (file.size <= targetBytes) {
    try {
      const rebuilt = await PDFDocument.load(originalBuffer, { ignoreEncryption: true });
      const savedBytes = await rebuilt.save({ useObjectStreams: true });
      const finalBytes = savedBytes.byteLength < file.size ? savedBytes : new Uint8Array(originalBuffer);
      const blob = new Blob([finalBytes as unknown as BlobPart], { type: 'application/pdf' });
      const sizeKB = bytesToKB(blob.size);
      await loadingTask.destroy();
      return {
        blob,
        url: URL.createObjectURL(blob),
        sizeBytes: blob.size,
        sizeKB,
        originalSizeKB,
        pageCount,
        meetsLimit: sizeKB <= targetLimitKB + 0.05,
        scaleUsed: 1,
        qualityUsed: 1,
        statusNote: `Already under ${targetLimitKB} KB — preserved crisp original text & vectors (${sizeKB.toFixed(1)} KB).`,
      };
    } catch {
      // fall through to raster pass if needed
    }
  }

  // Adaptive quality/scale presets ordered from highest clarity to strongest compression
  const passes: Array<{ scale: number; quality: number }> = [
    { scale: 1.5, quality: 0.78 },
    { scale: 1.35, quality: 0.65 },
    { scale: 1.2, quality: 0.56 },
    { scale: 1.05, quality: 0.48 },
    { scale: 0.92, quality: 0.4 },
    { scale: 0.8, quality: 0.34 },
    { scale: 0.68, quality: 0.28 },
    { scale: 0.56, quality: 0.24 },
    { scale: 0.45, quality: 0.2 },
    { scale: 0.36, quality: 0.16 },
  ];

  // Skip obviously oversized passes for very tight per-page budgets
  const budgetPerPageKB = targetLimitKB / Math.max(1, pageCount);
  let startIndex = 0;
  if (budgetPerPageKB < 35) startIndex = 5;
  else if (budgetPerPageKB < 60) startIndex = 3;
  else if (budgetPerPageKB < 110) startIndex = 1;

  let bestBytes: Uint8Array | null = null;
  let bestScale = 1;
  let bestQuality = 0.5;

  const totalPasses = passes.length - startIndex;

  for (let idx = startIndex; idx < passes.length; idx++) {
    const pass = passes[idx];
    const passNum = idx - startIndex + 1;
    onProgress?.(
      `Optimizing pass ${passNum}/${totalPasses} (${Math.round(pass.quality * 100)}% quality)…`,
      Math.min(94, Math.round(12 + (passNum / totalPasses) * 80))
    );

    const outDoc = await PDFDocument.create();
    for (let p = 1; p <= pageCount; p++) {
      const page = await pdfDoc.getPage(p);
      const rendered = await renderPdfPageToJpegBytes(page, pass.scale, pass.quality);
      const embedded = await outDoc.embedJpg(rendered.bytes);
      const outPage = outDoc.addPage([rendered.widthPt, rendered.heightPt]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: rendered.widthPt,
        height: rendered.heightPt,
      });
    }

    const pdfBytes = await outDoc.save({ useObjectStreams: true });
    if (!bestBytes || pdfBytes.byteLength < bestBytes.byteLength) {
      bestBytes = pdfBytes;
      bestScale = pass.scale;
      bestQuality = pass.quality;
    }

    if (pdfBytes.byteLength <= targetBytes) {
      bestBytes = pdfBytes;
      bestScale = pass.scale;
      bestQuality = pass.quality;
      break;
    }
  }

  await loadingTask.destroy();

  if (!bestBytes) {
    throw new Error('Could not generate compressed PDF.');
  }

  const blob = new Blob([bestBytes as unknown as BlobPart], { type: 'application/pdf' });
  const sizeKB = bytesToKB(blob.size);
  const meetsLimit = sizeKB <= targetLimitKB + 0.05;

  onProgress?.('Complete', 100);

  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeBytes: blob.size,
    sizeKB,
    originalSizeKB,
    pageCount,
    meetsLimit,
    scaleUsed: bestScale,
    qualityUsed: bestQuality,
    statusNote: meetsLimit
      ? `Compressed from ${originalSizeKB.toFixed(1)} KB to ${sizeKB.toFixed(1)} KB — strictly under ${targetLimitKB} KB.`
      : `Reduced to minimum readable ${sizeKB.toFixed(1)} KB. For ${pageCount} pages, consider selecting a higher limit.`,
  };
}

async function drawImageFileToJpegBytes(
  url: string,
  maxDimension: number,
  quality: number
): Promise<{ bytes: Uint8Array; width: number; height: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not read one of the selected image files.'));
    el.src = url;
  });

  const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(80, Math.round(img.naturalWidth * scale));
  const h = Math.max(80, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const binary = atob(dataUrl.split(',')[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { bytes, width: w, height: h };
}

/**
 * Merges multiple JPG/PNG marksheets into a single PDF strictly under targetLimitKB.
 */
export async function convertImagesToCompressedPdf(params: {
  images: MarksheetImageItem[];
  targetLimitKB: number;
  pageLayout: 'a4-portrait' | 'a4-landscape' | 'fit';
  onProgress?: (label: string, percent: number) => void;
}): Promise<ProcessedPdfResult> {
  const { images, targetLimitKB, pageLayout, onProgress } = params;
  if (images.length === 0) {
    throw new Error('Add at least one JPG or PNG image first.');
  }

  const targetBytes = Math.max(12 * 1024, Math.round(targetLimitKB * 1024));
  const originalSizeKB = images.reduce((sum, img) => sum + img.sizeKB, 0);

  const passes: Array<{ maxDim: number; quality: number }> = [
    { maxDim: 1800, quality: 0.85 },
    { maxDim: 1500, quality: 0.74 },
    { maxDim: 1300, quality: 0.64 },
    { maxDim: 1120, quality: 0.54 },
    { maxDim: 980, quality: 0.45 },
    { maxDim: 860, quality: 0.36 },
    { maxDim: 720, quality: 0.3 },
    { maxDim: 600, quality: 0.24 },
  ];

  const budgetPerPage = targetLimitKB / images.length;
  let startIdx = 0;
  if (budgetPerPage < 45) startIdx = 4;
  else if (budgetPerPage < 85) startIdx = 2;

  let bestBytes: Uint8Array | null = null;
  let bestQuality = 0.7;
  let bestScale = 1;

  for (let i = startIdx; i < passes.length; i++) {
    const pass = passes[i];
    const progress = Math.min(95, Math.round(12 + ((i - startIdx + 1) / (passes.length - startIdx)) * 82));
    onProgress?.(`Building PDF (${Math.round(pass.quality * 100)}% quality)…`, progress);

    const outDoc = await PDFDocument.create();

    for (const item of images) {
      const processed = await drawImageFileToJpegBytes(item.url, pass.maxDim, pass.quality);
      const jpg = await outDoc.embedJpg(processed.bytes);

      if (pageLayout === 'fit') {
        const page = outDoc.addPage([processed.width, processed.height]);
        page.drawImage(jpg, { x: 0, y: 0, width: processed.width, height: processed.height });
      } else {
        const a4W = pageLayout === 'a4-landscape' ? 841.89 : 595.28;
        const a4H = pageLayout === 'a4-landscape' ? 595.28 : 841.89;
        const margin = 20;
        const availW = a4W - margin * 2;
        const availH = a4H - margin * 2;
        const fitScale = Math.min(availW / processed.width, availH / processed.height);
        const drawW = processed.width * fitScale;
        const drawH = processed.height * fitScale;
        const x = (a4W - drawW) / 2;
        const y = (a4H - drawH) / 2;
        const page = outDoc.addPage([a4W, a4H]);
        page.drawImage(jpg, { x, y, width: drawW, height: drawH });
      }
    }

    const pdfBytes = await outDoc.save({ useObjectStreams: true });
    if (!bestBytes || pdfBytes.byteLength < bestBytes.byteLength) {
      bestBytes = pdfBytes;
      bestQuality = pass.quality;
      bestScale = pass.maxDim / 1800;
    }

    if (pdfBytes.byteLength <= targetBytes) {
      bestBytes = pdfBytes;
      bestQuality = pass.quality;
      bestScale = pass.maxDim / 1800;
      break;
    }
  }

  if (!bestBytes) {
    throw new Error('Could not build PDF from the selected images.');
  }

  const blob = new Blob([bestBytes as unknown as BlobPart], { type: 'application/pdf' });
  const sizeKB = bytesToKB(blob.size);
  const meetsLimit = sizeKB <= targetLimitKB + 0.05;

  onProgress?.('Complete', 100);

  return {
    blob,
    url: URL.createObjectURL(blob),
    sizeBytes: blob.size,
    sizeKB,
    originalSizeKB,
    pageCount: images.length,
    meetsLimit,
    scaleUsed: bestScale,
    qualityUsed: bestQuality,
    statusNote: meetsLimit
      ? `Merged ${images.length} ${images.length === 1 ? 'page' : 'pages'} into a ${sizeKB.toFixed(1)} KB PDF (under ${targetLimitKB} KB).`
      : `Merged ${images.length} pages to ${sizeKB.toFixed(1)} KB. Choose a higher limit for more pages.`,
  };
}

/**
 * Generates a realistic sample PDF marksheet on the fly so users can try
 * the PDF compressor immediately with one click.
 */
export async function createSampleMarksheetPdfFile(): Promise<File> {
  const doc = await PDFDocument.create();
  const canvas = document.createElement('canvas');
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Outer academic border
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, 1128, 1642);
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 3;
  ctx.strokeRect(72, 72, 1096, 1610);

  // Header
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 46px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SAMPLE STATEMENT OF MARKS', 620, 175);
  ctx.fillStyle = '#475569';
  ctx.font = '28px Arial, sans-serif';
  ctx.fillText('Secondary Examination — Demo Certificate for Compression Test', 620, 232);

  // Metadata lines
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('Candidate Name:  ROHIT KUMAR SHARMA', 120, 340);
  ctx.fillText('Roll Number:        24091847', 120, 396);
  ctx.fillText('Year of Passing:    2024', 120, 452);

  // Table header
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(120, 520, 1000, 68);
  ctx.strokeStyle = '#1e40af';
  ctx.lineWidth = 2;
  ctx.strokeRect(120, 520, 1000, 68);

  ctx.fillStyle = '#1e3a8a';
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillText('Subject', 150, 564);
  ctx.fillText('Max Marks', 670, 564);
  ctx.fillText('Marks Obtained', 880, 564);

  const subjects = [
    ['Mathematics', '100', '94'],
    ['Science', '100', '91'],
    ['English', '100', '88'],
    ['Hindi', '100', '90'],
    ['Social Science', '100', '89'],
  ];

  subjects.forEach((row, i) => {
    const y = 588 + i * 82;
    ctx.strokeStyle = '#cbd5e1';
    ctx.strokeRect(120, y, 1000, 82);
    ctx.fillStyle = '#0f172a';
    ctx.font = '28px Arial, sans-serif';
    ctx.fillText(row[0], 150, y + 51);
    ctx.fillText(row[1], 710, y + 51);
    ctx.fillText(row[2], 960, y + 51);
  });

  // Total row
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(120, 998, 1000, 84);
  ctx.strokeStyle = '#1e3a8a';
  ctx.strokeRect(120, 998, 1000, 84);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px Arial, sans-serif';
  ctx.fillText('TOTAL MARKS', 150, 1052);
  ctx.fillText('500', 710, 1052);
  ctx.fillText('452 (90.4%)', 895, 1052);

  // Add subtle high-frequency stamp area so the PDF starts > 250 KB for realistic compression demo
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(920, 1460, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('DEMO SAMPLE', 920, 1455);
  ctx.fillText('NOT OFFICIAL', 920, 1492);

  // Footer note
  ctx.fillStyle = '#64748b';
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('Generated locally in your browser by SarkariResize for testing PDF compression.', 620, 1630);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.96);
  const bin = atob(dataUrl.split(',')[1]);
  const jpgBytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) jpgBytes[i] = bin.charCodeAt(i);

  const embedded = await doc.embedJpg(jpgBytes);
  const page = doc.addPage([595.28, 841.89]);
  page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });

  const pdfBytes = await doc.save();
  return new File([pdfBytes as unknown as BlobPart], 'sample-marksheet.pdf', { type: 'application/pdf' });
}
