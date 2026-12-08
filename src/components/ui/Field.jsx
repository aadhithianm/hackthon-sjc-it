import { cn } from '../../lib/utils';

export function Field({
  id,
  label,
  hint,
  error,
  required = false,
  className,
  children,
}) {
  const hintId = hint && id ? `${id}-hint` : undefined;
  const errorId = error && id ? `${id}-error` : undefined;

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-[var(--ink)]">
          {label}
          {required && (
            <span aria-hidden="true" className="text-[var(--signal)] ml-0.5">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {hint && !error && (
        <p id={hintId} className="text-xs text-[var(--ink-3)]">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-[var(--signal)]">
          {error}
        </p>
      )}
    </div>
  );
}
