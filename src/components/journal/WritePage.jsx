import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import Button from '../ui/Button';
import { HIGHLIGHTS, parseTags, DEFAULT_HIGHLIGHT } from '../../lib/highlights';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';

const KINDS = [['thought', 'A thought'], ['quote', 'A quote']];

/**
 * A ruled page for writing a thought or copying out a quote into `book`. Each
 * keeps its own draft. `children` sit between the heading and the page (the
 * Journal puts its "about which book" choice there).
 */
export default function WritePage({ book, onUpdate, onSaved, children, short = false }) {
  const [kind, setKind] = useState('thought');

  const save = {
    thought: ({ text }) => ({ journalEntries: [...(book.journalEntries || []), { date: new Date().toISOString(), text }] }),
    quote: (quote) => ({ quotes: [...(book.quotes || []), { ...quote, date: new Date().toISOString() }] }),
  };

  return (
    <div>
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
      {children}
      {KINDS.map(([id]) => (
        <div key={id} hidden={kind !== id}>
          <EntryForm
            kind={id}
            short={short}
            saveLabel={id === 'quote' ? 'Save quote' : 'Save thought'}
            onSave={async (entry) => {
              if ((await onUpdate(save[id](entry))) === false) return false;
              onSaved?.(id);
              return true;
            }}
          />
        </div>
      ))}
    </div>
  );
}

const BLANK = { text: '', page: '', note: '', tags: '', color: DEFAULT_HIGHLIGHT };

/**
 * The page itself, for a new entry or (with `initial`) changing a saved one.
 * `onSave` returns false if it wasn't saved, and then nothing written is lost.
 * A `short` page leaves room on a phone by showing its button once there's text.
 */
export function EntryForm({ kind, initial, onSave, onCancel, saveLabel = 'Save', short = false }) {
  const [form, setForm] = useState(() => (initial ? { ...BLANK, ...initial, page: initial.page || '', tags: (initial.tags || []).join(', ') } : BLANK));
  const [more, setMore] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const quoting = kind === 'quote';
  const text = form.text.trim();
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!text || busy) return;
    setBusy(true);
    const saved = await onSave(
      quoting
        ? { text, page: Math.max(0, parseInt(form.page, 10) || 0), note: form.note.trim(), tags: parseTags(form.tags), color: form.color }
        : { text }
    );
    setBusy(false);
    if (saved !== false && !initial) setForm((f) => ({ ...BLANK, color: f.color }));
  };

  return (
    <form onSubmit={submit}>
      <textarea
        autoFocus={Boolean(initial)}
        value={form.text}
        onChange={set('text')}
        aria-label={quoting ? 'Quote' : 'Your thought'}
        placeholder={quoting ? 'Copy out a line you want to keep' : 'What’s on your mind?'}
        maxLength={quoting ? 5000 : 20000}
        className={`bn-page field-sizing-content w-full max-h-[32rem] resize-none font-display text-lg text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400 ${short ? 'min-h-28' : 'min-h-40'}`}
      />
      {quoting && (
        <div className="mt-3 space-y-3">
          <div className="flex items-center gap-4">
            <input type="number" inputMode="numeric" min="0" value={form.page} onChange={set('page')} placeholder="Page" aria-label="Page number" className={`${field} w-24`} />
            <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="inline-flex items-center gap-1.5 py-2 font-semibold text-brand-700">
              Note, tags and color <ChevronDown size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {more && (
            <>
              <input value={form.note} onChange={set('note')} placeholder="Why it stayed with you" aria-label="Note about this quote" className={`${field} w-full`} />
              <input value={form.tags} onChange={set('tags')} placeholder="Tags, separated by commas" aria-label="Tags" className={`${field} w-full`} />
              <div className="flex gap-1" role="group" aria-label="Highlight color">
                {HIGHLIGHTS.map((h) => (
                  <button key={h.key} type="button" onClick={() => setForm((f) => ({ ...f, color: h.key }))} aria-label={h.label} aria-pressed={form.color === h.key} className="w-11 h-11 grid place-items-center">
                    <span className={`w-7 h-7 rounded-full ${form.color === h.key ? 'outline-2 outline-offset-2 outline-ink' : ''}`} style={{ backgroundColor: h.bg }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      <div className={`flex gap-2 mt-3 ${short && !text ? 'max-lg:hidden' : ''}`}>
        <Button type="submit" className="py-2.5" disabled={!text || busy}>{saveLabel}</Button>
        {onCancel && <Button type="button" variant="ghost" className="py-2.5" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
