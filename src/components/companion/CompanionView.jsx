import { useEffect, useRef, useState } from 'react';
import { Send, RotateCcw, Loader2, ShieldCheck } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { library } from '../../lib/library';
import { companionPrompt, starters } from '../../lib/companion';
import { renderMarkdown } from '../../lib/markdown';
import DiscoverView from '../discover/DiscoverView';

/**
 * One place for BookNook's AI: talk about your books, or find a new one. The
 * conversation is saved on this device. `opening` is how another screen starts
 * a chat: { book, mode, question, id }.
 */
export default function CompanionView({ books, onAdd, opening }) {
  const [mode, setMode] = useState(opening?.mode || 'talk');
  return (
    <div className="animate-in fade-in duration-500 mb-10">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display font-semibold text-3xl sm:text-4xl text-ink tracking-tight">Your reading companion</h1>
        <div role="tablist" aria-label="Companion" className="flex gap-6 mt-4 mb-6 border-b border-stone-300/70">
          {[['talk', 'Talk about books'], ['find', 'Find a book']].map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={mode === id}
              onClick={() => setMode(id)}
              className={`py-3 -mb-px border-b-2 font-semibold ${mode === id ? 'border-brand-500 text-ink' : 'border-transparent text-stone-500 hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {mode === 'find' ? <DiscoverView books={books} onAdd={onAdd} /> : <Chat books={books} opening={opening} />}
    </div>
  );
}

function Chat({ books, opening }) {
  const api = useApi();
  const [messages, setMessages] = useState([]);
  const [bookId, setBookId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const run = useRef(0); // ignore an answer that arrives after "Start over"
  const book = books.find((b) => b._id === bookId) || null;

  const send = async (text, { history = messages, about = book } = {}) => {
    const question = text.trim();
    if (!question || busy) return;
    const asked = [...history, { role: 'user', text: question }];
    const id = ++run.current;
    setMessages(asked);
    setDraft('');
    setError('');
    setBusy(true);
    try {
      const answer = await api.generateAI(companionPrompt({ books, book: about, messages: asked }));
      if (id !== run.current) return;
      const next = [...asked, { role: 'ai', text: answer }];
      setMessages(next);
      library.saveChat({ messages: next.slice(-60), bookId: about?._id || null }).catch(() => {});
    } catch (err) {
      if (id !== run.current) return;
      setMessages(history); // give the question back so it can be sent again
      setDraft(question);
      setError(err.message);
    } finally {
      if (id === run.current) setBusy(false);
    }
  };

  // Pick up the saved conversation; a question from another screen continues it,
  // unless it's about a different book, which starts a new one.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    library.chat().catch(() => ({ messages: [], bookId: null })).then((saved) => {
      const about = opening?.book ? opening.book : books.find((b) => b._id === saved.bookId) || null;
      const history = opening?.book && opening.book._id !== saved.bookId ? [] : saved.messages;
      setBookId(about?._id || null);
      setMessages(history);
      setLoaded(true);
      if (opening?.question) send(opening.question, { history, about });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per opening (the view is keyed by it)
  }, []);

  useEffect(() => {
    if (messages.length || busy) endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' });
  }, [messages.length, busy]);

  const startOver = (nextBook = bookId) => {
    run.current += 1;
    setBusy(false);
    setMessages([]);
    setError('');
    setBookId(nextBook);
    library.saveChat({ messages: [], bookId: nextBook }).catch(() => {});
  };

  if (!loaded) return null;
  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <label htmlFor="about" className="text-stone-600 shrink-0">About</label>
        <select
          id="about"
          value={bookId || ''}
          onChange={(e) => startOver(e.target.value || null)}
          className="min-w-0 flex-1 sm:flex-none sm:max-w-sm bg-surface border border-stone-300 rounded-xl px-3 py-2.5 font-semibold text-ink"
        >
          <option value="">my whole shelf</option>
          {[['reading', 'Reading now'], ['read', 'Finished'], ['want_to_read', 'Want to read'], ['dnf', 'Set aside']].map(([status, label]) => {
            const list = books.filter((b) => b.status === status);
            return list.length ? (
              <optgroup key={status} label={label}>
                {list.map((b) => <option key={b._id} value={b._id}>{b.title}</option>)}
              </optgroup>
            ) : null;
          })}
        </select>
        {messages.length > 0 && (
          <button onClick={() => startOver()} className="ml-auto shrink-0 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-ink py-2">
            <RotateCcw size={15} /> <span className="hidden sm:inline">Start over</span><span className="sr-only sm:hidden">Start over</span>
          </button>
        )}
      </div>

      {messages.length === 0 && !busy ? (
        <div className="py-4">
          <p className="font-display text-2xl text-ink leading-snug max-w-xl">
            {book ? `Let’s talk about ${book.title}.` : 'Ask about anything on your shelf.'}
          </p>
          <p className="text-stone-600 mt-2 max-w-xl">
            {book && book.status !== 'read' ? `I won’t spoil anything past page ${book.currentPage || 0}.` : book ? 'You’ve finished it, so nothing is off limits.' : 'I know what you’ve read and how you rated it.'}
          </p>
          <div className="flex flex-col items-start gap-2 mt-6">
            {starters(books, book).map((s) => (
              <button key={s} onClick={() => send(s)} className="text-left rounded-2xl border border-stone-300 bg-surface px-4 py-3 text-ink hover:border-brand-400">{s}</button>
            ))}
          </div>
        </div>
      ) : (
        <ol className="space-y-6" aria-live="polite">
          {messages.map((m, i) =>
            m.role === 'user' ? (
              <li key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand-500 text-white px-4 py-3 whitespace-pre-wrap">{m.text}</li>
            ) : (
              <li key={i} className="md-content max-w-[92%] text-ink text-[17px] leading-relaxed" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.text) }} />
            )
          )}
          {busy && <li className="flex items-center gap-2 text-stone-600"><Loader2 size={17} className="animate-spin" /> Thinking it over</li>}
        </ol>
      )}
      <div ref={endRef} className="scroll-mb-48" />

      <div className="sticky bottom-16 md:bottom-0 mt-8 pt-3 pb-4 bg-paper mb-[env(safe-area-inset-bottom)]">
        {error && <p role="alert" className="text-sm text-status-dnf mb-2">{error}</p>}
        <form
          onSubmit={(e) => { e.preventDefault(); send(draft); }}
          className="flex items-end gap-2 rounded-2xl bg-surface border border-stone-300 pl-4 pr-1.5 py-1.5 focus-within:border-brand-500"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(draft); } }}
            rows={1}
            maxLength={2000}
            aria-label="Message your reading companion"
            placeholder="Ask anything"
            className="flex-1 min-w-0 resize-none field-sizing-content max-h-40 bg-transparent py-2 text-ink placeholder:text-stone-500 focus:outline-none"
          />
          <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="shrink-0 w-10 h-10 rounded-xl bg-brand-500 text-white grid place-items-center disabled:opacity-40">
            <Send size={17} />
          </button>
        </form>
        <p className="flex items-start gap-1.5 text-xs text-stone-600 mt-2">
          <ShieldCheck size={14} className="shrink-0 mt-px" />
          {book
            ? `Sends your question, your shelf’s titles and ratings, and your notes on ${book.title}. AI can get details wrong.`
            : 'Sends your question and your shelf’s titles and ratings, never your notes. AI can get details wrong.'}
        </p>
      </div>
    </div>
  );
}
