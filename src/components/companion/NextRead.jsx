import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';
import Button from '../ui/Button';
import Chip from '../ui/Chip';
import Choice from '../ui/Choice';
import BookCover from '../ui/BookCover';
import BookButton from '../ui/BookButton';
import BookLoader from '../ui/BookLoader';
import { useToast } from '../ui/ToastProvider';
import { useApi } from '../../hooks/useApi';
import { useProfile } from '../../context/ProfileContext';
import { GENRE_OPTIONS } from '../../lib/genres';
import { GUESSED_PAGES } from '../../lib/newBook';
import { addNotForMe, alreadyWaiting, checkSuggestion, nextReadPrompt, openers } from '../../lib/nextRead';
import { fetchRecommendations, isSameBook, suggestionKey } from '../../lib/recommendations';
import { randomSpine } from '../../lib/status';

const HOW_MANY = 6;
const BLANK = { query: '', length: 'any', genre: 'any' };
const makeSeed = () => Math.random().toString(36).slice(2, 8);

// The last search stays while the app is open, so a look at another tab doesn't lose it.
let kept = { form: BLANK, asked: null, ideas: [], waiting: [], seen: [] };

/**
 * A bookseller for the reader's next book: say what you feel like, and each
 * suggestion comes with why it suits you. Every one is looked up in the book
 * catalog first, so it's a real book. `question` starts a search right away.
 */
