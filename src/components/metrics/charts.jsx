import { useState } from 'react';
import BookButton from '../ui/BookButton';

const books = (n) => `${n} book${n === 1 ? '' : 's'}`;

/** The books behind a tapped bar. */
export function BookStrip({ title, list, onOpen }) {
  return (
    <div className="mt-5" aria-live="polite">
      <p className="text-stone-600">
        <span className="font-semibold text-ink">{title}</span>, {books(list.length)}
      </p>
      {list.length > 0 && (
        <div className="flex gap-3 overflow-x-auto no-scrollbar pt-2 pb-3 -mx-1 px-1">
          {list.map((b) => <BookButton key={b._id} book={b} onOpen={onOpen} className="w-16 h-24" titleClass="text-[11px]" />)}
        </div>
      )}
    </div>
  );
}

/**
 * Columns over time. One measure, so one color; the chosen column is solid and
 * the rest step back. Tap, or arrow through with the keyboard, to see the books.
 */
export function Columns({ data, onOpen }) {
  const lastWithBooks = data.findLastIndex((d) => d.books.length > 0);
  const [picked, setPicked] = useState(null);
  const selected = picked ?? Math.max(0, lastWithBooks);
  const max = Math.max(1, ...data.map((d) => d.books.length));
  const peak = data.findIndex((d) => d.books.length === max);
  return (
    <div>
      <div className="relative h-48 flex items-stretch border-b border-stone-300">
        {data.map((d, i) => {
          const n = d.books.length;
          const on = i === selected;
          return (
            <button
              key={d.key}
              onClick={() => setPicked(i)}
              aria-pressed={on}
              aria-label={`${d.full}: ${books(n)}`}
              className="group flex-1 min-w-0 flex flex-col justify-end items-center rounded-t-md hover:bg-brand-500/5"
            >
              <span className={`text-sm tabular-nums mb-1 ${on || i === peak ? 'text-ink font-semibold' : 'text-transparent group-hover:text-stone-600 group-focus-visible:text-stone-600'}`}>{n || ''}</span>
              <span
                className={`w-[62%] max-w-6 rounded-t-[4px] transition-colors ${on ? 'bg-brand-500' : 'bg-brand-300 group-hover:bg-brand-400'}`}
                style={{ height: n ? `${(n / max) * 82}%` : 0 }}
              />
            </button>
          );
        })}
      </div>
      <div className="flex mt-1.5" aria-hidden="true">
        {data.map((d, i) => (
          <span key={d.key} className={`flex-1 min-w-0 text-center text-xs ${i === selected ? 'text-ink font-semibold' : 'text-stone-600'}`}>{d.label}</span>
        ))}
      </div>
      {data[selected] && <BookStrip title={data[selected].full} list={data[selected].books} onOpen={onOpen} />}
    </div>
  );
}

/** Horizontal bars, one per group, that open to show their books. */
export function Rows({ data, onOpen }) {
  const [open, setOpen] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.books.length));
  return (
    <ul className="space-y-1">
      {data.map((d) => {
        const n = d.books.length;
        const on = open === d.label;
        return (
          <li key={d.label}>
            <button
              onClick={() => setOpen(on ? null : d.label)}
              disabled={!n}
              aria-expanded={on}
              aria-label={`${d.label}: ${books(n)}`}
              className="group w-full grid grid-cols-[minmax(6rem,9rem)_1fr] items-center gap-3 py-2 text-left"
            >
              <span className={`truncate ${n ? 'text-ink' : 'text-stone-500'}`}>{d.label}</span>
              <span className="flex items-center gap-2">
                <span
                  className={`h-4 rounded-r-[4px] transition-colors ${on ? 'bg-brand-500' : 'bg-brand-400 group-hover:bg-brand-500'}`}
                  style={{ width: `${(n / max) * 86}%` }}
                />
                <span className="text-sm text-stone-600 tabular-nums">{n}</span>
              </span>
            </button>
            {on && <BookStrip title={d.label} list={d.books} onOpen={onOpen} />}
          </li>
        );
      })}
    </ul>
  );
}
