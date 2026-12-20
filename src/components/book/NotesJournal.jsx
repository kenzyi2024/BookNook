import { useEffect, useRef, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { fmtDate } from '../../lib/format';
import { entryKey, quoteCollection } from '../../lib/journal';
import { useUndo } from '../../hooks/useUndo';
import Section from '../ui/Section';
import WritePage from '../journal/WritePage';
import { Thought, QuoteLine } from '../journal/Entries';
import ReflectionsHistory from '../reflections/ReflectionsHistory';

/**
 * The Notes tab: the notebook and typewriter, then everything written about this
 * book. Thoughts and quotes are added from the same place.
 */
export default function NotesJournal({ book, onUpdate, onReflect }) {
  const remove = useUndo(book, onUpdate);
  const thoughts = (book.journalEntries || [])
    .map((item, index) => ({ kind: 'thought', book, item, index }))
    .sort((a, b) => new Date(b.item.date) - new Date(a.item.date));
  const quotes = quoteCollection([book])[0]?.quotes || [];

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
      <div className="space-y-12 min-w-0">
        <WritePage book={book} books={[book]} onUpdate={onUpdate} />
        {thoughts.length > 0 && (
          <Section title="Your thoughts">
            <div className="space-y-6">
              {thoughts.map((e) => (
                <Thought key={entryKey(e)} {...e} onUpdate={onUpdate} remove={remove} source={<span className="text-sm text-stone-600">{fmtDate(e.item.date)}</span>} />
              ))}
            </div>
          </Section>
        )}
        <ReflectionsHistory book={book} onUpdate={onUpdate} onReflect={onReflect} />
      </div>

      <div className="space-y-12 min-w-0">
        <RunningNote book={book} onUpdate={onUpdate} />
        <Section title="Quotes" lead={quotes.length ? undefined : 'Lines you save will be kept here, in page order.'}>
          <div className="space-y-6">
            {quotes.map((e) => <QuoteLine key={entryKey(e)} {...e} onUpdate={onUpdate} remove={remove} />)}
          </div>
        </Section>
      </div>
    </div>
  );
}

/** One note that's always open, saved as you type. */
function RunningNote({ book, onUpdate }) {
  const [note, setNote] = useState(book.notes || '');
  const [state, setState] = useState(''); // '' | 'saving' | 'saved' | 'failed'
  const pending = useRef(null); // what hasn't been saved yet
  const timer = useRef(null);
  const save = useRef(null);

  useEffect(() => {
    save.current = async () => {
      clearTimeout(timer.current);
      if (pending.current === null) return;
      const value = pending.current;
      pending.current = null;
      const ok = await onUpdate({ notes: value });
      setState(ok === false ? 'failed' : pending.current === null ? 'saved' : 'saving');
    };
  }, [onUpdate]);

  // Save straight away when leaving the page or the app, rather than after the pause.
  useEffect(() => {
    const flush = () => save.current();
    const onHide = () => { if (document.hidden) flush(); };
    document.addEventListener('visibilitychange', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); flush(); };
  }, []);

  const onChange = (value) => {
    setNote(value);
    setState('saving');
    pending.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => save.current(), 700);
  };

  return (
    <Section
      title="Running note"
      action={
        <span role="status" className="text-sm text-stone-600 inline-flex items-center gap-1.5">
          {state === 'saving' && <><Loader2 size={13} className="animate-spin" /> Saving</>}
          {state === 'saved' && <><Check size={14} /> Saved</>}
          {state === 'failed' && 'Not saved'}
        </span>
      }
    >
      <textarea
        value={note}
        onChange={(e) => onChange(e.target.value)}
        maxLength={20000}
        aria-label="Running note"
        placeholder="Anything to keep in mind as you go"
        className="bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400 field-sizing-content w-full min-h-28 max-h-96 resize-none leading-relaxed"
      />
    </Section>
  );
}
