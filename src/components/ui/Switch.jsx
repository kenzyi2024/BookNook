import { useId } from 'react';

/** A setting that's on or off, with a line on what it does. */
export default function Switch({ label, hint, on, onChange }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="min-w-0">
        <p id={id} className="font-semibold text-ink">{label}</p>
        {hint && <p id={`${id}-hint`} className="mt-0.5 text-stone-600 max-w-prose">{hint}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-labelledby={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onClick={() => onChange(!on)}
        className="shrink-0 -my-2 -mr-1 p-2"
      >
        <span className={`block relative w-12 h-7 rounded-full border-2 transition-colors ${on ? 'bg-brand-500 border-brand-500' : 'border-stone-500'}`}>
          <span className={`absolute top-1/2 -translate-y-1/2 rounded-full transition-all ${on ? 'left-[1.375rem] w-5 h-5 bg-white' : 'left-1 w-4 h-4 bg-stone-500'}`} />
        </span>
      </button>
    </div>
  );
}
