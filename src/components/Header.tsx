import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  currentPath: string;
  onNavigate: (path: string, scrollTarget?: string) => void;
}

export function Header({ currentPath, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Photo & Signature', path: '/', scrollTarget: 'tool-workspace' },
    { label: 'PDF Compressor', path: '/pdf-compressor', scrollTarget: 'tool-workspace' },
    { label: 'Exam Presets', path: currentPath === '/privacy-policy' || currentPath === '/disclaimer' ? '/' : currentPath, scrollTarget: 'exam-presets' },
    { label: 'How to Use', path: currentPath === '/privacy-policy' || currentPath === '/disclaimer' ? '/' : currentPath, scrollTarget: 'how-to-use' },
  ];

  const handleClick = (path: string, scrollTarget?: string) => {
    setMobileOpen(false);
    onNavigate(path, scrollTarget);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleClick('/');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 rounded"
        >
          Sarkari<span className="text-blue-700">Resize</span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive =
              (item.label === 'PDF Compressor' && currentPath.includes('pdf')) ||
              (item.label === 'Photo & Signature' && !currentPath.includes('pdf') && currentPath !== '/privacy-policy' && currentPath !== '/disclaimer');
            return (
              <a
                key={item.label}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleClick(item.path, item.scrollTarget);
                }}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded py-1 ${
                  isActive ? 'text-slate-900 underline underline-offset-8 decoration-blue-700 decoration-2' : ''
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (desktop) + mobile menu toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleClick(currentPath.includes('pdf') ? currentPath : '/', 'tool-workspace')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 cursor-pointer"
          >
            Start Resizing
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-lg text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down drawer */}
      {mobileOpen && (
        <nav className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1" aria-label="Mobile navigation">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleClick(item.path, item.scrollTarget);
              }}
              className="flex items-center min-h-[44px] px-3 rounded-lg text-base font-medium text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors"
            >
              {item.label}
            </a>
          ))}
          <button
            type="button"
            onClick={() => handleClick(currentPath.includes('pdf') ? currentPath : '/', 'tool-workspace')}
            className="w-full mt-2 min-h-[46px] flex items-center justify-center rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Start Resizing
          </button>
        </nav>
      )}
    </header>
  );
}
