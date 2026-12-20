import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Sheet from '../ui/Sheet';
import Button from '../ui/Button';
import BookCover from '../ui/BookCover';
import { useCover } from '../../hooks/useCover';
import { monthName, monthsToChoose, moveInPlan, planShelves, usualMonth } from '../../lib/plan';

const num = (n) => n.toLocaleString();

/**
 * What to read and when: a shelf for each month and one for someday. Tap a book
 * to move it, or drag it with a mouse. Every move is saved as it's made.
 */
export default function ReadingPlan({ books, onUpdateBook, onOpen, onClose }) {
  const [now] = useState(() => new Date());
  const [pickedId, setPickedId] = useState(null);
  const [over, setOver] = useState(null); // shelf a dragged book is above
  const shelves = useMemo(() => planShelves(books, now), [books, now]);
  const usual = useMemo(() => usualMonth(books, now), [books, now]);
  const total = shelves.reduce((n, s) => n + s.books.length, 0);

  const move = (id, key, index) => {
    moveInPlan(books, id, key, index, now).forEach(({ id: changed, ...place }) => onUpdateBook(changed, place));
  };
  const drop = (key, index) => (e) => {
    const id = e.dataTransfer.getData('text/plain');
    e.preventDefault();
    e.stopPropagation();
    setOver(null);
    if (id) move(id, key, index);
  };

  return (
    <Sheet label="Your reading plan" onClose={onClose} className="sm:max-w-3xl">
      <h2 className="font-display font-semibold text-3xl leading-tight pr-12">What you’ll read next</h2>
      {total === 0 ? (
        <p className="mt-3 text-stone-700 max-w-prose">Books you mark “Want to read” will wait here, ready to be given a month.</p>
      ) : (
        <p className="mt-2 text-stone-700 max-w-prose">
          Tap a book to choose its month.{usual ? ` Lately you’ve been reading about ${num(usual)} pages a month.` : ''}
        </p>
      )}

      <div className="mt-8 space-y-9 pb-4">
        {total > 0 && shelves.map((s) => {
          const at = s.books.findIndex((b) => b._id === pickedId);
          const picked = s.books[at];
          return (
            <section
              key={s.key || 'someday'}
              aria-label={s.label}
              onDragOver={s.key === 'past' ? undefined : (e) => { e.preventDefault(); setOver(s.key); }}
              onDragLeave={() => setOver(null)}
              onDrop={s.key === 'past' ? undefined : drop(s.key)}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="font-display font-semibold text-xl text-ink">{s.label}</h3>
                <p className="text-sm text-stone-600 tabular-nums">
                  {s.books.length === 0 ? 'Nothing yet' : `${s.books.length} book${s.books.length === 1 ? '' : 's'}, ${num(s.pages)} pages`}
                  {usual && s.key && s.key !== 'past' && s.pages > usual * 1.25 ? ', more than you usually read' : ''}
                </p>
              </div>
              <div className={`mt-2 rounded-t-lg transition-colors ${over === s.key ? 'bg-brand-100' : ''}`}>
                {s.books.length > 0 && (
                  <div className="flex items-end gap-4 px-3 pt-4 overflow-x-auto">
                    {s.books.map((b, i) => (
                      <PlanBook key={b._id} book={b} on={b._id === pickedId} onPick={() => setPickedId(b._id === pickedId ? null : b._id)} onDrop={s.key === 'past' ? undefined : drop(s.key, i)} />
                    ))}
                  </div>
                )}
                <div className={`bn-ledge ${s.books.length ? '' : 'opacity-60'}`} aria-hidden="true" />
              </div>

              {picked && (
                <div className="mt-4 px-3">
                  <p className="font-semibold text-ink">{picked.title} <span className="font-normal text-stone-600">by {picked.author}</span></p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 text-stone-700">
                      When?
                      <select value={s.key} onChange={(e) => move(picked._id, e.target.value)} className="bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2.5 text-sm font-semibold text-ink">
                        {s.key === 'past' && <option value="past" disabled>Choose a month</option>}
                        {[...new Set([...monthsToChoose(now).slice(0, -1), ...shelves.map((x) => x.key).filter((k) => k && k !== 'past')])].sort().concat('').map((k) => <option key={k} value={k}>{monthName(k, now)}</option>)}
                      </select>
                    </label>
                    {s.key !== 'past' && s.books.length > 1 && (
                      <span className="flex gap-1">
                        <Button variant="soft" className="w-11 h-11 !p-0" aria-label={`Read ${picked.title} earlier`} disabled={at === 0} onClick={() => move(picked._id, s.key, at - 1)}><ArrowLeft size={18} /></Button>
                        <Button variant="soft" className="w-11 h-11 !p-0" aria-label={`Read ${picked.title} later`} disabled={at === s.books.length - 1} onClick={() => move(picked._id, s.key, at + 1)}><ArrowRight size={18} /></Button>
                      </span>
                    )}
                    <Button variant="ghost" className="min-h-11" onClick={() => onOpen(picked)}>Open its page</Button>
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </Sheet>
  );
}

function PlanBook({ book, on, onPick, onDrop }) {
  const coverUrl = useCover(book);
  return (
    <button
      type="button"
      draggable
      onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', book._id); }}
      onDrop={onDrop}
      onClick={onPick}
      aria-pressed={on}
      aria-label={book.title}
      title={book.title}
      className={`bn-book relative shrink-0 w-20 h-[7.5rem] ${on ? '-translate-y-2 outline-3 outline-offset-2 outline-brand-500' : ''}`}
    >
      <BookCover book={{ ...book, coverUrl }} rounded="rounded-[3px]" className="w-full h-full" titleClass="text-[11px]" />
    </button>
  );
}
