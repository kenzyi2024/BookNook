import { useState } from 'react';
import { Loader2, Plus, X } from 'lucide-react';
import { addWarning, canonicalName, CW_CATEGORIES, LEVELS, LEVEL_ORDER, level, parseWarnings } from '../../lib/contentWarnings';
import { useApi } from '../../hooks/useApi';
import { insertAt, useUndo } from '../../hooks/useUndo';
import Section from '../ui/Section';
import Button from '../ui/Button';
import Chip from '../ui/Chip';

const FIRST = 10; // how many ideas to offer before "More"
const same = (a, b) => a.toLowerCase() === b.toLowerCase();

/**
 * A book's content warnings. They stay covered until asked for, since they can
 * be spoilers, and are changed right here; every change is saved as it's made.
 */
export default function ContentWarnings({ book, onUpdate }) {
  const [shown, setShown] = useState(false);
  const [editing, setEditing] = useState(false);
  const list = book.contentWarnings || [];
  const worstFirst = [...list].sort((a, b) => (LEVEL_ORDER[b.level] ?? 1) - (LEVEL_ORDER[a.level] ?? 1));

  return (
    <Section title="Content warnings">
      {editing ? (
        <Editor book={book} list={list} onUpdate={onUpdate} onDone={() => { setEditing(false); setShown(list.length > 0); }} />
      ) : (
        <>
          {list.length === 0 ? (
            <p className="text-stone-700">None noted yet.</p>
          ) : shown ? (
            <ul className="space-y-1.5">
              {worstFirst.map((w) => <li key={w.name} className="text-ink">{w.name} <span className="text-stone-600">({level(w.level).label.toLowerCase()})</span></li>)}
            </ul>
          ) : (
            <p className="text-stone-700">{list.length} noted. They may hint at the plot.</p>
          )}
          <div className="flex flex-wrap gap-2 mt-4">
            {list.length > 0 && <Button variant="soft" className="py-2.5" onClick={() => setShown(!shown)}>{shown ? 'Hide them' : 'Show them'}</Button>}
            <Button variant={list.length ? 'ghost' : 'soft'} className="py-2.5" onClick={() => setEditing(true)}>{list.length ? 'Change' : 'Add some'}</Button>
          </div>
        </>
      )}
    </Section>
  );
}

