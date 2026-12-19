import { FileText, Image as ImageIcon, Sliders } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdSlot } from './components/AdSlot';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { LegalPage } from './components/LegalPage';
import { PdfWorkspace } from './components/PdfWorkspace';
import { PhotoResizerWorkspace } from './components/PhotoResizerWorkspace';
import { SeoContentSection } from './components/SeoContentSection';
import { EXAM_PRESETS, findPresetById } from './data/presets';
import { SEO_ROUTES } from './data/seoRoutes';
import { applyRouteSeo } from './lib/seo';
import type { ToolMode } from './types/formready';

function normalizePath(rawPath: string): string {
  const cleaned = rawPath.replace(/\/+$/, '') || '/';
  return SEO_ROUTES[cleaned] ? cleaned : '/';
}

export function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => normalizePath(window.location.pathname));
  const route = SEO_ROUTES[currentPath] ?? SEO_ROUTES['/'];

  const [toolMode, setToolMode] = useState<ToolMode>(route.mode);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(route.presetId ?? 'ssc');
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    route.variantId ?? findPresetById(route.presetId ?? 'ssc')?.variants[0].id ?? 'ssc-photo'
  );

  // Sync URL & SEO tags whenever route changes
  useEffect(() => {
    applyRouteSeo(route);
  }, [route]);

  // Listen for browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const nextPath = normalizePath(window.location.pathname);
      const nextRoute = SEO_ROUTES[nextPath] ?? SEO_ROUTES['/'];
      setCurrentPath(nextPath);
      setToolMode(nextRoute.mode);
      if (nextRoute.presetId) {
        setSelectedPresetId(nextRoute.presetId);
        const preset = findPresetById(nextRoute.presetId);
        setSelectedVariantId(nextRoute.variantId ?? preset?.variants[0].id ?? '');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string, scrollTarget?: string) => {
    const nextPath = normalizePath(path);
    const nextRoute = SEO_ROUTES[nextPath] ?? SEO_ROUTES['/'];

    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(nextPath);
    setToolMode(nextRoute.mode);

    if (scrollTarget === 'custom-mode') {
      setToolMode('photo');
      setSelectedPresetId(null);
    } else if (nextRoute.presetId) {
      setSelectedPresetId(nextRoute.presetId);
      const preset = findPresetById(nextRoute.presetId);
      setSelectedVariantId(nextRoute.variantId ?? preset?.variants[0].id ?? '');
    }

    window.setTimeout(() => {
      if (scrollTarget) {
        const el = document.getElementById(scrollTarget);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 30);
  }, []);

  const handleSelectExamPreset = (presetId: string) => {
    const preset = findPresetById(presetId);
    if (!preset) return;
    setToolMode('photo');
    setSelectedPresetId(preset.id);
    setSelectedVariantId(preset.variants[0].id);

    // Update URL smoothly if this preset has a dedicated SEO route
    if (preset.route && window.location.pathname !== preset.route) {
      window.history.pushState({}, '', preset.route);
      setCurrentPath(preset.route);
    }

    document.getElementById('tool-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCustomMode = () => {
    setToolMode('photo');
    setSelectedPresetId(null);
    document.getElementById('tool-workspace')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePreset = useMemo(
    () => (selectedPresetId ? findPresetById(selectedPresetId) ?? null : null),
    [selectedPresetId]
  );

  const isLegalPage = currentPath === '/privacy-policy' || currentPath === '/disclaimer';

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header currentPath={currentPath} onNavigate={navigate} />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6">
        {isLegalPage ? (
          <LegalPage
            kind={currentPath === '/privacy-policy' ? 'privacy' : 'disclaimer'}
            onBack={() => navigate('/')}
          />
        ) : (
          <>
            {/* Hero Section */}
            <section className="pt-8 sm:pt-12 pb-6 sm:pb-8 text-center max-w-3xl mx-auto">
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ fontSize: 'clamp(1.85rem, 4vw, 2.85rem)', textWrap: 'balance' }}
              >
                {route.h1}
              </h1>

              {/* Requested clean trust line directly under hero heading (unboxed metadata typography) */}
              <p className="mt-3 text-xs sm:text-sm font-medium text-blue-800 tracking-normal">
                <span>100% Private</span>
                <span aria-hidden="true" className="mx-2 text-blue-300">•</span>
                <span>Files never leave your device</span>
                <span aria-hidden="true" className="mx-2 text-blue-300">•</span>
                <span>Instant Download</span>
                <span aria-hidden="true" className="mx-2 text-blue-300">•</span>
                <span>No Login</span>
              </p>

              <p className="mt-3.5 text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
                {route.lead}
              </p>

              {/* Primary Tool Switcher */}
              <div className="mt-6 inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200" role="tablist" aria-label="Choose tool">
                <button
                  type="button"
                  role="tab"
                  aria-selected={toolMode === 'photo'}
                  onClick={() => setToolMode('photo')}
                  className={`inline-flex items-center gap-2 px-4 sm:px-5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    toolMode === 'photo'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  Photo &amp; Signature
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={toolMode === 'pdf'}
                  onClick={() => setToolMode('pdf')}
                  className={`inline-flex items-center gap-2 px-4 sm:px-5 min-h-[42px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    toolMode === 'pdf'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  PDF Compressor
                </button>
              </div>
            </section>

            {/* One-Click Exam Presets Grid (Main Hook) */}
            <section id="exam-presets" aria-labelledby="presets-heading" className="pb-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-3.5">
                <h2 id="presets-heading" className="font-display text-sm sm:text-base font-semibold text-slate-900">
                  One-click exam presets
                </h2>
                <span className="text-xs text-slate-500">
                  Tap an exam to auto-fill exact dimensions &amp; KB limits
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {EXAM_PRESETS.map((preset) => {
                  const isSelected = toolMode === 'photo' && selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectExamPreset(preset.id)}
                      className={`text-left rounded-xl border p-3 sm:p-3.5 transition-colors cursor-pointer min-h-[76px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                        isSelected
                          ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                          : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50/80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className={`font-display text-xs sm:text-sm font-semibold leading-snug ${isSelected ? 'text-blue-900' : 'text-slate-900'}`}>
                          {preset.shortName}
                        </span>
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-600 mt-1 line-clamp-1">
                        {preset.subtitle}
                      </p>
                      <p className={`font-mono text-[11px] tabular-nums mt-1.5 ${isSelected ? 'text-blue-800 font-medium' : 'text-slate-500'}`}>
                        {preset.badgeText}
                      </p>
                    </button>
                  );
                })}

                {/* Custom Size Mode */}
                <button
                  type="button"
                  onClick={handleSelectCustomMode}
                  className={`text-left rounded-xl border p-3 sm:p-3.5 transition-colors cursor-pointer min-h-[76px] col-span-2 sm:col-span-3 lg:col-span-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                    toolMode === 'photo' && selectedPresetId === null
                      ? 'border-blue-700 bg-blue-50/70 ring-1 ring-blue-700'
                      : 'border-slate-200 bg-white hover:border-blue-400 hover:bg-slate-50/80'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sliders className={`w-4 h-4 shrink-0 ${toolMode === 'photo' && selectedPresetId === null ? 'text-blue-700' : 'text-slate-600'}`} />
                    <span className={`font-display text-xs sm:text-sm font-semibold ${toolMode === 'photo' && selectedPresetId === null ? 'text-blue-900' : 'text-slate-900'}`}>
                      Custom Size Mode
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-600 mt-1">
                    Type exact Width × Height in px, cm, or mm, custom KB limits, and JPG / PNG / JPEG output.
                  </p>
                </button>
              </div>
            </section>

            {/* Primary Interactive Workspace */}
            <section id="tool-workspace" aria-label="Resizer and compressor tool" className="scroll-mt-20">
              {toolMode === 'photo' ? (
                <PhotoResizerWorkspace
                  selectedPreset={activePreset}
                  selectedVariantId={selectedVariantId}
                  onSelectVariant={setSelectedVariantId}
                  onExitCustomMode={() => handleSelectExamPreset('ssc')}
                />
              ) : (
                <PdfWorkspace
                  initialSubMode={route.pdfSubMode ?? 'compress'}
                  initialLimitKB={route.pdfLimitKB ?? 200}
                />
              )}
            </section>

            {/* Clean non-intrusive ad-friendly slot between tool and guides */}
            <div className="mt-10">
              <AdSlot format="leaderboard" />
            </div>

            {/* Route-specific Specs Table, How-to-Use & FAQs */}
            <SeoContentSection route={route} activePreset={activePreset} />

            {/* Secondary bottom ad-friendly slot spaced cleanly above footer */}
            <div className="mt-12">
              <AdSlot format="inline" label="Advertisement space" />
            </div>
          </>
        )}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}

export default App;