export default function NextRead({ books, onAdd, onOpenBook, question }) {
  const api = useApi();
  const toast = useToast();
  const { profile, updateProfile } = useProfile();
  const [form, setForm] = useState(kept.form);
  const [asked, setAsked] = useState(kept.asked); // the search the results are for
  const [ideas, setIdeas] = useState(kept.ideas);
  const [waiting, setWaiting] = useState(kept.waiting); // [{ id, why }], unread books that suit it
  const [busy, setBusy] = useState(''); // '' | 'new' | 'more'
  const [message, setMessage] = useState('');
  const seen = useRef(kept.seen);
  const run = useRef(0); // ignore an answer to an older search
  const results = useRef(null);
  useEffect(() => { kept = { form, asked, ideas, waiting, seen: seen.current }; }, [form, asked, ideas, waiting]);

  const find = async (request, more = false) => {
    const id = ++run.current;
    setBusy(more ? 'more' : 'new');
    setMessage('');
    if (!more) {
      seen.current = [];
      setForm(request);
      setAsked(request);
      setIdeas([]);
      setWaiting([]);
    }
    const seed = makeSeed();
    let mine = [];
    try {
      const found = await fetchRecommendations({
        generate: async (prompt) => {
          const raw = await api.generateAI(prompt);
          if (!more && !mine.length) mine = alreadyWaiting(raw, books);
          return raw;
        },
        // A couple extra, since some won't be in the catalog.
        buildPrompt: (avoid, count) => nextReadPrompt({ ...request, books, avoid, count: count + 2, seed }),
        check: (idea) => checkSuggestion(idea, { length: request.length }),
        shelf: books,
        exclude: [...seen.current, ...(profile.notForMe || [])],
        want: HOW_MANY,
      });
      if (id !== run.current) return;
      seen.current = [...seen.current, ...found];
      setIdeas((list) => (more ? [...list, ...found] : found));
      if (!more) setWaiting(mine.map(({ book, why }) => ({ id: book._id, why })));
      if (!found.length && !mine.length) setMessage(more ? 'That’s everything for this one. Try asking for something a little different.' : 'Nothing new came up for that. Try saying it another way, or allow any length.');
    } catch (err) {
      if (id !== run.current) return;
      setMessage(err.message);
    } finally {
      if (id === run.current) setBusy('');
    }
  };

  // Another screen can open this with something to look for.
  const started = useRef(false);
  useEffect(() => {
    if (!question || started.current) return;
    started.current = true;
    find({ ...BLANK, query: question });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once per opening (the view is keyed by it)
  }, []);

  useEffect(() => {
    if (busy === 'new') results.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [busy]);

  const startOver = () => {
    run.current += 1;
    seen.current = [];
    setBusy('');
    setForm(BLANK);
    setAsked(null);
    setIdeas([]);
    setWaiting([]);
    setMessage('');
  };

  const add = async (idea) => {
    const { title, author, genre, coverUrl, totalPages, summary } = idea;
    await onAdd({ title, author, genre, coverUrl, summary, totalPages: totalPages || GUESSED_PAGES, status: 'want_to_read', coverColor: randomSpine() }, { quiet: true });
  };
  const notForMe = async (idea) => {
    const before = profile.notForMe || [];
    const at = ideas.indexOf(idea);
    setIdeas((list) => list.filter((x) => x !== idea));
    try {
      await updateProfile({ notForMe: addNotForMe(before, idea) });
    } catch {
      /* still hidden for now, and kept out of this search by `seen` */
    }
    toast.success(`“${idea.title}” won’t be suggested again.`, 8000, {
      label: 'Undo',
      onClick: () => {
        setIdeas((list) => [...list.slice(0, at), idea, ...list.slice(at)]);
        updateProfile({ notForMe: before }).catch(() => {});
      },
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (form.query.trim()) find({ ...form, query: form.query.trim() });
  };
  const suited = waiting.map((w) => ({ ...w, book: books.find((b) => b._id === w.id) })).filter((w) => w.book);
  const any = ideas.length > 0 || suited.length > 0;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="max-w-3xl mx-auto">
        <form onSubmit={submit}>
          <label htmlFor="next-read" className="block font-display font-semibold text-2xl text-ink mb-3">What do you feel like reading?</label>
          <textarea
            id="next-read"
            value={form.query}
            onChange={(e) => setForm({ ...form, query: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) submit(e); }}
            rows={2}
            maxLength={500}
            enterKeyHint="search"
            placeholder="A mood, a story you loved, the kind of evening you want"
            className="bn-page field-sizing-content w-full min-h-28 max-h-72 resize-none font-display text-lg text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
          <div className="mt-4 flex flex-wrap items-end gap-x-4 sm:gap-x-6 gap-y-4">
            <Choice label="Length" options={[['any', 'Any'], ['short', 'Short'], ['long', 'Long']]} value={form.length} onChange={(length) => setForm({ ...form, length })} />
            <label className="block flex-1 min-w-28 sm:max-w-56">
              <span className="block text-sm font-semibold text-ink mb-1.5">Genre</span>
              <select value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} className="w-full truncate bg-transparent border-b-[1.5px] border-ink rounded-none pl-1 pr-2 py-2.5 text-sm font-semibold text-ink">
                <option value="any">Any</option>
                {GENRE_OPTIONS.filter((g) => g !== 'Other').map((g) => <option key={g}>{g}</option>)}
              </select>
            </label>
            <Button type="submit" size="lg" disabled={!form.query.trim() || busy === 'new'} className="max-sm:w-full">Find me a book</Button>
          </div>
        </form>

        {!asked && (
          <div className="mt-8">
            <p className="text-sm font-semibold text-ink mb-2">Or start from here</p>
            <div className="flex flex-wrap gap-2">
              {openers(books).map((o) => (
                <Chip key={o.label} className="min-h-11 max-w-full truncate" onClick={() => find({ ...form, query: o.query })}>{o.label}</Chip>
              ))}
            </div>
          </div>
        )}
        <p className="mt-5 text-sm text-stone-600 max-w-prose">Sends your request with titles and ratings from your shelf to the AI, never your notes. Each book is then looked up in a public book catalog.</p>
        {profile.notForMe?.length > 0 && (
          <p className="mt-1 text-sm text-stone-600">
            {profile.notForMe.length === 1 ? 'One book is' : `${profile.notForMe.length} books are`} marked as not for you.{' '}
            <button type="button" className="py-2 font-semibold text-brand-700 hover:underline underline-offset-4" onClick={() => updateProfile({ notForMe: [] }).catch(() => {})}>Allow them again</button>
          </p>
        )}
      </div>

      {/* Tall enough while empty that it can be scrolled to the top. */}
      <div ref={results} className={`scroll-mt-20 ${asked ? 'min-h-dvh' : ''}`}>
        {asked && (
          <div className="mt-10 mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 className="min-w-0 font-display font-semibold text-2xl text-ink text-balance break-words line-clamp-3">{asked.query}</h2>
            <button type="button" onClick={startOver} className="py-2.5 font-semibold text-brand-700 hover:underline underline-offset-4">Start over</button>
          </div>
        )}
        <div aria-live="polite">
          {busy === 'new' && <div className="py-12"><BookLoader label="Looking along the shelves" /></div>}
          {message && !any && !busy && <p className="py-4 text-ink max-w-prose">{message}</p>}
        </div>

        {suited.length > 0 && (
          <section className="mb-12">
            <h3 className="font-display font-semibold text-xl text-ink mb-4">Already waiting on your shelf</h3>
            <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
              {suited.map(({ book, why }) => (
                <Stand key={book._id} book={book} note={why} cover={<BookButton book={book} onOpen={onOpenBook} className="w-28 h-[168px]" titleClass="text-sm" />}>
                  <Button variant="soft" className="py-2.5" onClick={() => onOpenBook(book)}>Open its page</Button>
                </Stand>
              ))}
            </div>
          </section>
        )}

        {ideas.length > 0 && (
          <section>
            {suited.length > 0 && <h3 className="font-display font-semibold text-xl text-ink mb-4">New to you</h3>}
            <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
              {ideas.map((idea) => (
                <Idea
                  key={suggestionKey(idea)}
                  idea={idea}
                  mine={books.find((b) => isSameBook(b, idea))}
                  onAdd={() => add(idea)}
                  onOpen={onOpenBook}
                  onMore={() => find({ ...form, query: `Something like "${idea.title}" by ${idea.author}` })}
                  onDismiss={() => notForMe(idea)}
                />
              ))}
            </div>
          </section>
        )}
        {any && !busy && message && <p role="status" className="mt-10 text-ink max-w-prose">{message}</p>}
        {any && busy !== 'new' && (
          <Button variant="soft" size="lg" className="mt-10" onClick={() => find(asked, true)} disabled={busy === 'more'}>
            {busy === 'more' && <Loader2 size={18} className="animate-spin" />} Show me more
          </Button>
        )}
      </div>
    </div>
  );
}

/** A book on its own bit of shelf, with the bookseller's note hanging from the ledge. */
function Stand({ book, cover, note, children }) {
  const facts = [book.totalPages > 0 ? `${book.totalPages} pages` : '', book.genre !== 'Other' ? book.genre : ''].filter(Boolean).join(', ');
  return (
    <article className="min-w-0">
      <div className="flex items-end gap-5 px-3">
        {cover}
        <div className="min-w-0 pb-4">
          <h4 className={`font-display font-semibold leading-[1.15] text-ink text-balance break-words line-clamp-4 ${book.title.length > 40 ? 'text-lg' : 'text-2xl'}`}>{book.title}</h4>
          <p className="mt-1 text-stone-700">{book.author}</p>
          {facts && <p className="mt-0.5 text-sm text-stone-600">{facts}</p>}
        </div>
      </div>
      <div className="bn-ledge relative z-10" aria-hidden="true" />
      {note && <p className="bn-shelf-note mx-3 font-display text-lg leading-snug text-ink text-pretty">{note}</p>}
      <div className="mt-3 px-3 flex flex-wrap items-center gap-x-1 gap-y-1">{children}</div>
    </article>
  );
}

function Idea({ idea, mine, onAdd, onOpen, onMore, onDismiss }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const quiet = 'min-h-11 px-3 text-sm font-semibold text-stone-700 hover:text-ink hover:underline underline-offset-4';
  return (
    <Stand
      book={idea}
      note={idea.blurb}
      cover={<div className="bn-book relative shrink-0 w-28 h-[168px]"><BookCover book={idea} rounded="rounded-[3px]" className="w-full h-full" titleClass="text-sm p-1" priority="high" /></div>}
    >
      {mine ? (
        <Button variant="soft" className="py-2.5 mr-1" onClick={() => onOpen(mine)}>On your shelf, open it</Button>
      ) : (
        <Button className="py-2.5 mr-1" disabled={busy} onClick={async () => { setBusy(true); await onAdd(); setBusy(false); }}>Want to read</Button>
      )}
      {idea.summary && (
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${quiet} inline-flex items-center gap-1`}>
          What it’s about <ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
      {open && <p className="basis-full py-2 text-ink leading-relaxed max-w-prose">{idea.summary}</p>}
      <div className="basis-full flex flex-wrap -ml-3">
        <button type="button" className={quiet} onClick={onMore}>More like this</button>
        {!mine && <button type="button" className={quiet} onClick={onDismiss}>Not for me</button>}
      </div>
      {idea.unchecked && <p className="basis-full text-sm text-stone-600">The book catalog couldn’t be reached, so this one hasn’t been checked.</p>}
    </Stand>
  );
}