function Editor({ book, list, onUpdate, onDone }) {
  const remove = useUndo(book, onUpdate);
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const typed = query.trim();
  const noted = (name) => list.some((w) => same(w.name, name));
  const ideas = CW_CATEGORIES.filter((c) => !noted(c) && c.toLowerCase().includes(typed.toLowerCase()));
  const offered = typed || all ? ideas : ideas.slice(0, FIRST);
  const isNew = typed && !noted(typed) && !CW_CATEGORIES.some((c) => same(c, typed));

  const add = async (name, how = 'moderate') => {
    if ((await onUpdate({ contentWarnings: addWarning(list, { name, level: how }) })) !== false) setQuery('');
  };

  return (
    <div>
      {list.length > 0 && (
        <ul className="divide-y divide-stone-300/70 mb-6">
          {list.map((w, index) => (
            <li key={w.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2">
              <span className="min-w-0 flex-1 basis-36 break-words font-semibold text-ink">{w.name}</span>
              <span className="flex items-center">
                <span role="radiogroup" aria-label={`How strong: ${w.name}`} className="flex rounded-full border border-stone-300 bg-surface p-0.5">
                  {LEVELS.map((l) => (
                    <label key={l.key} className="cursor-pointer">
                      <input
                        type="radio"
                        name={`level-${w.name}`}
                        className="peer sr-only"
                        checked={w.level === l.key}
                        onChange={() => onUpdate({ contentWarnings: list.map((x) => (x === w ? { ...x, level: l.key } : x)) })}
                      />
                      <span className="flex items-center min-h-10 px-3 rounded-full text-sm font-semibold text-stone-600 peer-checked:bg-brand-500 peer-checked:text-white peer-focus-visible:outline-2 outline-brand-500 outline-offset-2">{l.label}</span>
                    </label>
                  ))}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${w.name}`}
                  onClick={() => remove('Warning removed.', { contentWarnings: list.filter((x) => x !== w) }, (b) => ({ contentWarnings: insertAt(b.contentWarnings, index, w) }))}
                  className="w-11 h-11 -mr-2 grid place-items-center text-stone-600 hover:text-status-dnf"
                >
                  <X size={18} />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={(e) => { e.preventDefault(); if (typed && !noted(typed)) add(canonicalName(typed)); }}>
        <label htmlFor="add-warning" className="block text-sm font-semibold text-ink mb-1.5">Add a warning</label>
        <input
          id="add-warning"
          value={query}
          maxLength={80}
          autoComplete="off"
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type one, or pick below"
          className="w-full max-w-md bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
      </form>
      <div className="flex flex-wrap gap-2 mt-3">
        {isNew && <Chip className="min-h-10 inline-flex items-center gap-1.5 text-brand-700" onClick={() => add(typed)}><Plus size={15} /> {typed}</Chip>}
        {offered.map((c) => <Chip key={c} className="min-h-10" onClick={() => add(c)}>{c}</Chip>)}
        {!typed && ideas.length > FIRST && (
          <button type="button" onClick={() => setAll(!all)} className="min-h-10 px-2 text-sm font-semibold text-brand-700 hover:underline underline-offset-4">{all ? 'Fewer' : `${ideas.length - FIRST} more`}</button>
        )}
      </div>
      {typed && noted(typed) && <p className="mt-3 text-stone-600">That one is already noted.</p>}

      <AiIdeas book={book} list={list} onUpdate={onUpdate} />
      <Button className="mt-6 py-2.5" onClick={onDone}>Done</Button>
    </div>
  );
}

/** What the AI thinks might apply. Nothing is noted until the reader says so. */
function AiIdeas({ book, list, onUpdate }) {
  const api = useApi();
  const [ideas, setIdeas] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const left = (ideas || []).filter((i) => !list.some((w) => same(w.name, i.name)));

  const ask = async () => {
    setBusy(true);
    setMessage('');
    try {
      const found = parseWarnings(await api.generateAI(
        `List the content warnings a reader might want to know about for "${book.title}" by ${book.author}. ` +
        'Only include ones you are confident are actually in the book; if you do not know this book, reply with just: none. ' +
        'For each, use EXACTLY this format, separated by a line of ---:\n' +
        'Name: <category>\nLevel: <minor, moderate, or graphic>\n---\n' +
        'Stick to widely recognized warnings. If there are genuinely none, reply with just: none'
      )).filter((i) => !list.some((w) => same(w.name, i.name)));
      setIdeas(found);
      if (!found.length) setMessage('The AI had nothing to add. That doesn’t mean the book has nothing difficult in it.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };
  const accept = (some) => onUpdate({ contentWarnings: some.reduce(addWarning, list) });

  return (
    <div className="mt-6" aria-live="polite">
      {left.length > 0 ? (
        <>
          <p className="text-ink max-w-prose">The AI suggests these. It can be wrong or miss something, so add only what you want to keep.</p>
          <ul className="mt-2 divide-y divide-stone-300/70">
            {left.map((i) => (
              <li key={i.name} className="flex items-center justify-between gap-4 py-1.5">
                <span className="min-w-0 text-ink">{i.name} <span className="text-stone-600">({level(i.level).label.toLowerCase()})</span></span>
                <Button variant="ghost" className="py-2.5 shrink-0" aria-label={`Add ${i.name}`} onClick={() => accept([i])}>Add</Button>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 mt-3">
            {left.length > 1 && <Button variant="soft" className="py-2.5" onClick={() => accept(left)}>Add all {left.length}</Button>}
            <Button variant="ghost" className="py-2.5" onClick={() => setIdeas(null)}>No thanks</Button>
          </div>
        </>
      ) : (
        <button type="button" onClick={ask} disabled={busy} className="inline-flex items-center gap-2 py-2.5 font-semibold text-brand-700 hover:underline underline-offset-4 disabled:opacity-60">
          {busy && <Loader2 size={16} className="animate-spin" />} {busy ? 'Asking the AI' : 'Ask the AI what to expect'}
        </button>
      )}
      {message && <p className="mt-1 text-stone-600 max-w-prose">{message}</p>}
    </div>
  );
}
