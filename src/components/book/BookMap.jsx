import { useState } from 'react';
import { Quote, Eye } from 'lucide-react';
import { bookMap, pace } from '../../lib/progress';

/**
 * The book seen edge-on: pages read are filled in, a notch marks where each
 * sitting ended, and pins show where quotes and motifs were found.
 */
export default function BookMap({ book }) {
  const { at, stops, pins } = bookMap(book);
  const [picked, setPicked] = useState(null);
  const pin = pins[picked];
  const usual = book.status === 'reading' ? pace(book) : null;
  const total = book.totalPages || 1;

  return (
    <div>
      {pins.length > 0 && (
        <div className="relative h-11 mx-4">
          {pins.map((p, i) => {
            const on = picked === i;
            const Icon = p.items.every((x) => x.kind === 'motif') ? Eye : Quote;
            return (
              <button
                key={p.at}
                onClick={() => setPicked(on ? null : i)}
                aria-expanded={on}
                aria-label={`Page ${p.items[0].page}: ${p.items.length} saved`}
                style={{ left: `${p.at}%` }}
                className="group absolute bottom-0 -translate-x-1/2 w-8 h-11 flex flex-col items-center"
              >
                <span className={`h-7 min-w-7 px-1.5 rounded-full grid place-items-center text-xs font-semibold tabular-nums ${on ? 'bg-brand-700 text-paper' : 'bg-brand-100 text-brand-800 group-hover:bg-brand-200'}`}>
                  {p.items.length > 1 ? p.items.length : <Icon size={13} />}
                </span>
                <span className={`w-px flex-1 ${on ? 'bg-brand-700' : 'bg-brand-300'}`} />
              </button>
            );
          })}
        </div>
      )}
      <div
        className="bn-edge relative h-9 rounded-[3px] overflow-hidden px-4"
        role="img"
        aria-label={`Read to page ${book.currentPage || 0} of ${total}`}
      >
        <div className="absolute inset-y-0 left-0 w-4 bg-brand-700" />
        <div className="absolute inset-y-0 right-0 w-4" />
        <div className="relative h-full">
          <div className="absolute inset-y-0 left-0 bg-brand-500" style={{ width: `${at}%` }} />
          {stops.map((s) => <span key={s} className="absolute inset-y-0 w-0.5 -ml-px bg-paper" style={{ left: `${s}%` }} />)}
        </div>
      </div>
      <div className="flex justify-between text-xs text-stone-600 tabular-nums mt-1.5 mx-4" aria-hidden="true">
        <span>1</span>
        <span>{total}</span>
      </div>

      {pin && (
        <ul className="mt-4 space-y-3" aria-live="polite">
          {pin.items.map((x, i) => (
            <li key={i} className="flex gap-4">
              <span className="shrink-0 w-14 text-sm text-stone-600 tabular-nums pt-1">p. {x.page}</span>
              <span className="font-display text-lg leading-snug text-ink">{x.kind === 'quote' ? `“${x.text}”` : x.text}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-stone-600 mt-4">
        {usual
          ? `You usually read about ${usual.perDay} pages a day. At that pace, ${usual.daysLeft === 1 ? 'one more day of reading' : `${usual.daysLeft} more days of reading`} to go.`
          : stops.length || pins.length
            ? `${stops.length ? 'Each notch is where a sitting ended. ' : ''}${pins.length ? 'Tap a pin to see what you saved there.' : ''}`
            : 'Quotes you save with a page number will be pinned here.'}
      </p>
    </div>
  );
}
