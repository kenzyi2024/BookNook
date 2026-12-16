import { createPortal } from 'react-dom';
import Button from './Button';
import { useDialog } from '../../hooks/useDialog';

/**
 * Asks before something that matters, starting on the safe answer. Shown only
 * while `open`. It's placed outside any window it's opened from, so Escape
 * answers this question and doesn't also close what's behind it.
 */
export default function ConfirmDialog({ open, ...props }) {
  return open ? createPortal(<Question {...props} />, document.body) : null;
}

function Question({ title = 'Are you sure?', message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false, onConfirm, onCancel }) {
  const ref = useDialog(onCancel);
  return (
    <div className="fixed inset-0 z-[97] flex items-center justify-center p-4 bg-stone-900/50 backdrop-blur-sm animate-in fade-in" onClick={onCancel}>
      <div
        ref={ref}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        aria-describedby={message ? 'confirm-message' : undefined}
        onClick={(e) => e.stopPropagation()}
        className="bg-paper text-ink w-full max-w-sm rounded-3xl shadow-2xl p-6 outline-none"
      >
        <h2 className="font-display font-semibold text-2xl leading-tight text-balance">{title}</h2>
        {message && <p id="confirm-message" className="mt-2 text-stone-700 leading-relaxed">{message}</p>}
        <div className="flex gap-2 mt-6">
          <Button size="lg" variant="secondary" className="flex-1" onClick={onCancel}>{cancelLabel}</Button>
          <Button size="lg" className={`flex-1 ${danger ? '!bg-status-dnf hover:brightness-95' : ''}`} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
