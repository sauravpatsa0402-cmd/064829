import { ArrowLeft } from 'lucide-react';

interface LegalPageProps {
  kind: 'privacy' | 'disclaimer';
  onBack: () => void;
}

export function LegalPage({ kind, onBack }: LegalPageProps) {
  return (
    <article className="max-w-3xl mx-auto py-8 sm:py-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer min-h-[40px]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to SarkariResize Tools
      </button>

      {kind === 'privacy' ? (
        <div className="space-y-5 text-slate-700 leading-relaxed">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 2026</p>

          <section className="space-y-2 pt-2 border-t border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              100% Client-Side File Processing
            </h2>
            <p>
              SarkariResize is designed so your personal photographs, handwritten signatures, Aadhaar cards, caste certificates, and academic marksheets never leave your device. Every crop, Name &amp; Date overlay, JPEG compression pass, and PDF merge executes strictly inside your browser memory using HTML5 Canvas, browser-image-compression, pdf-lib, and pdfjs-dist.
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              No Uploads, No Accounts, No File Storage
            </h2>
            <p>
              We do not require login, registration, email addresses, or cloud uploads. Closing or refreshing your browser tab permanently clears your working image and PDF buffers from memory.
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Advertising &amp; Cookies
            </h2>
            <p>
              To keep SarkariResize free for students, reserved display ad slots are included in the page layout. If third-party advertising networks (such as Google AdSense) are enabled later, they may use standard cookies according to their own privacy policies to serve relevant ads. Ad scripts never have access to your selected files.
            </p>
          </section>
        </div>
      ) : (
        <div className="space-y-5 text-slate-700 leading-relaxed">
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            Disclaimer
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 2026</p>

          <section className="space-y-2 pt-2 border-t border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Independent Student Utility
            </h2>
            <p>
              SarkariResize is an independent web utility created to help applicants resize documents easily. SarkariResize is not affiliated with, endorsed by, or officially connected to SSC, UPSC, Railway Recruitment Boards (RRB), CSBC Bihar Police, BPSC, NTA (NEET/CUET), NSDL/Protean, UTIITSL, or any government body.
            </p>
          </section>

          <section className="space-y-2 pt-2 border-t border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Verify Official Exam Notifications
            </h2>
            <p>
              Official recruitment boards occasionally update photograph dimensions, background colors, Name &amp; Date requirements, and file size limits between exam cycles. Always review the latest official notification PDF for your specific examination before submitting your final online application.
            </p>
          </section>
        </div>
      )}
    </article>
  );
}
