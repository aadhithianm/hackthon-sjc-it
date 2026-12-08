import { cn } from '../../lib/utils';

export function Segmented({
  options = [],
  value,
  onChange,
  ariaLabel,
  variant = 'boxed',
  className,
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        variant === 'boxed'
          ? 'inline-flex w-fit items-center border border-[var(--ink)] rounded-[2px] bg-[var(--surface)] divide-x divide-[var(--ink)]'
          : 'inline-flex w-fit items-center gap-4 border-b border-[var(--rule)] overflow-x-auto max-w-full',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        if (variant === 'underline') {
          return (
            <button
              key={String(opt.value)}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={cn(
                'py-2 text-xs sm:text-sm whitespace-nowrap border-b-2 -mb-[1px] transition-colors duration-150 cursor-pointer',
                active
                  ? 'border-[var(--ink)] text-[var(--ink)] font-semibold'
                  : 'border-transparent text-[var(--ink-3)] hover:text-[var(--ink)]'
              )}
            >
              {opt.label}
            </button>
          );
        }

        return (
          <button
            key={String(opt.value)}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'h-8 px-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer',
              active
                ? 'bg-[var(--ink)] text-[var(--surface)]'
                : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--bg)]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
