import { useId } from 'react';
import { THEMES } from '../../lib/themes';

/** A few options side by side, one of them chosen. `options` is a list of [value, label]. */
export default function Choice({ label, options, value, onChange }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink mb-1.5">{label}</legend>
      <div className="inline-flex rounded-full border border-stone-300 bg-surface p-0.5">
        {options.map(([id, text]) => (
          <label key={text} className="cursor-pointer">
            <input type="radio" name={name} className="peer sr-only" checked={value === id} onChange={() => onChange(id)} />
            <span className="flex items-center min-h-10 px-3 sm:px-4 rounded-full text-sm font-semibold text-stone-600 peer-checked:bg-brand-500 peer-checked:text-white peer-focus-visible:outline-2 outline-brand-500 outline-offset-2">{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The app's color themes as swatches. */
export function ColorChoice({ label = 'Color', value, onChange }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-ink mb-1">{label}</legend>
      <div className="flex flex-wrap -ml-1.5">
        {Object.entries(THEMES).map(([id, t]) => (
          <label key={id} className="w-11 h-11 grid place-items-center cursor-pointer" title={t.label}>
            <input type="radio" name={name} className="peer sr-only" checked={value === id} onChange={() => onChange(id)} aria-label={t.label} />
            <span className="w-7 h-7 rounded-full peer-checked:ring-2 ring-offset-2 ring-offset-paper ring-ink peer-focus-visible:outline-2 outline-brand-500 outline-offset-4" style={{ backgroundColor: t.swatch }} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
