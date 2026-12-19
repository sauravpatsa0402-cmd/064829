import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileText,
  Images,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PDF_LIMIT_OPTIONS } from '../data/presets';
import { createSamplePortraitFile, formatKBLabel, sanitizeFileName } from '../lib/imageProcessor';
import {
  compressPdfUnderLimit,
  convertImagesToCompressedPdf,
  createSampleMarksheetPdfFile,
} from '../lib/pdfProcessor';
import type { MarksheetImageItem, PdfSubMode, ProcessedPdfResult } from '../types/formready';

interface PdfWorkspaceProps {
  initialSubMode?: PdfSubMode;
  initialLimitKB?: number;
}

export function PdfWorkspace({ initialSubMode = 'compress', initialLimitKB = 100 }: PdfWorkspaceProps) {
  const [subMode, setSubMode] = useState<PdfSubMode>(initialSubMode);
  const [limitKB, setLimitKB] = useState<number>(initialLimitKB);
  const [customLimitInput, setCustomLimitInput] = useState<string>(String(initialLimitKB));
  const [pageLayout, setPageLayout] = useState<'a4-portrait' | 'a4-landscape' | 'fit'>('a4-portrait');

  // PDF Compress state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);

  // Images to PDF state
  const [marksheetImages, setMarksheetImages] = useState<MarksheetImageItem[]>([]);
  const [isDraggingImages, setIsDraggingImages] = useState(false);

  // Shared progress & output state
  const [isWorking, setIsWorking] = useState(false);
  const [progressLabel, setProgressLabel] = useState('');
  const [progressPct, setProgressPct] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ProcessedPdfResult | null>(null);

  const resultUrlRef = useRef<string | null>(null);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const imagesRef = useRef<MarksheetImageItem[]>([]);

  useEffect(() => {
    setSubMode(initialSubMode);
  }, [initialSubMode]);

  useEffect(() => {
    setLimitKB(initialLimitKB);
    setCustomLimitInput(String(initialLimitKB));
  }, [initialLimitKB]);

  useEffect(() => {
    imagesRef.current = marksheetImages;
  }, [marksheetImages]);

  useEffect(() => {
    return () => {
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      imagesRef.current.forEach((img) => URL.revokeObjectURL(img.url));
    };
  }, []);

  const clearResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = null;
    }
    setResult(null);
    setErrorMsg(null);
  };

  const selectLimit = (kb: number) => {
    setLimitKB(kb);
    setCustomLimitInput(String(kb));
    clearResult();
  };

  const handleCompressPdf = async (fileToCompress?: File) => {
    const targetFile = fileToCompress ?? pdfFile;
    if (!targetFile) {
      setErrorMsg('Please select a PDF file first.');
      return;
    }
    clearResult();
    setIsWorking(true);
    setProgressPct(5);
    setProgressLabel('Preparing PDF…');

    try {
      const out = await compressPdfUnderLimit({
        file: targetFile,
        targetLimitKB: Math.max(20, limitKB),
        onProgress: (label, pct) => {
          setProgressLabel(label);
          setProgressPct(pct);
        },
      });
      resultUrlRef.current = out.url;
      setResult(out);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not process this PDF. Make sure it is not password-protected.'
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handlePdfPicked = (file: File) => {
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setErrorMsg('Please choose a valid .pdf document.');
      return;
    }
    setPdfFile(file);
    clearResult();
  };

  const handleLoadSamplePdf = async () => {
    setErrorMsg(null);
    setIsWorking(true);
    setProgressLabel('Creating sample marksheet PDF…');
    setProgressPct(20);
    try {
      const sample = await createSampleMarksheetPdfFile();
      setPdfFile(sample);
      setIsWorking(false);
      await handleCompressPdf(sample);
    } catch (err) {
      setIsWorking(false);
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate sample PDF.');
    }
  };

  const addImageFiles = async (files: FileList | File[]) => {
    setErrorMsg(null);
    clearResult();
    const list = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (list.length === 0) {
      setErrorMsg('Please select JPG, PNG, or WebP images.');
      return;
    }

    const loaded: MarksheetImageItem[] = [];
    for (const file of list) {
      const url = URL.createObjectURL(file);
      try {
        const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
          img.onerror = () => reject(new Error('Invalid image'));
          img.src = url;
        });
        loaded.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          name: file.name,
          url,
          sizeKB: file.size / 1024,
          width: dims.w,
          height: dims.h,
        });
      } catch {
        URL.revokeObjectURL(url);
      }
    }

    setMarksheetImages((prev) => [...prev, ...loaded]);
  };

  const handleLoadSampleImages = async () => {
    const sample1 = createSamplePortraitFile();
    const dt = [sample1];
    await addImageFiles(dt);
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= marksheetImages.length) return;
    setMarksheetImages((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
    clearResult();
  };

  const removeImage = (id: string) => {
    setMarksheetImages((prev) => {
      const item = prev.find((i) => i.id === id);
      if (item) URL.revokeObjectURL(item.url);
      return prev.filter((i) => i.id !== id);
    });
    clearResult();
  };

  const handleBuildImagesPdf = async () => {
    if (marksheetImages.length === 0) {
      setErrorMsg('Please add at least one JPG or PNG marksheet image.');
      return;
    }
    clearResult();
    setIsWorking(true);
    setProgressPct(8);
    setProgressLabel('Merging images into PDF…');

    try {
      const out = await convertImagesToCompressedPdf({
        images: marksheetImages,
        targetLimitKB: Math.max(20, limitKB),
        pageLayout,
        onProgress: (label, pct) => {
          setProgressLabel(label);
          setProgressPct(pct);
        },
      });
      resultUrlRef.current = out.url;
      setResult(out);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to build PDF from images.');
    } finally {
      setIsWorking(false);
    }
  };

  const handleDownloadResult = () => {
    if (!result) return;
    const base =
      subMode === 'compress' && pdfFile
        ? sanitizeFileName(pdfFile.name.replace(/\.pdf$/i, ''))
        : 'marksheets-merged';
    const a = document.createElement('a');
    a.href = result.url;
    a.download = `${base}-under-${limitKB}kb.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
      {/* Sub-mode tabs: Compress PDF vs Marksheet Images to PDF */}
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900">
            {subMode === 'compress' ? 'Compress PDF Under Target Limit' : 'Convert Marksheet Images to PDF'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Runs privately in your browser using client-side PDF rendering. Zero uploads.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto" role="tablist" aria-label="PDF tool mode">
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'compress'}
            onClick={() => {
              setSubMode('compress');
              clearResult();
            }}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subMode === 'compress' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Compress PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subMode === 'images-to-pdf'}
            onClick={() => {
              setSubMode('images-to-pdf');
              clearResult();
            }}
            className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              subMode === 'images-to-pdf' ? 'bg-white text-blue-800 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Images className="w-3.5 h-3.5" />
            Images to PDF
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-6 space-y-6">
        {/* Target KB Limit Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-sm font-semibold text-slate-900">Maximum PDF size limit</div>
            <div className="text-xs text-slate-500 mt-0.5">Choose a common portal limit or type any custom KB target.</div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {PDF_LIMIT_OPTIONS.map((opt) => {
              const active = limitKB === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => selectLimit(opt)}
                  className={`px-3.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold tabular-nums border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400 hover:text-blue-700'
                  }`}
                >
                  {opt} KB
                </button>
              );
            })}

            <div className="inline-flex items-center gap-1.5 ml-1">
              <input
                type="number"
                min="20"
                max="5000"
                value={customLimitInput}
                onChange={(e) => {
                  setCustomLimitInput(e.target.value);
                  const num = Number(e.target.value);
                  if (Number.isFinite(num) && num >= 20) {
                    setLimitKB(Math.round(num));
                    clearResult();
                  }
                }}
                aria-label="Custom PDF limit in KB"
                className="w-20 h-10 px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <span className="text-xs font-medium text-slate-600">KB</span>
            </div>
          </div>
        </div>

        {/* Mode 1: Compress existing PDF */}
        {subMode === 'compress' ? (
          <div className="space-y-5">
            <input
              ref={pdfInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handlePdfPicked(file);
                e.target.value = '';
              }}
            />

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPdf(true);
              }}
              onDragLeave={() => setIsDraggingPdf(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingPdf(false);
                const file = e.dataTransfer.files?.[0];
                if (file) handlePdfPicked(file);
              }}
              onClick={() => pdfInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  pdfInputRef.current?.click();
                }
              }}
              className={`min-h-[210px] rounded-xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                isDraggingPdf
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/60 hover:border-blue-500 hover:bg-blue-50/30'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                <FileText className="w-6 h-6" />
              </div>
              {pdfFile ? (
                <>
                  <h3 className="font-display text-base font-semibold text-slate-900 break-all max-w-md">
                    {pdfFile.name}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 tabular-nums">
                    Original size: {formatKBLabel(pdfFile.size / 1024)} · Click to replace PDF
                  </p>
                </>
              ) : (
                <>
                  <h3 className="font-display text-base sm:text-lg font-semibold text-slate-900">
                    Select PDF document to compress
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 max-w-sm">
                    Works with marksheets, caste certificates, Aadhaar, and multi-page scanned PDFs.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <span className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-700 text-white text-sm font-semibold">
                      <Upload className="w-4 h-4" />
                      Choose PDF
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleLoadSamplePdf();
                      }}
                      className="inline-flex items-center px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                    >
                      Try Sample Marksheet PDF
                    </button>
                  </div>
                </>
              )}
            </div>

            {pdfFile && (
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleCompressPdf()}
                  disabled={isWorking}
                  className="flex-1 sm:flex-none min-w-[220px] min-h-[48px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isWorking ? 'Compressing PDF…' : `Compress Under ${limitKB} KB`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPdfFile(null);
                    clearResult();
                  }}
                  className="min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                >
                  Remove File
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Mode 2: Multiple Marksheet Images to Compressed PDF */
          <div className="space-y-5">
            <input
              ref={imgInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                if (e.target.files) void addImageFiles(e.target.files);
                e.target.value = '';
              }}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-slate-700 font-medium">
                {marksheetImages.length === 0
                  ? 'Add 1 or more JPG/PNG marksheets to merge into one PDF.'
                  : `${marksheetImages.length} ${marksheetImages.length === 1 ? 'page' : 'pages'} added · Use arrows to reorder`}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                <span>Page layout</span>
                <select
                  value={pageLayout}
                  onChange={(e) => {
                    setPageLayout(e.target.value as 'a4-portrait' | 'a4-landscape' | 'fit');
                    clearResult();
                  }}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="a4-portrait">A4 Portrait</option>
                  <option value="a4-landscape">A4 Landscape</option>
                  <option value="fit">Fit to Image</option>
                </select>
              </label>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingImages(true);
              }}
              onDragLeave={() => setIsDraggingImages(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingImages(false);
                if (e.dataTransfer.files) void addImageFiles(e.dataTransfer.files);
              }}
              className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
                isDraggingImages ? 'border-blue-600 bg-blue-50/60' : 'border-slate-300 bg-slate-50/60'
              }`}
            >
              {marksheetImages.length === 0 ? (
                <div className="py-6 text-center flex flex-col items-center">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center mb-3">
                    <Images className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Drop marksheet photos here
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 max-w-sm">
                    Select 10th, 12th, graduation, or ID photos in JPG or PNG to bundle into one PDF.
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => imgInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold cursor-pointer"
                    >
                      <Upload className="w-4 h-4" />
                      Add Marksheet Images
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLoadSampleImages()}
                      className="inline-flex items-center px-4 py-2.5 min-h-[44px] rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                    >
                      Add Sample Image
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {marksheetImages.map((item, idx) => (
                      <div key={item.id} className="bg-white border border-slate-200 rounded-xl p-3 flex items-center gap-3">
                        <img
                          src={item.url}
                          alt={item.name}
                          className="w-12 h-16 rounded-md object-cover border border-slate-200 shrink-0 bg-slate-100"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900">Page {idx + 1}</div>
                          <div className="text-xs text-slate-600 truncate mt-0.5">{item.name}</div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                            {formatKBLabel(item.sizeKB)}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                            aria-label={`Move page ${idx + 1} up`}
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === marksheetImages.length - 1}
                            className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600 cursor-pointer"
                            aria-label={`Move page ${idx + 1} down`}
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeImage(item.id)}
                            className="p-1.5 rounded hover:bg-red-50 text-red-600 cursor-pointer"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleBuildImagesPdf()}
                      disabled={isWorking}
                      className="flex-1 sm:flex-none min-w-[230px] min-h-[48px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white text-sm font-semibold cursor-pointer"
                    >
                      {isWorking ? 'Creating PDF…' : `Merge to PDF Under ${limitKB} KB`}
                    </button>
                    <button
                      type="button"
                      onClick={() => imgInputRef.current?.click()}
                      className="min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium cursor-pointer"
                    >
                      Add More Images
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Progress Bar */}
        {isWorking && (
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-medium text-blue-900 mb-2">
              <span>{progressLabel || 'Processing…'}</span>
              <span className="font-mono tabular-nums">{progressPct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-blue-100 overflow-hidden">
              <div
                className="h-full bg-blue-700 transition-transform duration-200 origin-left"
                style={{ transform: `scaleX(${Math.max(0.05, progressPct / 100)})` }}
              />
            </div>
          </div>
        )}

        {/* Error notice */}
        {errorMsg && (
          <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3" role="alert">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Result Summary & Download */}
        {result && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className={`inline-flex items-center gap-2 text-sm font-semibold ${result.meetsLimit ? 'text-emerald-800' : 'text-amber-800'}`}>
                {result.meetsLimit ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                )}
                <span>{result.meetsLimit ? 'Ready for upload' : 'Minimum size reached'}</span>
              </div>
              <p className="text-sm text-slate-700">{result.statusNote}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 font-mono tabular-nums pt-0.5">
                <span>Before: {formatKBLabel(result.originalSizeKB)}</span>
                <span aria-hidden="true">→</span>
                <span className={result.meetsLimit ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                  After: {formatKBLabel(result.sizeKB)}
                </span>
                <span>· {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDownloadResult}
              className="min-h-[48px] px-6 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download PDF ({result.sizeKB.toFixed(1)} KB)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
