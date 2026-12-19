import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { ExamPreset, SeoRouteConfig } from '../types/formready';

interface SeoContentSectionProps {
  route: SeoRouteConfig;
  activePreset: ExamPreset | null;
}

export function SeoContentSection({ route, activePreset }: SeoContentSectionProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const guidelines = activePreset?.guidelines ?? [
    'Verify your target dimensions (cm, mm, or px) and exact KB range from the exam notification.',
    'Use a bright, evenly lit plain background for passport photos and black ink on white paper for signatures.',
    'Enable Name & Date of Photo (DOP) when required by the exam commission.',
    'Confirm your downloaded file displays cleanly and sits inside the accepted KB limits before uploading.',
  ];

  const guideSteps = route.guideSteps ?? [
    'Click any one-click exam preset above (SSC, UPSC, Railway RRB, Bihar Police, NEET/CUET, PAN Card) or switch to Custom Size Mode.',
    'Upload your passport photo, signature scan, or PDF marksheet — every step runs inside your browser with zero uploads.',
    'Frame cleanly with drag & zoom, add optional Name & Date of Photo (DOP), or turn on Clean Paper Background for signatures.',
    'Check the live Before vs After KB badge and tap Download for an instant, portal-ready file.',
  ];

  return (
    <div className="space-y-14 mt-14">
      {/* Specification Summary Table (when route includes specsTable) */}
      {route.specsTable && route.specsTable.length > 0 && (
        <section aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Official upload specifications summary
          </h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3 px-4 font-semibold">Document</th>
                  <th className="py-3 px-4 font-semibold">Dimensions</th>
                  <th className="py-3 px-4 font-semibold">File Size Limit</th>
                  <th className="py-3 px-4 font-semibold">Format</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-800">
                {route.specsTable.map((row) => (
                  <tr key={row.item} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-medium">{row.item}</td>
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm tabular-nums text-slate-700">{row.dimension}</td>
                    <td className="py-3 px-4 font-mono text-xs sm:text-sm tabular-nums font-medium text-blue-800">{row.sizeLimit}</td>
                    <td className="py-3 px-4 text-slate-600">{row.format}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* How to Use & Exam Guidelines */}
      <section id="how-to-use" aria-labelledby="how-to-heading" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-4 border-t border-slate-200">
        <div className="lg:col-span-7">
          <h2 id="how-to-heading" className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {route.guideTitle ?? 'How to resize photos & PDFs in 4 quick steps'}
          </h2>
          <ol className="mt-5 space-y-4">
            {guideSteps.map((step, index) => (
              <li key={step} className="flex items-start gap-4">
                <span className="font-mono text-sm font-semibold text-blue-700 pt-0.5 tabular-nums shrink-0 w-6">
                  0{index + 1}.
                </span>
                <p className="text-sm sm:text-base leading-relaxed text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:col-span-5">
          <h3 className="font-display text-lg font-bold text-slate-900">
            {activePreset ? `${activePreset.shortName} checklist` : 'Quick quality checklist'}
          </h3>
          <ul className="mt-4 divide-y divide-slate-200 border-t border-b border-slate-200">
            {guidelines.map((tip) => (
              <li key={tip} className="py-3 text-sm leading-relaxed text-slate-700">
                {tip}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Route-specific FAQ Accordion */}
      {route.faqs.length > 0 && (
        <section aria-labelledby="faq-heading" className="pt-4 border-t border-slate-200">
          <h2 id="faq-heading" className="font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Frequently asked questions
          </h2>
          <div className="mt-5 divide-y divide-slate-200 border-t border-b border-slate-200">
            {route.faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    <span className="font-medium text-sm sm:text-base text-slate-900">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pb-4 pr-8 text-sm leading-relaxed text-slate-600 max-w-3xl">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
