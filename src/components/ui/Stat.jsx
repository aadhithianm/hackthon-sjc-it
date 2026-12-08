import { cn } from '../../lib/utils';

export function Stat({ label, value, hint, tone = 'default', className }) {
  return (
    <div
      className={cn(
        'border-t-2 border-[var(--rule-structural)] pt-2.5 pb-1 min-w-0',
        tone === 'signal' && 'border-t-[var(--signal)]',
        tone === 'ok' && 'border-t-[var(--ok)]',
        className
      )}
    >
      <p className="text-xs font-medium text-[var(--ink-3)] truncate">{label}</p>
      <p
        className={cn(
          'font-mono-tabular text-[28px] font-semibold leading-tight mt-1',
          tone === 'signal' ? 'text-[var(--signal)]' : 'text-[var(--ink)]'
        )}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-[var(--ink-2)] mt-0.5 truncate">{hint}</p>}
    </div>
  );
}
