import { useState } from 'react';
import { answerReflection, snoozeReflection } from '../../lib/reflections';
import { useCover } from '../../hooks/useCover';
import { Question } from '../journal/Entries';
import BookCover from '../ui/BookCover';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';

// Unfinished answers by book, so closing the window doesn't lose one.
const drafts = new Map();

/**
 * Looking back: one question at a time, made from the reader's own quotes and
 * notes. Answering (or leaving it) schedules the next one further out.
 */
export default function ReflectionsPanel({ items, onSave, onClose }) {
  const [idx, setIdx] = useState(0);
  const current = items[idx];

  return (
    <Sheet label="Looking back" onClose={onClose}>
      {current ? (
        <Ask
          key={current.book._id}
          item={current}
          place={items.length > 1 ? `${idx + 1} of ${items.length}` : ''}
          onSave={onSave}
          onNext={() => setIdx(idx + 1)}
        />
      ) : (
        <div className="py-10">
          <h2 className="font-display font-semibold text-3xl pr-12">That’s all for now</h2>
          <p className="mt-2 text-stone-600 max-w-prose">Your answers are in your journal. New questions about these books will come back later, a little further apart each time.</p>
          <Button size="lg" className="mt-6" onClick={onClose}>Done</Button>
        </div>
      )}
    </Sheet>
  );
}

function Ask({ item: { book, prompt }, place, onSave, onNext }) {
  const [text, setText] = useState(() => drafts.get(book._id) || '');
  const [busy, setBusy] = useState(false);
  const coverUrl = useCover(book);
  const write = (value) => {
    setText(value);
    drafts.set(book._id, value);
  };
  const finish = async (reflection) => {
    setBusy(true);
    const ok = await onSave(book._id, reflection);
    setBusy(false);
    if (ok === false) return; // the reader has been told; keep what they wrote
    drafts.delete(book._id);
    onNext();
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) finish(answerReflection(book, text)); }}>
      <div className="flex items-end gap-5 pr-10">
        <div className="bn-book relative shrink-0 w-20 h-[7.5rem]">
          <BookCover book={{ ...book, coverUrl }} rounded="rounded-[3px]" className="w-full h-full" priority="high" />
        </div>
        <div className="min-w-0 pb-3">
          <h2 className="font-display font-semibold text-xl leading-tight text-balance break-words">{book.title}</h2>
          {place && <p className="mt-1 text-stone-600 tabular-nums">{place}</p>}
        </div>
      </div>
      <div className="bn-ledge" aria-hidden="true" />

      <div className="mt-6"><Question text={prompt.prompt} /></div>
      <textarea
        value={text}
        onChange={(e) => write(e.target.value)}
        aria-label="Your answer"
        placeholder="Write whatever comes to mind"
        maxLength={20000}
        className="bn-page field-sizing-content w-full min-h-40 max-h-96 resize-none mt-5 font-display text-lg text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
      />
      <div className="flex gap-2 mt-4">
        <Button type="submit" size="lg" disabled={!text.trim() || busy}>Save</Button>
        <Button type="button" size="lg" variant="ghost" disabled={busy} onClick={() => finish(snoozeReflection(book))}>Not now</Button>
      </div>
    </form>
  );
}
