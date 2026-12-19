interface AdSlotProps {
  format?: 'leaderboard' | 'rectangle' | 'inline';
  label?: string;
}

/**
 * Clean, non-intrusive ad-ready slot placeholder spaced away from buttons
 * so future Google AdSense units fit cleanly without layout shifts.
 */
export function AdSlot({ format = 'leaderboard', label = 'Advertisement space' }: AdSlotProps) {
  const heightClass =
    format === 'rectangle'
      ? 'min-h-[220px]'
      : format === 'inline'
        ? 'min-h-[90px]'
        : 'min-h-[90px] sm:min-h-[100px]';

  return (
    <aside
      aria-label="Advertisement slot"
      className={`w-full rounded-xl border border-dashed border-slate-200 bg-slate-50/60 flex flex-col items-center justify-center px-4 py-3 text-center select-none ${heightClass}`}
    >
      <span className="text-[11px] font-medium tracking-wider text-slate-400">
        {label}
      </span>
      <span className="text-xs text-slate-400/90 mt-0.5 tabular-nums">
        {format === 'rectangle' ? '300 × 250 responsive slot' : '728 × 90 responsive banner slot'}
      </span>
    </aside>
  );
}
