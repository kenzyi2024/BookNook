import { X } from 'lucide-react';
import { useDialog } from '../../hooks/useDialog';
import { useBackToClose } from '../../hooks/useBackToClose';

/**
 * A window over the page: the whole screen on a phone, centered paper on anything
 * wider. With a `footer`, which stays in view under the scrolling content, it keeps
 * one size as its pages change. A new `page` starts from the top.
 */
export default function Sheet({ label, onClose, className = 'sm:max-w-2xl', footer, page, children }) {
  const ref = useDialog(onClose);
  useBackToClose(onClose);
  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center sm:p-6 bg-stone-900/50 sm:backdrop-blur-sm animate-in fade-in" onClick={onClose}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        onClick={(e) => e.stopPropagation()}
        className={`relative flex flex-col bg-paper text-ink w-full h-dvh ${footer ? 'sm:h-[min(92dvh,46rem)]' : 'sm:h-auto sm:max-h-[92dvh]'} sm:rounded-3xl sm:shadow-2xl overflow-hidden outline-none ${className}`}
      >
        <button onClick={onClose} aria-label="Close" className="absolute z-10 right-3 sm:right-5 top-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-5 w-11 h-11 rounded-full grid place-items-center bg-paper/85 text-stone-600 hover:text-ink hover:bg-stone-200">
          <X size={22} />
        </button>
        <div key={page} className={`flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 sm:px-8 pt-[calc(env(safe-area-inset-top)+1.25rem)] sm:pt-7 ${footer ? 'pb-6' : 'pb-[calc(env(safe-area-inset-bottom)+1.5rem)]'}`}>
          {children}
        </div>
        {footer && <div className="border-t border-stone-300/70 px-5 sm:px-8 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">{footer}</div>}
      </div>
    </div>
  );
}
