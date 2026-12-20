import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';

/** A "…" button with a few actions. `items`: { label, icon, onClick, danger, disabled }. */
export default function MoreMenu({ label = 'More options', items, className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const button = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className={`relative shrink-0 ${className}`} ref={ref}>
      <button ref={button} type="button" onClick={() => setOpen(!open)} aria-label={label} aria-expanded={open} className="w-11 h-11 grid place-items-center rounded-full text-stone-600 hover:text-ink hover:bg-stone-300/45">
        <MoreHorizontal size={20} />
      </button>
      {open && (
        <div className="absolute right-0 mt-1 min-w-48 w-max max-w-64 bg-surface border border-stone-200 rounded-2xl shadow-xl p-1.5 z-50">
          {items.filter(Boolean).map(({ label: text, icon: Icon, onClick, danger, disabled }) => (
            <button
              key={text}
              type="button"
              disabled={disabled}
              onClick={() => { setOpen(false); onClick(); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-left hover:bg-stone-100 disabled:opacity-50 ${danger ? 'text-status-dnf' : 'text-stone-700'}`}
            >
              <Icon size={16} className="shrink-0" /> {text}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
