import { lazy, Suspense, useState } from 'react';
import { Copy, Pencil, Share2, Trash2 } from 'lucide-react';
import MoreMenu from '../ui/MoreMenu';
import Button from '../ui/Button';
import BookCover from '../ui/BookCover';
import { useToast } from '../ui/ToastProvider';
import { insertAt } from '../../hooks/useUndo';
import { useCover } from '../../hooks/useCover';
import { EntryForm } from './WritePage';
import { fmtDate } from '../../lib/format';
import { writtenBy } from '../../lib/journal';
import { highlight } from '../../lib/highlights';
import { renderMarkdown } from '../../lib/markdown';
import { addFollowUp, questionFor } from '../../lib/reflections';

const ShareCard = lazy(() => import('../book/ShareCard'));

/*
 * One thing the reader wrote, wherever it's shown. Each takes the `book` it
 * belongs to, the saved `item` and its `index`, and `actions`:
 *   onUpdate(updates)                 save a change to that book
 *   remove(message, updates, undo)    from useUndo
 * `source`, if given, is shown underneath (the Journal names the book there).
 */

export function Thought({ book, item, index, onUpdate, remove, source }) {
  const [editing, setEditing] = useState(false);
  const typed = writtenBy({ kind: 'thought', item }) === 'typed';
  if (editing) {
    return (
      <EntryForm
        kind="thought"
        initial={item}
        onCancel={() => setEditing(false)}
        onSave={async ({ text }) => {
          if ((await onUpdate({ journalEntries: book.journalEntries.map((e) => (e === item ? { ...e, text } : e)) })) === false) return false;
          setEditing(false);
          return true;
        }}
      />
    );
  }
  return (
    <article className={typed ? 'bn-note max-w-prose rotate-[-0.4deg]' : ''}>
      <div className={`md-content max-w-prose break-words ${typed ? 'bn-typed leading-relaxed' : 'bn-hand'}`} dangerouslySetInnerHTML={{ __html: renderMarkdown(item.text) }} />
      <Footer
        source={source}
        menu={[
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(true) },
          {
            label: 'Delete', icon: Trash2, danger: true,
            onClick: () => remove('Thought deleted.', { journalEntries: book.journalEntries.filter((e) => e !== item) }, (b) => ({ journalEntries: insertAt(b.journalEntries, index, item) })),
          },
        ]}
      />
    </article>
  );
}

