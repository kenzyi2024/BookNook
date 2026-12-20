import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, ShieldCheck } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useBackToClose } from '../../hooks/useBackToClose';
import { companionPrompt, starters } from '../../lib/companion';
import { library } from '../../lib/library';
import { renderMarkdown } from '../../lib/markdown';

const KEPT = 200; // messages saved per chat

/**
 * One chat: the reader in their own hand, the companion on the typewriter. It's
 * saved after every answer, even one that arrives once the reader has gone to
 * another screen. `question` is asked right away.
 */
export default function Chat({ start, question, books, onSaved, onClose }) {
  const api = useApi();
  const [messages, setMessages] = useState(start.messages);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const book = books.find((b) => b._id === start.bookId) || null;
  const gone = Boolean(start.bookId && !book); // the book has left the shelf
  useBackToClose(onClose);

  const send = async (text) => {
    const asking = text.trim();
    if (!asking || busy) return;
    const asked = [...messages, { role: 'user', text: asking }];
    setMessages(asked);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const answer = await api.generateAI(companionPrompt({ books, book, messages: asked }));
      const next = [...asked, { role: 'ai', text: answer }];
      setMessages(next);
      const chat = { ...start, title: book?.title || start.title, at: new Date().toISOString(), messages: next.slice(-KEPT) };
      library.saveChat(chat).then(onSaved).catch(() => setError('This device couldn’t save the chat, so it will be gone when you leave.'));
    } catch (err) {
      setMessages(messages); // give the question back so it can be sent again
      setDraft(asking);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (question) send(question); // eslint-disable-line react-hooks/set-state-in-effect -- asks what the reader already typed elsewhere
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per chat (it's keyed by id)
  }, []);

  useEffect(() => {
    if (messages.length || busy) endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages.length, busy]);

  const used = new Set(messages.filter((m) => m.role === 'user').map((m) => m.text));
  const ideas = starters(books, book).filter((s) => !used.has(s)).slice(0, 3);
  const knows = gone ? 'This book is no longer on your shelf'
    : !book ? 'Knows your titles and ratings'
      : book.status === 'read' ? 'You’ve finished it, so nothing is off limits'
        : `No spoilers past page ${book.currentPage || 0}`;

  return (
    <div className="max-w-3xl">
      <div className="sticky top-(--bar) z-20 -mx-4 px-4 sm:mx-0 sm:px-0 flex items-center gap-3 py-3 bg-paper border-b border-stone-300">
        <button onClick={onClose} aria-label="All chats" className="shrink-0 w-11 h-11 rounded-full border-[1.5px] border-ink grid place-items-center"><ArrowLeft size={20} /></button>
        <div className="min-w-0">
          <h1 className="text-xl leading-tight line-clamp-2">{book?.title || start.title || 'Your whole shelf'}</h1>
          <p className="text-sm italic text-stone-600 leading-snug">{knows}</p>
        </div>
      </div>

      <ol className="flex flex-col justify-end gap-5 py-5 min-h-[calc(100dvh-27rem)]" aria-live="polite">
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <li key={i} className="bn-slip bn-hand self-end max-w-[86%] bg-surface shadow-[0_2px_4px_#2b262033,0_12px_24px_-8px_#2b262044] px-4 pt-3 pb-2 rotate-[0.6deg] whitespace-pre-wrap break-words">{m.text}</li>
          ) : (
            <li key={i} className="bn-slip md-content bn-typed self-start max-w-[94%] leading-relaxed pl-4 border-l-[3px] border-brand-500 break-words" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }} />
          )
        )}
        {busy && <li className="bn-dots self-start pl-4 border-l-[3px] border-brand-500 py-2"><span className="sr-only">Thinking it over</span><i /><i /><i /></li>}
      </ol>
      <div ref={endRef} className="scroll-mb-60" />

      <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:bottom-0 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 pt-1 pb-3 bg-paper">
        {error && <p role="alert" className="text-status-dnf mb-2">{error}</p>}
        {ideas.length > 0 && !busy && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-1.5">
            {ideas.map((s) => <button key={s} onClick={() => send(s)} className="shrink-0 whitespace-nowrap min-h-11 px-3.5 rounded-[4px] shadow-[inset_0_0_0_1.5px_var(--color-stone-300)]">{s}</button>)}
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(draft); }} className="flex items-end border-b-2 border-ink focus-within:border-brand-500">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
            rows={1}
            maxLength={2000}
            aria-label="Message your reading companion"
            placeholder={messages.length ? 'Keep talking' : 'Ask anything'}
            className="flex-1 min-w-0 resize-none field-sizing-content max-h-40 bg-transparent py-3 placeholder:text-stone-500 focus:outline-none"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="shrink-0 w-12 h-12 grid place-items-center disabled:opacity-50"><Send size={20} /></button>
        </form>
        <p className="flex items-start gap-1.5 text-xs italic text-stone-600 mt-2">
          <ShieldCheck size={15} className="shrink-0 mt-0.5" />
          {book
            ? 'Sends this chat, your shelf’s titles and ratings, and your notes on this book. AI can get details wrong.'
            : 'Sends this chat and your shelf’s titles and ratings, never your notes. AI can get details wrong.'}
        </p>
      </div>
    </div>
  );
}
