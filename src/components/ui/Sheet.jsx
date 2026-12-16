import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';

/** A window over the page: the whole screen on a phone, centered paper on anything wider. */
export default function Sheet({ label, onClose, className = 'sm:max-w-2xl', children }) {
  const ref = useDialog(onClose);
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center sm:p-6 bg-stone-900/50 sm:backdrop-blur-sm animate-in fade-in" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={`relative bg-paper text-ink w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:rounded-3xl sm:shadow-2xl overflow-y-auto overscroll-contain outline-none px-5 sm:px-8 pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:pt-7 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] ${className}`}
      >
        <button onClick={onClose} aria-label="Close" className="absolute z-10 right-3 sm:right-5 top-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-5 w-11 h-11 rounded-full grid place-items-center text-stone-600 hover:text-ink hover:bg-stone-200/60">
          <X size={22} />
        </button>
        {children}
      </div>
    </div>
  );
}
