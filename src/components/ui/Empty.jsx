import { cn } from '../../lib/utils';

export function Empty({ title, description, action, className }) {
  return (
    <div
      className={cn(
        'border-t border-b border-[var(--rule)] bg-[var(--surface)] py-8 px-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
        className
      )}
    >
      <div className="space-y-1 max-w-xl">
        <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
        {description && <p className="text-sm text-[var(--ink-2)]">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
