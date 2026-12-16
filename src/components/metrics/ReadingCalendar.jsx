import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { readingDaysMap, streaks } from '../../lib/stats';
import { todayKey } from '../../lib/readingDates';

// One hue, light to dark, by pages read that day.
const STEPS = [
  { upTo: 19, cls: 'bg-brand-200 text-ink', label: 'under 20' },
  { upTo: 49, cls: 'bg-brand-300 text-ink', label: '20 to 49' },
  { upTo: Infinity, cls: 'bg-brand-600 text-paper', label: '50 or more' },
];

/** A month of reading days. Tap one to see what was read. */
export default function ReadingCalendar({ books }) {
  const [now] = useState(() => new Date());
  const [offset, setOffset] = useState(0);
  const [picked, setPicked] = useState(todayKey(now));
  const days = useMemo(() => readingDaysMap(books), [books]);
  const { current, longest } = streaks(days, now);

  const view = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const length = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length }, (_, i) => new Date(view.getFullYear(), view.getMonth(), i + 1, 12));
  const today = todayKey(now);
  const day = days.get(picked);
  const [y, m, d] = picked.split('-').map(Number);
  const pickedLabel = new Date(y, m - 1, d, 12).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <div>
      <p className="text-stone-600 -mt-2 mb-5">
        {current > 0 ? `${current} day${current === 1 ? '' : 's'} in a row right now. ` : ''}
        {longest > 0 ? `Your longest run is ${longest} day${longest === 1 ? '' : 's'}.` : 'Days you log reading will fill in here.'}
      </p>
      <div className="max-w-md">
        <div className="flex items-center justify-between mb-2">
          <button onClick={() => setOffset(offset - 1)} aria-label="Previous month" className="p-2.5 -ml-2.5 text-stone-600 hover:text-ink"><ChevronLeft size={20} /></button>
          <span className="font-semibold text-ink">{view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
          <button onClick={() => setOffset(offset + 1)} disabled={offset === 0} aria-label="Next month" className="p-2.5 -mr-2.5 text-stone-600 hover:text-ink disabled:opacity-30"><ChevronRight size={20} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            const key = todayKey(date);
            const info = days.get(key);
            const step = info && STEPS.find((s) => info.pages <= s.upTo);
            return (
              <button
                key={key}
                onClick={() => setPicked(key)}
                disabled={key > today}
                aria-pressed={picked === key}
                aria-label={`${date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}: ${info ? `${info.pages} pages` : 'no reading logged'}`}
                style={i === 0 ? { gridColumnStart: view.getDay() + 1 } : undefined}
                className={`aspect-square rounded-lg grid place-items-center text-sm tabular-nums ${step ? step.cls : 'text-stone-600 disabled:text-stone-400'} ${picked === key ? 'outline-2 outline-ink' : ''}`}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4 text-xs text-stone-600">
          <span>Pages that day:</span>
          {STEPS.map((s) => (
            <span key={s.label} className="inline-flex items-center gap-1.5"><span className={`w-3 h-3 rounded-sm ${s.cls}`} />{s.label}</span>
          ))}
        </div>
      </div>
      <p className="mt-4 text-stone-600" aria-live="polite">
        <span className="font-semibold text-ink">{pickedLabel}</span>,{' '}
        {day ? `${day.pages} pages${day.minutes ? ` in ${day.minutes} minutes` : ''} of ${[...day.titles].join(', ')}` : 'no reading logged'}
      </p>
    </div>
  );
}
