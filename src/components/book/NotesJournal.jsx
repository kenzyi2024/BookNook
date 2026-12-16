import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2, Trash2 } from 'lucide-react';
import { fmtDate } from '../../lib/format';
import { renderMarkdown } from '../../lib/markdown';
import { HIGHLIGHTS, highlight, parseTags, DEFAULT_HIGHLIGHT } from '../../lib/highlights';
import { useUndo, insertAt } from '../../hooks/useUndo';
import Section from '../ui/Section';
import Button from '../ui/Button';
import ReflectionsHistory from '../reflections/ReflectionsHistory';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';

/**
 * The Notes tab: a ruled page to write on, then everything written about this
 * book. Thoughts and quotes are added from the same place.
 */
export default function NotesJournal({ book, onUpdate, onReflect }) {
  const remove = useUndo(book, onUpdate);
  const entries = (book.journalEntries || [])
    .map((e, index) => ({ e, index }))
    .sort((a, b) => new Date(b.e.date) - new Date(a.e.date));
  const quotes = (book.quotes || []).map((q, index) => ({ q, index })).sort((a, b) => (a.q.page || 0) - (b.q.page || 0));

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
      <div className="space-y-12 min-w-0">
        <Composer book={book} onUpdate={onUpdate} />
        {entries.length > 0 && (
          <Section title="Your thoughts">
            <ol className="space-y-8">
              {entries.map(({ e, index }) => (
                <li key={`${e.date}-${index}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-stone-600">{fmtDate(e.date)}</span>
                    <Remove
                      label={`Delete your thought from ${fmtDate(e.date)}`}
                      onClick={() => remove('Thought deleted.', { journalEntries: book.journalEntries.filter((x) => x !== e) }, (b) => ({ journalEntries: insertAt(b.journalEntries, index, e) }))}
                    />
                  </div>
                  <div className="md-content font-display text-lg leading-relaxed text-ink max-w-prose break-words" dangerouslySetInnerHTML={{ __html: renderMarkdown(e.text) }} />
                </li>
              ))}
            </ol>
          </Section>
        )}
        <ReflectionsHistory book={book} onUpdate={onUpdate} onReflect={onReflect} />
      </div>

      <div className="space-y-12 min-w-0">
        <RunningNote book={book} onUpdate={onUpdate} />
        <Section title="Quotes" lead={quotes.length ? undefined : 'Lines you save will be kept here, in page order.'}>
          <ul className="space-y-7">
            {quotes.map(({ q, index }) => {
              const hl = highlight(q.color);
              return (
                <li key={index}>
                  <blockquote className="font-display text-lg leading-relaxed break-words">
                    <span className="box-decoration-clone px-1 py-0.5 rounded-[2px] text-[#33281f]" style={{ backgroundColor: hl.bg }}>{q.text}</span>
                  </blockquote>
                  {q.note && <p className="mt-2 text-ink">{q.note}</p>}
                  <div className="flex items-center justify-between gap-3 text-sm text-stone-600">
                    <span className="min-w-0">
                      {[q.page ? `Page ${q.page}` : '', ...(q.tags || []).map((t) => `#${t}`)].filter(Boolean).join('  ')}
                    </span>
                    <Remove
                      label="Delete this quote"
                      onClick={() => remove('Quote deleted.', { quotes: book.quotes.filter((x) => x !== q) }, (b) => ({ quotes: insertAt(b.quotes, index, q) }))}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      </div>
    </div>
  );
}

function Remove({ label, onClick }) {
  return (
    <button onClick={onClick} aria-label={label} title="Delete" className="shrink-0 p-2.5 -mr-2.5 text-stone-500 hover:text-status-dnf">
      <Trash2 size={15} />
    </button>
  );
}

const KINDS = [['thought', 'A thought'], ['quote', 'A quote']];

function Composer({ book, onUpdate }) {
  const [kind, setKind] = useState('thought');
  const [drafts, setDrafts] = useState({ thought: '', quote: '' });
  const [page, setPage] = useState('');
  const [note, setNote] = useState('');
  const [tags, setTags] = useState('');
  const [color, setColor] = useState(DEFAULT_HIGHLIGHT);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(false);
  const text = drafts[kind];
  const quoting = kind === 'quote';

  const save = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    const ok = await onUpdate(
      quoting
        ? { quotes: [...(book.quotes || []), { text: clean, page: Math.max(0, parseInt(page, 10) || 0), note: note.trim(), tags: parseTags(tags), color }] }
        : { journalEntries: [...(book.journalEntries || []), { date: new Date().toISOString(), text: clean }] }
    );
    setBusy(false);
    if (ok === false) return; // keep what was written
    setDrafts((d) => ({ ...d, [kind]: '' }));
    if (quoting) {
      setPage('');
      setNote('');
      setTags('');
    }
  };

  return (
    <form onSubmit={save}>
      <div className="flex gap-5 mb-3" role="group" aria-label="What are you writing?">
        {KINDS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => setKind(id)}
            className={`font-display font-semibold text-2xl ${kind === id ? 'text-ink' : 'text-stone-500 hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setDrafts((d) => ({ ...d, [kind]: e.target.value }))}
        aria-label={quoting ? 'Quote' : 'Your thought'}
        placeholder={quoting ? 'Copy out a line you want to keep' : 'What’s on your mind?'}
        maxLength={quoting ? 5000 : 20000}
        className="bn-page field-sizing-content w-full min-h-40 max-h-[32rem] resize-none font-display text-lg text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      {quoting && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-4">
            <input type="number" inputMode="numeric" min="0" value={page} onChange={(e) => setPage(e.target.value)} placeholder="Page" aria-label="Page number" className={`${field} w-24`} />
            <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="inline-flex items-center gap-1.5 py-2 font-semibold text-brand-700">
              Note, tags and color <ChevronDown size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {more && (
            <>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Why it stayed with you" aria-label="Note about this quote" className={`${field} w-full`} />
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, separated by commas" aria-label="Tags" className={`${field} w-full`} />
              <div className="flex gap-1" role="group" aria-label="Highlight color">
                {HIGHLIGHTS.map((h) => (
                  <button key={h.key} type="button" onClick={() => setColor(h.key)} aria-label={h.label} aria-pressed={color === h.key} className="w-10 h-10 grid place-items-center">
                    <span className={`w-7 h-7 rounded-full grid place-items-center ${color === h.key ? 'outline-2 outline-offset-2 outline-ink' : ''}`} style={{ backgroundColor: h.bg }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <Button type="submit" className="mt-3" disabled={!text.trim() || busy}>{quoting ? 'Save quote' : 'Save thought'}</Button>
    </form>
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
        className={`${field} field-sizing-content w-full min-h-28 max-h-96 resize-none leading-relaxed`}
      />
    </Section>
  );
}
