import { useMemo, useState } from 'react';
import { ChevronDown, Keyboard, PenLine, Volume2, VolumeX } from 'lucide-react';
import Button from '../ui/Button';
import Notebook from './Notebook';
import Typewriter from './Typewriter';
import { HIGHLIGHTS, parseTags, DEFAULT_HIGHLIGHT } from '../../lib/highlights';
import { diaryEntries, writtenBy } from '../../lib/journal';
import { key, scratch, useWritingSounds, writingSounds } from '../../lib/smallSounds';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';
const inline = 'min-h-11 bg-transparent border-b-[1.5px] border-ink rounded-none text-ink';
const HOW_KEY = 'booknook_write_with';
const savedHow = () => { try { return localStorage.getItem(HOW_KEY) === 'typed' ? 'typed' : 'hand'; } catch { return 'hand'; } };

/**
 * Where the reader writes: by hand in a notebook or on a typewriter, a thought
 * about `book` or a quote from it. Each keeps its own unfinished page, and
 * changing between the two ways of writing keeps the words.
 *
 * `books` are the ones whose earlier pages are in the notebook. `about`, if
 * given, is the choice of book, shown in the line above the page.
 */
export default function WritePage({ book, books, onUpdate, onSaved, about }) {
  const [how, setHowState] = useState(savedHow);
  const [kind, setKind] = useState('thought');
  const [text, setText] = useState({ thought: '', quote: '' });
  const [extras, setExtras] = useState(BLANK);
  const sounds = useWritingSounds();
  const quoting = kind === 'quote';

  const earlier = useMemo(() => diaryEntries(books).filter((e) => e.kind !== 'reflection' && writtenBy(e) === 'hand'), [books]);

  const setHow = (next) => {
    setHowState(next);
    try { localStorage.setItem(HOW_KEY, next); } catch { /* just for now */ }
  };
  const keep = async () => {
    const entry = { date: new Date().toISOString(), text: text[kind].trim(), how };
    const updates = quoting
      ? { quotes: [...(book.quotes || []), { ...entry, ...quoteDetails(extras) }] }
      : { journalEntries: [...(book.journalEntries || []), entry] };
    if ((await onUpdate(updates)) === false) return false;
    setText((t) => ({ ...t, [kind]: '' }));
    if (quoting) setExtras({ ...BLANK, color: extras.color });
    onSaved?.(kind);
    return true;
  };

  const paper = {
    book,
    text: text[kind],
    onText: (value) => setText((t) => ({ ...t, [kind]: value })),
    onKeep: keep,
    label: quoting ? 'Quote' : 'Your thought',
    placeholder: quoting ? 'A line worth keeping' : 'What’s on your mind?',
  };

  return (
    <div>
      <div className="flex items-center gap-2.5 max-w-xl">
        <div role="group" aria-label="Write with" className="flex-1 grid grid-cols-2 border-[1.5px] border-ink rounded-[4px] overflow-hidden divide-x-[1.5px] divide-ink">
          {[['hand', 'By hand', PenLine, 'bn-hand !text-[1.6rem] !leading-none !text-inherit'], ['typed', 'Typed', Keyboard, 'bn-typed']].map(([id, label, Icon, face]) => (
            <button key={id} type="button" aria-pressed={how === id} onClick={() => setHow(id)} className={`flex items-center justify-center gap-2 min-h-12 px-1 whitespace-nowrap ${how === id ? 'bg-ink text-paper' : ''}`}>
              <Icon size={20} strokeWidth={1.75} className="shrink-0" /> <span className={face}>{label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => { writingSounds.toggle(); if (how === 'hand') scratch(); else key(); }}
          aria-label={sounds ? 'Turn writing sounds off' : 'Turn writing sounds on'}
          title={sounds ? 'Writing sounds are on' : 'Writing sounds are off'}
          className="shrink-0 w-12 h-12 rounded-full border-[1.5px] border-ink grid place-items-center"
        >
          {sounds ? <Volume2 size={20} strokeWidth={1.75} /> : <VolumeX size={20} strokeWidth={1.75} />}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3 mb-3">
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="What are you writing?" className={inline}>
          <option value="thought">A thought</option>
          <option value="quote">A quote</option>
        </select>
        {about && <label className="min-w-0 flex-1 max-w-sm flex items-center gap-2"><span className="shrink-0">{quoting ? 'from' : 'about'}</span>{about}</label>}
      </div>

      {how === 'hand' ? <Notebook key={kind} entries={earlier} {...paper} /> : <Typewriter key={kind} {...paper} />}

      {quoting && <div className="mt-4 max-w-xl"><QuoteExtras form={extras} onChange={setExtras} /></div>}
    </div>
  );
}

const BLANK = { text: '', page: '', note: '', tags: '', color: DEFAULT_HIGHLIGHT };

/** What's saved beside a quote, from what was typed into its fields. */
const quoteDetails = (f) => ({ page: Math.max(0, parseInt(f.page, 10) || 0), note: f.note.trim(), tags: parseTags(f.tags), color: f.color });

/** A quote's page, and why it stayed with the reader. */
function QuoteExtras({ form, onChange, open = false }) {
  const [more, setMore] = useState(open);
  const set = (key) => (e) => onChange({ ...form, [key]: e.target.value });
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <input type="number" inputMode="numeric" min="0" value={form.page} onChange={set('page')} placeholder="Page" aria-label="Page number" className={`${field} w-24`} />
        <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 decoration-1">
          Note, tags and color <ChevronDown size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
        </button>
      </div>
      {more && (
        <>
          <input value={form.note} onChange={set('note')} placeholder="Why it stayed with you" aria-label="Note about this quote" className={`${field} w-full`} />
          <input value={form.tags} onChange={set('tags')} placeholder="Tags, separated by commas" aria-label="Tags" className={`${field} w-full`} />
          <div className="flex gap-1" role="group" aria-label="Highlight color">
            {HIGHLIGHTS.map((h) => (
              <button key={h.key} type="button" onClick={() => onChange({ ...form, color: h.key })} aria-label={h.label} aria-pressed={form.color === h.key} className="w-11 h-11 grid place-items-center">
                <span className={`w-7 h-7 rounded-full ${form.color === h.key ? 'outline-2 outline-offset-2 outline-ink' : ''}`} style={{ backgroundColor: h.bg }} />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Changing a saved entry, in the hand it was written in. `onSave` returns false
 * if it wasn't saved, and then nothing written is lost.
 */
export function EntryForm({ kind, initial, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({ ...BLANK, ...initial, page: initial.page || '', tags: (initial.tags || []).join(', ') }));
  const [busy, setBusy] = useState(false);
  const quoting = kind === 'quote';
  const text = form.text.trim();

  const submit = async (e) => {
    e.preventDefault();
    if (!text || busy) return;
    setBusy(true);
    await onSave(quoting ? { text, ...quoteDetails(form) } : { text });
    setBusy(false);
  };

  return (
    <form onSubmit={submit}>
      <textarea
        autoFocus
        value={form.text}
        onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
        aria-label={quoting ? 'Quote' : 'Your thought'}
        maxLength={quoting ? 5000 : 20000}
        className={`bn-page ${initial.how === 'typed' ? 'bn-typed' : ''} field-sizing-content w-full min-h-40 max-h-[32rem] resize-none focus:outline-none focus:ring-2 focus:ring-brand-400`}
      />
      {quoting && <div className="mt-3"><QuoteExtras form={form} onChange={setForm} open /></div>}
      <div className="flex gap-2 mt-3">
        <Button type="submit" disabled={!text || busy}>Save</Button>
        <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
