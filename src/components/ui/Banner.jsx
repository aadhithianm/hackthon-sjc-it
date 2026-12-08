import { cva } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

const bannerVariants = cva(
  'w-full border-b-2 border-[var(--rule-structural)] px-4 py-3 text-sm transition-colors duration-150',
  {
    variants: {
      variant: {
        signal: 'bg-[var(--signal)] text-[var(--signal-fg)]',
        wait: 'bg-[var(--surface)] text-[var(--ink)] border-l-4 border-l-[var(--wait)]',
        ok: 'bg-[var(--surface)] text-[var(--ink)] border-l-4 border-l-[var(--ok)]',
        neutral: 'bg-[var(--surface)] text-[var(--ink)]',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  }
);

export function Banner({
  variant = 'neutral',
  title,
  message,
  action,
  onDismiss,
  dismissLabel = 'Dismiss',
  className,
  role = 'alert',
}) {
  const isSignal = variant === 'signal';

  return (
    <div role={role} className={cn(bannerVariants({ variant }), className)}>
      <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          {title && <p className="font-semibold text-sm leading-snug">{title}</p>}
          {message && (
            <p className={cn('text-xs sm:text-sm', isSignal ? 'text-white/95' : 'text-[var(--ink-2)]')}>
              {message}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label={dismissLabel}
              className={cn(
                'h-8 w-8 inline-flex items-center justify-center rounded-[2px] border cursor-pointer transition-colors duration-150',
                isSignal
                  ? 'border-white/50 text-white hover:bg-white/15'
                  : 'border-[var(--rule)] text-[var(--ink)] hover:bg-[var(--bg)]'
              )}
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
