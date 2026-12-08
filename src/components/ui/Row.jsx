import { cn } from '../../lib/utils';

export function Row({
  bloodGroup,
  title,
  subtitle,
  meta,
  status,
  actions,
  expanded,
  onClick,
  selected = false,
  className,
  style,
}) {
  const interactive = typeof onClick === 'function';

  return (
    <div
      className={cn(
        'border-b border-[var(--rule)] bg-[var(--surface)] transition-colors duration-150 ease-out',
        interactive ? 'hover:bg-[var(--bg)] cursor-pointer' : 'hover:bg-[var(--bg)]',
        selected && 'bg-[var(--bg)] border-l-2 border-l-[var(--ink)]',
        className
      )}
      style={style}
    >
      <div
        onClick={onClick}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onClick(e);
                }
              }
            : undefined
        }
        className="grid grid-cols-[64px_minmax(0,1fr)] md:grid-cols-[76px_minmax(0,1.5fr)_minmax(110px,0.8fr)_auto_auto] items-center gap-x-4 gap-y-2.5 px-3 sm:px-4 py-3.5"
      >
        {/* Column 1: Blood group typographic monogram */}
        <div className="row-span-2 md:row-span-1 flex items-center justify-start">
          <span className="font-mono-tabular font-semibold text-[32px] sm:text-[40px] leading-none tracking-[-0.02em] text-[var(--ink)] select-none">
            {bloodGroup}
          </span>
        </div>

        {/* Column 2: Hospital + area */}
        <div className="min-w-0">
          <div className="text-sm sm:text-base font-semibold text-[var(--ink)] truncate">
            {title}
          </div>
          {subtitle && (
            <div className="text-xs sm:text-sm text-[var(--ink-2)] truncate mt-0.5">
              {subtitle}
            </div>
          )}
        </div>

        {/* Column 3: Units · Age / Distance */}
        <div className="col-start-2 md:col-start-auto text-xs font-mono-tabular text-[var(--ink-2)] whitespace-nowrap">
          {meta}
        </div>

        {/* Column 4: Status markers */}
        <div className="col-start-2 md:col-start-auto flex flex-wrap items-center gap-1.5">
          {status}
        </div>

        {/* Column 5: Actions */}
        {actions && (
          <div
            className="col-span-2 md:col-span-1 flex flex-wrap items-center justify-start md:justify-end gap-2 pt-1 md:pt-0"
            onClick={(e) => e.stopPropagation()}
          >
            {actions}
          </div>
        )}
      </div>

      {expanded && (
        <div className="px-3 sm:px-4 pb-4 pt-2 border-t border-[var(--rule)] bg-[var(--bg)]">
          {expanded}
        </div>
      )}
    </div>
  );
}
