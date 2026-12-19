export type DimensionUnit = 'px' | 'cm' | 'mm' | 'in';

export type OutputFormat = 'jpg' | 'jpeg' | 'png';

export type ToolMode = 'photo' | 'pdf';

export type PdfSubMode = 'compress' | 'images-to-pdf';

export type DocumentKind = 'photo' | 'signature' | 'postcard';

export interface PresetVariant {
  id: string;
  label: string;
  kind: DocumentKind;
  width: number;
  height: number;
  unit: DimensionUnit;
  dpi: number;
  /** Exact target pixel dimensions calculated for crisp output */
  targetPxWidth: number;
  targetPxHeight: number;
  minPxBound?: number;
  maxPxBound?: number;
  minKB: number;
  maxKB: number;
  format: OutputFormat;
  sizeNote: string;
  dimensionNote: string;
  supportsNameDate?: boolean;
  defaultNameDateEnabled?: boolean;
  aspectLocked?: boolean;
}

export interface ExamPreset {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  route?: string;
  badgeText: string;
  variants: PresetVariant[];
  guidelines: string[];
}

export interface NameDateOptions {
  enabled: boolean;
  fullName: string;
  dateText: string;
  showDopPrefix: boolean;
}

export interface CropState {
  zoom: number;
  offsetX: number; // normalized fraction of viewport width (-1..1 range roughly)
  offsetY: number; // normalized fraction of viewport height
  rotation: number; // 0, 90, 180, 270
  enhanceSignature?: boolean;
  signatureThreshold?: number; // 110..210
}

export interface ProcessedImageResult {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  sizeBytes: number;
  sizeKB: number;
  format: OutputFormat;
  qualityUsed: number;
  paddedBytes: number;
  meetsRange: boolean;
  statusNote: string;
}

export interface ProcessedPdfResult {
  blob: Blob;
  url: string;
  sizeBytes: number;
  sizeKB: number;
  originalSizeKB: number;
  pageCount: number;
  meetsLimit: boolean;
  scaleUsed: number;
  qualityUsed: number;
  statusNote: string;
}

export interface MarksheetImageItem {
  id: string;
  file: File;
  name: string;
  url: string;
  sizeKB: number;
  width: number;
  height: number;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface SeoRouteConfig {
  path: string;
  pageTitle: string;
  metaDescription: string;
  h1: string;
  lead: string;
  mode: ToolMode;
  presetId?: string;
  variantId?: string;
  pdfSubMode?: PdfSubMode;
  pdfLimitKB?: number;
  specsTable?: { item: string; dimension: string; sizeLimit: string; format: string }[];
  faqs: FaqItem[];
  guideTitle?: string;
  guideSteps?: string[];
}
