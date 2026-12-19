import {
  AlertCircle,
  CheckCircle2,
  Download,
  ImagePlus,
  Move,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  convertToPixels,
  createSamplePortraitFile,
  createSampleSignatureFile,
  formatKBLabel,
  getFileExtension,
  prepareUploadedImageFile,
  processImageToTargetKB,
  sanitizeFileName,
} from '../lib/imageProcessor';
import type {
  CropState,
  DimensionUnit,
  ExamPreset,
  NameDateOptions,
  OutputFormat,
  PresetVariant,
  ProcessedImageResult,
} from '../types/formready';

interface PhotoResizerWorkspaceProps {
  selectedPreset: ExamPreset | null; // null = Custom Size Mode
  selectedVariantId: string;
  onSelectVariant: (variantId: string) => void;
  onExitCustomMode: () => void;
}

function getTodayFormatted(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function PhotoResizerWorkspace({
  selectedPreset,
  selectedVariantId,
  onSelectVariant,
}: PhotoResizerWorkspaceProps) {
  const isCustomMode = selectedPreset === null;

  const activeVariant: PresetVariant | null = useMemo(() => {
    if (!selectedPreset) return null;
    return selectedPreset.variants.find((v) => v.id === selectedVariantId) ?? selectedPreset.variants[0];
  }, [selectedPreset, selectedVariantId]);

  // Custom mode fields
  const [customWidth, setCustomWidth] = useState('3.5');
  const [customHeight, setCustomHeight] = useState('4.5');
  const [customUnit, setCustomUnit] = useState<DimensionUnit>('cm');
  const [customDpi, setCustomDpi] = useState('300');
  const [customMinKB, setCustomMinKB] = useState('20');
  const [customMaxKB, setCustomMaxKB] = useState('50');
  const [customFormat, setCustomFormat] = useState<OutputFormat>('jpg');

  // Active target dimensions & KB rules
  const targetSpec = useMemo(() => {
    if (!isCustomMode && activeVariant) {
      return {
        label: `${selectedPreset.shortName} ${activeVariant.label}`,
        kind: activeVariant.kind,
        widthPx: activeVariant.targetPxWidth,
        heightPx: activeVariant.targetPxHeight,
        displaySize: activeVariant.dimensionNote,
        minKB: activeVariant.minKB,
        maxKB: activeVariant.maxKB,
        format: activeVariant.format,
        supportsNameDate: activeVariant.supportsNameDate ?? activeVariant.kind !== 'signature',
        fileSlug: sanitizeFileName(`${selectedPreset.id}-${activeVariant.label}`),
      };
    }

    const dpiNum = Math.max(72, Math.min(600, Number(customDpi) || 300));
    const wNum = Math.max(0.5, Number(customWidth) || 3.5);
    const hNum = Math.max(0.5, Number(customHeight) || 4.5);
    const widthPx = Math.max(50, Math.min(3000, convertToPixels(wNum, customUnit, dpiNum)));
    const heightPx = Math.max(50, Math.min(3000, convertToPixels(hNum, customUnit, dpiNum)));
    const minKB = Math.max(0, Number(customMinKB) || 0);
    const maxKB = Math.max(minKB + 5, Number(customMaxKB) || 50);

    return {
      label: 'Custom Size Output',
      kind: widthPx / heightPx > 1.45 ? 'signature' : ('photo' as const),
      widthPx,
      heightPx,
      displaySize: `${wNum} × ${hNum} ${customUnit} (${widthPx} × ${heightPx} px)`,
      minKB,
      maxKB,
      format: customFormat,
      supportsNameDate: true,
      fileSlug: `custom-${widthPx}x${heightPx}-${maxKB}kb`,
    };
  }, [isCustomMode, activeVariant, selectedPreset, customWidth, customHeight, customUnit, customDpi, customMinKB, customMaxKB, customFormat]);

  // Source image state
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [sourceName, setSourceName] = useState<string>('');
  const [originalKB, setOriginalKB] = useState<number>(0);
  const [sourceDims, setSourceDims] = useState<{ w: number; h: number } | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Interactive crop / rotate / signature cleanup state
  const [crop, setCrop] = useState<CropState>({
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    enhanceSignature: false,
    signatureThreshold: 175,
  });

  // Name & Date of Photo (DOP) strip
  const [nameDate, setNameDate] = useState<NameDateOptions>({
    enabled: activeVariant?.defaultNameDateEnabled ?? false,
    fullName: '',
    dateText: getTodayFormatted(),
    showDopPrefix: true,
  });

  // Processed downloadable output
  const [result, setResult] = useState<ProcessedImageResult | null>(null);
  const resultUrlRef = useRef<string | null>(null);
  const sourceUrlRef = useRef<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewFrameRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{ active: boolean; startX: number; startY: number; baseX: number; baseY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
  });

  // Reset DOP default cleanly when switching preset variants
  useEffect(() => {
    setNameDate((prev) => ({
      ...prev,
      enabled: activeVariant?.defaultNameDateEnabled ?? false,
    }));
    setCrop((prev) => ({
      ...prev,
      offsetX: 0,
      offsetY: 0,
      zoom: 1,
      enhanceSignature: activeVariant?.kind === 'signature' ? prev.enhanceSignature : false,
    }));
  }, [activeVariant?.id]);

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
    };
  }, []);

  const loadFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload an image file (JPG, PNG, or WebP).');
      return;
    }
    setUploadError(null);
    setIsProcessing(true);
    try {
      const prepared = await prepareUploadedImageFile(file);
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current);
      sourceUrlRef.current = prepared.url;
      setSourceUrl(prepared.url);
      setSourceName(file.name);
      setOriginalKB(prepared.originalKB);
      setSourceDims({ w: prepared.width, h: prepared.height });
      setCrop((prev) => ({
        ...prev,
        zoom: 1,
        offsetX: 0,
        offsetY: 0,
        rotation: 0,
      }));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to read this image file.');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const handleLoadSample = useCallback(() => {
    const file = targetSpec.kind === 'signature' ? createSampleSignatureFile() : createSamplePortraitFile();
    void loadFile(file);
  }, [targetSpec.kind, loadFile]);

  // Debounced live re-compression whenever settings, crop, or DOP change
  useEffect(() => {
    if (!sourceUrl) {
      if (resultUrlRef.current) {
        URL.revokeObjectURL(resultUrlRef.current);
        resultUrlRef.current = null;
      }
      setResult(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setIsProcessing(true);
      try {
        const out = await processImageToTargetKB({
          sourceUrl,
          targetWidth: targetSpec.widthPx,
          targetHeight: targetSpec.heightPx,
          minKB: targetSpec.minKB,
          maxKB: targetSpec.maxKB,
          format: targetSpec.format,
          crop,
          nameDate: targetSpec.supportsNameDate
            ? nameDate
            : { enabled: false, fullName: '', dateText: '', showDopPrefix: true },
          padToMinKB: true,
        });
        if (cancelled) {
          URL.revokeObjectURL(out.url);
          return;
        }
        if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
        resultUrlRef.current = out.url;
        setResult(out);
      } catch (err) {
        if (!cancelled) {
          setUploadError(err instanceof Error ? err.message : 'Compression failed. Try another image.');
        }
      } finally {
        if (!cancelled) setIsProcessing(false);
      }
    }, 120);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    sourceUrl,
    targetSpec.widthPx,
    targetSpec.heightPx,
    targetSpec.minKB,
    targetSpec.maxKB,
    targetSpec.format,
    targetSpec.supportsNameDate,
    crop,
    nameDate,
  ]);

  // Pointer drag handlers for intuitive mouse & touch framing
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sourceUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: crop.offsetX,
      baseY: crop.offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active || !previewFrameRef.current) return;
    const rect = previewFrameRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragStateRef.current.startX) / Math.max(1, rect.width);
    const dy = (e.clientY - dragStateRef.current.startY) / Math.max(1, rect.height);
    setCrop((prev) => ({
      ...prev,
      offsetX: Math.max(-0.9, Math.min(0.9, dragStateRef.current.baseX + dx)),
      offsetY: Math.max(-0.9, Math.min(0.9, dragStateRef.current.baseY + dy)),
    }));
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
  };

  const handleDownload = () => {
    if (!result) return;
    const ext = getFileExtension(result.format);
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `${targetSpec.fileSlug}-${Math.round(result.sizeKB)}kb.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const previewAspectRatio = targetSpec.widthPx / Math.max(1, targetSpec.heightPx);
  const frameMaxWidth = targetSpec.kind === 'signature' ? 420 : targetSpec.kind === 'postcard' ? 270 : 280;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Top variant bar inside workspace */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-slate-50/70">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
            {targetSpec.label}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5 tabular-nums">
            <span>{targetSpec.displaySize}</span>
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            <span>
              {targetSpec.minKB > 0 ? `${targetSpec.minKB}–${targetSpec.maxKB} KB` : `Under ${targetSpec.maxKB} KB`}
            </span>
            <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
            <span className="uppercase">{targetSpec.format}</span>
          </p>
        </div>

        {/* Interactive variant segmented control (Photo / Signature / etc.) */}
        {!isCustomMode && selectedPreset && selectedPreset.variants.length > 1 && (
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto" role="tablist" aria-label="Document type">
            {selectedPreset.variants.map((variant) => {
              const active = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectVariant(variant.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[36px] ${
                    active ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Size Mode controls bar */}
      {isCustomMode && (
        <div id="custom-mode" className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-blue-50/40">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Width</span>
              <input
                type="number"
                step="0.1"
                min="1"
                value={customWidth}
                onChange={(e) => setCustomWidth(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Height</span>
              <input
                type="number"
                step="0.1"
                min="1"
                value={customHeight}
                onChange={(e) => setCustomHeight(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Unit</span>
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as DimensionUnit)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="px">Pixels (px)</option>
                <option value="cm">Centimeters (cm)</option>
                <option value="mm">Millimeters (mm)</option>
                <option value="in">Inches (in)</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Min KB</span>
              <input
                type="number"
                min="0"
                max="5000"
                value={customMinKB}
                onChange={(e) => setCustomMinKB(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Max KB</span>
              <input
                type="number"
                min="5"
                max="5000"
                value={customMaxKB}
                onChange={(e) => setCustomMaxKB(e.target.value)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Format</span>
              <select
                value={customFormat}
                onChange={(e) => setCustomFormat(e.target.value as OutputFormat)}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
              >
                <option value="jpg">JPG</option>
                <option value="jpeg">JPEG</option>
                <option value="png">PNG</option>
              </select>
            </label>
          </div>
          {customUnit !== 'px' && (
            <div className="mt-3 flex items-center gap-3 text-xs text-slate-600">
              <label className="inline-flex items-center gap-2">
                <span>DPI:</span>
                <input
                  type="number"
                  min="72"
                  max="600"
                  value={customDpi}
                  onChange={(e) => setCustomDpi(e.target.value)}
                  className="w-20 h-8 px-2 rounded-md border border-slate-300 bg-white font-mono tabular-nums text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </label>
              <span className="text-slate-500">300 DPI is standard for Indian exam uploads.</span>
            </div>
          )}
        </div>
      )}

      {/* Main split workspace: Upload/Crop preview on left, Controls & Download on right */}
      <div className="p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Upload / Live Crop Canvas */}
        <div className="lg:col-span-7 flex flex-col">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void loadFile(file);
              e.target.value = '';
            }}
          />

          {!sourceUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingFile(true);
              }}
              onDragLeave={() => setIsDraggingFile(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingFile(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void loadFile(file);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`min-h-[300px] sm:min-h-[340px] rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center transition-colors cursor-pointer ${
                isDraggingFile
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-500 hover:bg-blue-50/30'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                Upload your {targetSpec.kind === 'signature' ? 'signature scan' : 'photograph'}
              </h3>
              <p className="text-sm text-slate-600 mt-1.5 max-w-sm">
                Tap to select from gallery or drag and drop a JPG, PNG, or WebP file here.
              </p>

              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <span className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-700 text-white text-sm font-semibold">
                  <ImagePlus className="w-4 h-4" />
                  Choose Image
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLoadSample();
                  }}
                  className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium transition-colors cursor-pointer"
                >
                  Try Sample {targetSpec.kind === 'signature' ? 'Signature' : 'Photo'}
                </button>
              </div>

              <p className="mt-4 text-xs text-slate-500">
                Processed privately in your browser memory — zero uploads.
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {/* Interactive drag/zoom crop frame */}
              <div className="w-full rounded-xl bg-slate-100 border border-slate-200 p-4 sm:p-6 flex flex-col items-center justify-center min-h-[300px] sm:min-h-[340px]">
                <div
                  ref={previewFrameRef}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative w-full bg-white shadow-sm ring-1 ring-slate-300 overflow-hidden touch-none cursor-grab active:cursor-grabbing select-none"
                  style={{
                    maxWidth: `${frameMaxWidth}px`,
                    aspectRatio: `${previewAspectRatio}`,
                  }}
                  aria-label="Interactive crop preview. Drag to reposition image."
                >
                  {result?.url ? (
                    <img
                      src={result.url}
                      alt={`${targetSpec.label} resized preview`}
                      className="w-full h-full object-fill pointer-events-none select-none"
                      draggable={false}
                    />
                  ) : (
                    <img
                      src={sourceUrl}
                      alt="Uploaded preview"
                      className="w-full h-full object-cover pointer-events-none select-none"
                      draggable={false}
                    />
                  )}

                  {/* Subtle corner alignment ticks */}
                  <div className="pointer-events-none absolute inset-0 border border-blue-600/25" />
                  <div className="pointer-events-none absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-blue-700/70" />
                  <div className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-blue-700/70" />
                  <div className="pointer-events-none absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-blue-700/70" />
                  <div className="pointer-events-none absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-blue-700/70" />
                </div>

                <p className="mt-3 text-xs text-slate-600 inline-flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5 text-slate-500" />
                  Drag inside the frame to adjust position
                </p>
              </div>

              {/* Quick Crop & Rotate Toolbar */}
              <div className="w-full mt-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <label className="flex-1 flex items-center gap-3 text-xs font-medium text-slate-700">
                  <span className="shrink-0 w-10">Zoom</span>
                  <input
                    type="range"
                    min="0.6"
                    max="3"
                    step="0.02"
                    value={crop.zoom}
                    onChange={(e) => setCrop((prev) => ({ ...prev, zoom: Number(e.target.value) }))}
                    className="fr-slider flex-1"
                    aria-label="Zoom level"
                  />
                  <span className="font-mono tabular-nums text-slate-600 w-10 text-right">
                    {crop.zoom.toFixed(1)}×
                  </span>
                </label>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCrop((prev) => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Rotate 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setCrop((prev) => ({ ...prev, zoom: 1, offsetX: 0, offsetY: 0, rotation: 0 }))}
                    className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center px-3 min-h-[40px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Change
                  </button>
                </div>
              </div>

              {sourceName && sourceDims && (
                <p className="w-full mt-2 text-xs text-slate-500 truncate tabular-nums">
                  Original: {sourceName} · {sourceDims.w} × {sourceDims.h} px · {formatKBLabel(originalKB)}
                </p>
              )}
            </div>
          )}

          {uploadError && (
            <div className="mt-3 flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Right: Student Tools (DOP Strip, Signature Cleanup, Live KB Badge, Download) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Before vs After Size Readout */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span>File size summary</span>
              <span className="tabular-nums">
                Target: {targetSpec.minKB > 0 ? `${targetSpec.minKB}–${targetSpec.maxKB} KB` : `≤ ${targetSpec.maxKB} KB`}
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 pt-3 border-t border-slate-200">
              <div>
                <div className="text-xs text-slate-500">Before</div>
                <div className="font-mono text-lg sm:text-xl font-semibold text-slate-700 tabular-nums mt-0.5">
                  {sourceUrl ? formatKBLabel(originalKB) : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">After</div>
                <div className={`font-mono text-lg sm:text-xl font-semibold tabular-nums mt-0.5 ${
                  result ? (result.meetsRange ? 'text-emerald-700' : 'text-amber-700') : 'text-slate-400'
                }`}>
                  {isProcessing && sourceUrl ? 'Optimizing…' : result ? formatKBLabel(result.sizeKB) : '—'}
                </div>
              </div>
            </div>

            {result && (
              <div className={`mt-3 flex items-start gap-2 text-xs leading-snug pt-2.5 border-t border-slate-200 ${
                result.meetsRange ? 'text-emerald-800' : 'text-amber-800'
              }`}>
                {result.meetsRange ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                )}
                <span>
                  {result.statusNote} Output: <strong className="font-mono tabular-nums">{result.width}×{result.height} px</strong>.
                </span>
              </div>
            )}
          </div>

          {/* Add Name & Date on Photo Toggle */}
          {targetSpec.supportsNameDate && (
            <div className="border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <label htmlFor="dop-toggle" className="text-sm font-semibold text-slate-900 cursor-pointer block">
                    Add Name & Date on Photo
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Prints crisp black text on a white bottom strip (DOP).
                  </p>
                </div>
                <button
                  id="dop-toggle"
                  type="button"
                  role="switch"
                  aria-checked={nameDate.enabled}
                  onClick={() => setNameDate((prev) => ({ ...prev, enabled: !prev.enabled }))}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                    nameDate.enabled ? 'bg-blue-700' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                      nameDate.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {nameDate.enabled && (
                <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700">Full Name</span>
                    <input
                      type="text"
                      placeholder="e.g. ROHIT KUMAR"
                      value={nameDate.fullName}
                      onChange={(e) => setNameDate((prev) => ({ ...prev, fullName: e.target.value }))}
                      className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                    <label className="block">
                      <span className="text-xs font-medium text-slate-700">Date of Photo</span>
                      <input
                        type="text"
                        placeholder="DD/MM/YYYY"
                        value={nameDate.dateText}
                        onChange={(e) => setNameDate((prev) => ({ ...prev, dateText: e.target.value }))}
                        className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-700 h-10 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={nameDate.showDopPrefix}
                        onChange={(e) => setNameDate((prev) => ({ ...prev, showDopPrefix: e.target.checked }))}
                        className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span>Prefix with &ldquo;DOP:&rdquo;</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Signature Paper Cleanup Toggle */}
          <div className="border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <label htmlFor="sig-enhance-toggle" className="text-sm font-semibold text-slate-900 cursor-pointer inline-flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-blue-700 shrink-0" />
                  <span>Clean Paper Background</span>
                </label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Turns grey phone scans into crisp white paper & dark ink.
                </p>
              </div>
              <button
                id="sig-enhance-toggle"
                type="button"
                role="switch"
                aria-checked={Boolean(crop.enhanceSignature)}
                onClick={() => setCrop((prev) => ({ ...prev, enhanceSignature: !prev.enhanceSignature }))}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                  crop.enhanceSignature ? 'bg-blue-700' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    crop.enhanceSignature ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {crop.enhanceSignature && (
              <div className="mt-3">
                <label className="flex items-center gap-3 text-xs font-medium text-slate-700">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="shrink-0">Ink clarity</span>
                  <input
                    type="range"
                    min="115"
                    max="215"
                    value={crop.signatureThreshold ?? 175}
                    onChange={(e) => setCrop((prev) => ({ ...prev, signatureThreshold: Number(e.target.value) }))}
                    className="fr-slider flex-1"
                  />
                  <span className="font-mono tabular-nums text-slate-600 w-8 text-right">
                    {crop.signatureThreshold ?? 175}
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Primary Download CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!result || isProcessing}
              className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 text-white text-sm sm:text-base font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Download className="w-4 h-4 sm:w-5 sm:h-5" />
              {isProcessing && sourceUrl
                ? 'Optimizing Image…'
                : result
                  ? `Download ${result.format.toUpperCase()} (${result.sizeKB.toFixed(1)} KB)`
                  : `Upload image to download ${targetSpec.format.toUpperCase()}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
