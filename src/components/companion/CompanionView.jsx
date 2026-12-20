import { useCallback, useEffect, useRef, useState } from 'react';
import { Library, Send, Trash2 } from 'lucide-react';
import { library } from '../../lib/library';
import { starters } from '../../lib/companion';
import { newId } from '../../lib/bookShape';
import { fmtShortDate } from '../../lib/format';
import { STATUS_OPTIONS } from '../../lib/status';
import { useCover } from '../../hooks/useCover';
import BookCover from '../ui/BookCover';
import Tabs from '../ui/Tabs';
import { useToast } from '../ui/ToastProvider';
import Chat from './Chat';
import NextRead from './NextRead';

/**
 * One place for BookNook's AI: talk about your books, or find a new one. Every
 * chat is saved on this device, to come back to. `opening` is how another screen
 * starts a chat: { book, mode, question, id }.
 */
export default function CompanionView({ books, onAdd, onOpenBook, opening }) {
  const [mode, setMode] = useState(opening?.mode || 'talk');
  const [chats, setChats] = useState(null); // null until they've been read
  const [open, setOpen] = useState(null); // { chat, question? }
  const [about, setAbout] = useState('');
  const toast = useToast();

  const begin = useCallback((book, question) => {
    setOpen({ chat: { id: newId(), bookId: book?._id || null, title: book?.title || '', at: new Date().toISOString(), messages: [] }, question });
  }, []);

  // A question from another screen goes on with the last chat about that book, or starts one.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    library.chats().catch(() => []).then((saved) => {
      setChats(saved);
      if (!opening || opening.mode === 'find') return;
      const last = opening.book && saved.find((c) => c.bookId === opening.book._id);
      if (last) setOpen({ chat: last, question: opening.question });
      else if (opening.book || opening.question) begin(opening.book, opening.question);
    });
  }, [opening, begin]);

  const remove = async (chat) => {
    try {
      setChats(await library.deleteChat(chat.id));
      toast.success('Chat deleted.', 8000, { label: 'Undo', onClick: () => library.saveChat(chat).then(() => library.chats()).then(setChats) });
    } catch {
      toast.error('Couldn’t delete that chat.');
    }
  };

  if (!chats) return null;
  if (open && mode === 'talk') {
    return <Chat key={open.chat.id} start={open.chat} question={open.question} books={books} onSaved={setChats} onClose={() => setOpen(null)} />;
  }

  const book = books.find((b) => b._id === about) || null;
  return (
    <div className="animate-in fade-in mb-10">
      <div className="max-w-3xl">
        <h1 className="bn-title">Talk it over</h1>
        <Tabs label="Companion" className="mt-2 mb-6" tabs={[['talk', 'Talk about books'], ['find', 'Find a book']]} value={mode} onChange={setMode} />
      </div>
      {mode === 'find' ? <NextRead books={books} onAdd={onAdd} onOpenBook={onOpenBook} question={opening?.mode === 'find' ? opening.question : ''} /> : (
        <div className="max-w-3xl">
          <p>Ask about one book or your whole shelf. Every chat is saved here.</p>
          <label className="flex flex-wrap items-center gap-x-2 mt-4">
            Start a new chat about
            <select value={about} onChange={(e) => setAbout(e.target.value)} className="min-w-0 max-w-full truncate min-h-11 bg-transparent border-b-[1.5px] border-ink rounded-none">
              <option value="">my whole shelf</option>
              {STATUS_OPTIONS.map(({ value, label }) => {
                const list = books.filter((b) => b.status === value);
                return list.length > 0 && <optgroup key={value} label={label}>{list.map((b) => <option key={b._id} value={b._id}>{b.title}</option>)}</optgroup>;
              })}
            </select>
          </label>
          <div className="grid gap-2.5 mt-4">
            {starters(books, book).map((s) => <button key={s} onClick={() => begin(book, s)} className="bg-surface shadow-[0_2px_4px_#2b262033,0_8px_16px_-8px_#2b262044] px-4 py-3 text-left">{s}</button>)}
          </div>
          <Ask label="Your question" placeholder="Or ask anything" onAsk={(q) => begin(book, q)} />

          <h2 className="text-2xl mt-10">Your chats</h2>
          {chats.length ? (
            <ul className="mt-2">
              {chats.map((c) => <ChatRow key={c.id} chat={c} book={books.find((b) => b._id === c.bookId)} onOpen={() => setOpen({ chat: c })} onDelete={() => remove(c)} />)}
            </ul>
          ) : <p className="mt-2 text-stone-600">No chats yet. Ask something above and it will be kept here.</p>}
        </div>
      )}
    </div>
  );
}

function Ask({ label, placeholder, onAsk }) {
  const [text, setText] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) onAsk(text.trim()); }} className="flex items-center mt-4 border-b-2 border-ink focus-within:border-brand-500">
      <input value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} aria-label={label} placeholder={placeholder} className="flex-1 min-w-0 min-h-12 bg-transparent placeholder:text-stone-500 focus:outline-none" />
      <button type="submit" disabled={!text.trim()} aria-label="Ask" className="shrink-0 w-12 h-12 grid place-items-center disabled:opacity-50"><Send size={20} /></button>
    </form>
  );
}

const DAY = 86400000;
function when(iso) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const t = Date.parse(iso);
  return t >= midnight ? 'Today' : t >= midnight - DAY ? 'Yesterday' : fmtShortDate(iso);
}

function ChatRow({ chat, book, onOpen, onDelete }) {
  const name = book?.title || chat.title || 'Your whole shelf';
  const last = (chat.messages.at(-1)?.text || '').replace(/[*_#`>]/g, '');
  return (
    <li className="flex items-center border-b border-stone-300">
      <button onClick={onOpen} className="flex-1 min-w-0 flex items-center gap-3.5 py-3 text-left">
        {book ? <Thumb book={book} /> : <span className="bn-cloth text-cream shrink-0 w-11 h-16 rounded-[2px_4px_4px_2px] grid place-items-center"><Library size={18} /></span>}
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="text-lg leading-tight line-clamp-2">{name}</span>
            <time dateTime={chat.at} className="shrink-0 text-sm italic text-stone-600">{when(chat.at)}</time>
          </span>
          <span className="block mt-0.5 truncate text-stone-600">{last}</span>
        </span>
      </button>
      <button onClick={onDelete} aria-label={`Delete the chat about ${name}`} className="shrink-0 w-11 h-12 grid place-items-center text-stone-600 hover:text-status-dnf"><Trash2 size={19} /></button>
    </li>
  );
}

function Thumb({ book }) {
  const coverUrl = useCover(book);
  return <span className="bn-book relative block shrink-0 w-11 h-16"><BookCover book={{ ...book, coverUrl }} rounded="rounded-[2px]" className="w-full h-full" showTitle={false} /></span>;
}
