import { useEffect } from 'react';
import { Button } from './Button';

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  busy = false,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => !busy && onCancel?.()}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0E1210]/65"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[var(--surface)] text-[var(--ink)] border-2 border-[var(--rule-structural)] rounded-[2px] p-5 space-y-4"
      >
        <h2 id="confirm-modal-title" className="text-lg font-bold text-[var(--ink)]">
          {title}
        </h2>
        {description && <p className="text-sm text-[var(--ink-2)]">{description}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--rule)]">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={busy}>
            {cancelLabel}
          </Button>
          <Button variant="signal" size="sm" onClick={onConfirm} disabled={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
