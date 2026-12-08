import { cva } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-[2px] text-sm font-medium whitespace-nowrap transition-colors duration-150 ease-out disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--ink)] text-[var(--surface)] border border-[var(--ink)] hover:opacity-90',
        signal:
          'bg-[var(--signal)] text-[var(--signal-fg)] border border-[var(--signal)] hover:bg-[var(--signal-hover)]',
        outline:
          'bg-[var(--surface)] text-[var(--ink)] border border-[var(--ink)] hover:bg-[var(--bg)]',
        secondary:
          'bg-[var(--bg)] text-[var(--ink)] border border-[var(--rule)] hover:border-[var(--ink)]',
        ghost:
          'bg-transparent text-[var(--ink-2)] border border-transparent hover:text-[var(--ink)] hover:bg-[var(--bg)]',
        ok:
          'bg-[var(--ok)] text-white border border-[var(--ok)] hover:opacity-90',
        link:
          'bg-transparent text-[var(--ink)] underline underline-offset-4 decoration-[var(--ink)] hover:text-[var(--signal)] hover:decoration-[var(--signal)] !px-0 !h-auto',
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-5 text-base',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export function Button({ className, variant, size, type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
