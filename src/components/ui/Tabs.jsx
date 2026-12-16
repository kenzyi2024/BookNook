import { useRef } from 'react';

/** Underlined text tabs with arrow-key support. `tabs` is a list of [id, label]. */
export default function Tabs({ tabs, value, onChange, label, className = '' }) {
  const refs = useRef({});
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = tabs.findIndex(([id]) => id === value);
    const [next] = tabs[(i + step + tabs.length) % tabs.length];
    onChange(next);
    refs.current[next]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} onKeyDown={move} className={`flex gap-5 sm:gap-7 border-b border-stone-300/70 ${className}`}>
      {tabs.map(([id, text]) => (
        <button
          key={id}
          ref={(el) => { refs.current[id] = el; }}
          role="tab"
          aria-selected={value === id}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
          className={`py-3 -mb-px border-b-2 font-semibold whitespace-nowrap ${value === id ? 'border-brand-500 text-ink' : 'border-transparent text-stone-600 hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
