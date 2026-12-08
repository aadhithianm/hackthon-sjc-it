import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[2px] border border-[var(--rule)] bg-[var(--surface)] px-2 py-0.5 text-xs font-medium text-[var(--ink)] whitespace-nowrap',
  {
    variants: {
      variant: {
        critical: 'border-[var(--signal)] text-[var(--ink)] font-semibold',
        urgent: 'border-[var(--wait)] text-[var(--ink)]',
        normal: 'border-[var(--rule)] text-[var(--ink-2)]',
        open: 'border-[var(--rule)] text-[var(--ink)]',
        matched: 'border-[var(--info)] text-[var(--ink)]',
        in_progress: 'border-[var(--info)] text-[var(--ink)]',
        fulfilled: 'border-[var(--ok)] text-[var(--ink)]',
        expired: 'border-[var(--rule)] text-[var(--ink-3)]',
        cancelled: 'border-[var(--rule)] text-[var(--ink-3)]',
        default: 'border-[var(--rule)] text-[var(--ink-2)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const MARKER_CLASSES = {
  critical: 'bg-[var(--signal)]',
  urgent: 'bg-[var(--wait)]',
  normal: 'bg-[var(--ok)]',
  open: 'bg-[var(--wait)]',
  matched: 'bg-[var(--info)]',
  in_progress: 'bg-[var(--info)]',
  fulfilled: 'bg-[var(--ok)]',
  expired: 'bg-[var(--ink-3)]',
  cancelled: 'bg-[var(--ink-3)]',
  default: 'bg-[var(--ink-2)]',
};

export function Badge({ className, variant = 'default', children, ...props }) {
  const markerColor = MARKER_CLASSES[variant] || MARKER_CLASSES.default;

  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      <span
        aria-hidden="true"
        className={cn('inline-block w-2 h-2 shrink-0 rounded-[1px]', markerColor)}
      />
      <span>{children}</span>
    </span>
  );
}