export function QuoteLine({ book, item, index, onUpdate, remove, onTag, source }) {
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`“${item.text}” — ${book.title}, ${book.author}${item.page ? ` (p. ${item.page})` : ''}`);
      toast.success('Quote copied.');
    } catch {
      toast.error('Couldn’t copy the quote.');
    }
  };
  if (editing) {
    return (
      <EntryForm
        kind="quote"
        initial={item}
        onCancel={() => setEditing(false)}
        onSave={async (changed) => {
          if ((await onUpdate({ quotes: book.quotes.map((q) => (q === item ? { ...q, ...changed } : q)) })) === false) return false;
          setEditing(false);
          return true;
        }}
      />
    );
  }
  return (
    <article>
      <blockquote className={`break-words max-w-prose ${{ hand: 'bn-hand', typed: 'bn-typed leading-loose' }[item.how] || 'text-xl leading-relaxed'}`}>
        {/* Highlighter ink is the same light color day and night, so its text stays dark. */}
        <span className="box-decoration-clone px-1 py-0.5 rounded-[2px] text-[#33281f]" style={{ backgroundColor: highlight(item.color).bg }}>{item.text}</span>
      </blockquote>
      {item.note && <p className="mt-2 text-ink max-w-prose">{item.note}</p>}
      <Footer
        source={source}
        detail={(item.page > 0 || item.tags?.length > 0) && (
          <span className="flex flex-wrap items-center gap-x-3 text-sm text-stone-600">
            {item.page > 0 && <span>Page {item.page}</span>}
            {(item.tags || []).map((t) => (onTag
              ? <button key={t} type="button" onClick={() => onTag(t)} className="min-h-11 hover:underline underline-offset-4">#{t}</button>
              : <span key={t}>#{t}</span>))}
          </span>
        )}
        menu={[
          { label: 'Copy', icon: Copy, onClick: copy },
          { label: 'Share as a picture', icon: Share2, onClick: () => setSharing(true) },
          { label: 'Edit', icon: Pencil, onClick: () => setEditing(true) },
          {
            label: 'Delete', icon: Trash2, danger: true,
            onClick: () => remove('Quote deleted.', { quotes: book.quotes.filter((q) => q !== item) }, (b) => ({ quotes: insertAt(b.quotes, index, item) })),
          },
        ]}
      />
      {sharing && <Suspense fallback={null}><ShareCard kind="quote" book={book} quote={item} onClose={() => setSharing(false)} /></Suspense>}
    </article>
  );
}

/** A question, the answer, and whatever was added later. Answers are only ever added to. */
export function Reflection({ book, item, index, onUpdate, source }) {
  const [adding, setAdding] = useState(false);
  const [sharing, setSharing] = useState(false);
  const question = questionFor(book, item);
  return (
    <article>
      <Question text={question} quiet />
      <p className="mt-3 bn-hand whitespace-pre-line break-words max-w-prose">{item.text}</p>
      {(item.followUps || []).map((f, i) => (
        <div key={i} className="mt-4 max-w-prose">
          <p className="text-sm text-stone-600">Later, on {fmtDate(f.date)}</p>
          <p className="bn-hand whitespace-pre-line break-words">{f.text}</p>
        </div>
      ))}
      {adding ? (
        <div className="mt-4">
          <FollowUp
            onCancel={() => setAdding(false)}
            onSave={async (text) => { if ((await onUpdate({ reflection: addFollowUp(book, index, text) })) !== false) setAdding(false); }}
          />
        </div>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-1 min-h-11 underline underline-offset-4 decoration-1">Add a later thought</button>
      )}
      <Footer source={source} menu={[{ label: 'Share as a picture', icon: Share2, onClick: () => setSharing(true) }]} />
      {sharing && <Suspense fallback={null}><ShareCard kind="reflection" book={book} answer={{ ...item, prompt: question }} onClose={() => setSharing(false)} /></Suspense>}
    </article>
  );
}

function FollowUp({ onSave, onCancel }) {
  const [text, setText] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSave(text); }}>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        aria-label="A later thought"
        placeholder="What do you think now?"
        className="bn-page field-sizing-content w-full min-h-28 max-h-96 resize-none focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <div className="flex gap-2 mt-3">
        <Button type="submit" className="py-2.5" disabled={!text.trim()}>Add it</Button>
        <Button type="button" variant="ghost" className="py-2.5" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}

/**
 * A reflection question. Most come as an introduction, something the reader wrote,
 * and the question itself, separated by blank lines; the last part is what's asked.
 */
export function Question({ text, quiet = false }) {
  const parts = text.split(/\n{2,}/);
  const ask = parts.pop();
  return (
    <div className="max-w-prose">
      {parts.map((p, i) => (
        <p key={i} className={`mb-2 whitespace-pre-line break-words ${i === 0 ? 'text-stone-600' : `text-ink ${quiet ? '' : 'font-display text-lg leading-relaxed'}`}`}>{p}</p>
      ))}
      <p className={quiet ? 'font-semibold text-ink' : 'text-2xl leading-snug text-balance'}>{ask}</p>
    </div>
  );
}

function Footer({ source, detail, menu }) {
  return (
    <div className="flex items-center justify-between gap-3 mt-1 min-h-11">
      <div className="min-w-0 flex flex-wrap items-center gap-x-4">{source}{detail}</div>
      <MoreMenu label="Options for this entry" items={menu} className="-mr-2.5" />
    </div>
  );
}

/** Which book an entry is from: a little cover and its title, opening the book. */
export function Source({ book, onOpen }) {
  const coverUrl = useCover(book);
  return (
    <button type="button" onClick={() => onOpen(book)} className="group min-w-0 max-w-full flex items-center gap-2.5 py-1.5 text-left">
      <BookCover book={{ ...book, coverUrl }} rounded="rounded-[2px]" className="w-6 h-9 shrink-0 shadow-sm" showTitle={false} />
      <span className="text-sm font-semibold text-stone-700 truncate group-hover:underline underline-offset-4">{book.title}</span>
    </button>
  );
}
