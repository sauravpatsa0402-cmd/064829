import { FOOTER_PRESET_LINKS } from '../data/seoRoutes';

interface FooterProps {
  onNavigate: (path: string, scrollTarget?: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const linkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string, scrollTarget?: string) => {
    e.preventDefault();
    onNavigate(path, scrollTarget);
  };

  return (
    <footer className="border-t border-slate-200 bg-slate-50 mt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand column */}
          <div className="sm:col-span-2 lg:col-span-1">
            <a
              href="/"
              onClick={(e) => linkClick(e, '/')}
              className="font-display text-lg font-bold tracking-tight text-slate-900"
            >
              Sarkari<span className="text-blue-700">Resize</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 max-w-xs">
              Free browser-based photo, signature, and PDF utility built for Indian exam forms. Every file stays on your device.
            </p>
          </div>

          {/* Exam Photo Presets */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Photo & Signature Tools</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              {FOOTER_PRESET_LINKS.slice(0, 5).map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => linkClick(e, item.path)}
                    className="hover:text-blue-700 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* PDF Tools */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900">PDF Compression Tools</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <a href="/compress-pdf-under-100kb" onClick={(e) => linkClick(e, '/compress-pdf-under-100kb')} className="hover:text-blue-700 transition-colors">
                  Compress PDF Under 100 KB
                </a>
              </li>
              <li>
                <a href="/compress-pdf-under-200kb" onClick={(e) => linkClick(e, '/compress-pdf-under-200kb')} className="hover:text-blue-700 transition-colors">
                  Compress PDF Under 200 KB
                </a>
              </li>
              <li>
                <a href="/pdf-compressor" onClick={(e) => linkClick(e, '/pdf-compressor')} className="hover:text-blue-700 transition-colors">
                  Marksheet Images to PDF
                </a>
              </li>
              <li>
                <a href="/" onClick={(e) => linkClick(e, '/', 'custom-mode')} className="hover:text-blue-700 transition-colors">
                  Custom Size Resizer
                </a>
              </li>
            </ul>
          </div>

          {/* Trust & Policies */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Policies & Info</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>
                <a href="/privacy-policy" onClick={(e) => linkClick(e, '/privacy-policy')} className="hover:text-blue-700 transition-colors">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/disclaimer" onClick={(e) => linkClick(e, '/disclaimer')} className="hover:text-blue-700 transition-colors">
                  Disclaimer
                </a>
              </li>
              <li>
                <a href="/" onClick={(e) => linkClick(e, '/', 'how-to-use')} className="hover:text-blue-700 transition-colors">
                  How to Use Guide
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SarkariResize. All processing runs locally in your browser.</p>
          <p>Not affiliated with SSC, UPSC, RRB, CSBC, BPSC, NTA, NSDL, or UTIITSL.</p>
        </div>
      </div>
    </footer>
  );
}
