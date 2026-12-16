import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import Button from '../ui/Button';
import BookCover from '../ui/BookCover';
import BookLoader from '../ui/BookLoader';
import { searchBooks } from '../../lib/bookSearch';
import { parseSuggestions } from '../../lib/aiBooks';
import { isSameBook, isSameTitle } from '../../lib/recommendations';
import { SPINE_COLORS } from '../../lib/status';
import { useApi } from '../../hooks/useApi';
import { useShelfFit } from '../../hooks/useShelfFit';

const link = 'font-semibold text-brand-700 underline underline-offset-4 decoration-brand-300 hover:decoration-brand-600';

/** Find the book: by title, author or ISBN, or by describing what you remember of it. */
export default function FindBook({ active, books, added, onChoose, onOpenBook, onDone }) {
  const [describing, setDescribing] = useState(false);
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState({ for: '', results: [], error: '' });
  const heading = useRef(null);
  const text = query.trim();
  const ready = text.length > 2;
  const searching = ready && answer.for !== `${text}#${attempt}`;

  useEffect(() => {
    if (!ready) return undefined;
    const asked = new AbortController(); // so a slow earlier answer can't replace a newer one
    const finish = (a) => !asked.signal.aborted && setAnswer({ for: `${text}#${attempt}`, results: [], error: '', ...a });
    const t = setTimeout(() => {
      searchBooks(text, { signal: asked.signal }).then(
        (results) => finish({ results: results.map((r, i) => ({ ...r, coverColor: SPINE_COLORS[i % SPINE_COLORS.length] })) }),
        (err) => finish({ error: navigator.onLine === false ? 'You’re offline, so there’s no searching right now.' : err.message })
      );
    }, 350);
    return () => { clearTimeout(t); asked.abort(); };
  }, [text, ready, attempt]);

  // Coming back from a book, focus the heading (it says what was just added)
  // rather than the search box, which would pop the phone's keyboard up over it.
  const left = useRef(false);
  useEffect(() => {
    if (!active) left.current = true;
    else if (left.current) heading.current?.focus({ preventScroll: true });
  }, [active]);

  const byHand = () => onChoose({ title: ready && !answer.results.length ? text : '', author: '', byHand: true });
  const { results, error } = answer;

  return (
    <div className="h-full overflow-y-auto overscroll-contain px-5 sm:px-8 pt-5 sm:pt-7 pb-[calc(env(safe-area-inset-bottom)+2rem)]">
      <h2 ref={heading} tabIndex={-1} className="font-display font-semibold text-[1.7rem] sm:text-4xl leading-tight tracking-tight pr-12 outline-none text-balance">
        {describing ? 'What do you remember?' : added.length ? `“${added[0].title}” is on your shelf` : 'What are you adding?'}
      </h2>

      {describing ? (
        <Describe books={books} onChoose={onChoose} onOpenBook={onOpenBook} onBack={() => setDescribing(false)} />
      ) : (
        <>
          {added.length > 0 && !ready && <JustAdded added={added} onOpenBook={onOpenBook} onDone={onDone} />}
          <div className="relative mt-5">
            {searching
              ? <Loader2 size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-600 animate-spin" />
              : <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />}
            <input
              autoFocus={!added.length}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Search by title, author or ISBN"
              placeholder={added.length ? 'Add another' : 'Title, author or ISBN'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-surface border border-stone-300 rounded-2xl pl-12 pr-4 py-3.5 text-lg text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400 focus:border-transparent [&::-webkit-search-cancel-button]:grayscale"
            />
          </div>
          <p role="status" className="sr-only">
            {!ready || searching ? '' : error || `${results.length} books found`}
          </p>

          {ready && results.length > 0 && <Results results={results} books={books} onChoose={onChoose} onOpenBook={onOpenBook} />}
          {ready && searching && !results.length && <div className="py-14"><BookLoader size="sm" /></div>}
          {ready && !searching && !results.length && (
            <div className="py-10">
              <p className="font-display text-xl text-ink text-balance">{error || `Nothing found for “${text}”.`}</p>
              <p className="mt-1.5 text-stone-600">{error ? 'You can still write the book in yourself.' : 'Check the spelling, or write the book in yourself.'}</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button onClick={byHand} className="py-2.5">Write it in</Button>
                {error && <Button variant="soft" className="py-2.5" onClick={() => setAttempt((n) => n + 1)}>Try again</Button>}
              </div>
            </div>
          )}

          <div className="mt-7 space-y-3 text-stone-600">
            <p>Can’t remember the title? <button className={link} onClick={() => setDescribing(true)}>Describe the book</button></p>
            <p>Not in the catalog? <button className={link} onClick={byHand}>Write it in yourself</button></p>
          </div>
        </>
      )}
    </div>
  );
}

/** Search results standing on shelves. Ones the reader has open instead of being added twice. */
function Results({ results, books, onChoose, onOpenBook }) {
  const [ref, perRow] = useShelfFit();
  const rows = [];
  for (let i = 0; i < results.length; i += perRow) rows.push(results.slice(i, i + perRow));

  return (
    <div ref={ref} className="mt-7 space-y-6">
      {rows.map((row, r) => (
        <div key={row[0].id} className="bn-labeled-shelf gap-x-4 sm:gap-x-6 px-2 sm:px-4" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
          <div className="bn-ledge -mx-2 sm:-mx-4" aria-hidden="true" />
          {row.map((book, i) => {
            const mine = books.find((b) => isSameTitle(b, book));
            return (
              <button key={book.id} onClick={() => (mine ? onOpenBook(mine) : onChoose(book))} style={{ gridColumn: i + 1 }} className="group min-w-0">
                <span className="bn-book relative block w-full aspect-[2/3] self-end">
                  <BookCover book={book} rounded="rounded-[3px]" className="w-full h-full" titleClass="text-xs sm:text-sm" priority={r < 2 ? 'high' : 'auto'} />
                </span>
                <span />
                <span className="block pt-2">
                  <span className="text-sm font-semibold leading-snug text-ink line-clamp-2 group-hover:underline underline-offset-2">{book.title}</span>
                  <span className="text-sm leading-snug text-stone-600 line-clamp-1">{book.author}</span>
                  {mine && <span className="block text-sm font-semibold text-status-read">On your shelf</span>}
                </span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function JustAdded({ added, onOpenBook, onDone }) {
  return (
    <div className="mt-5">
      <div className="flex items-end gap-3 px-3 overflow-x-auto no-scrollbar pt-2">
        {added.map((b, i) => (
          <button key={b._id} onClick={() => onOpenBook(b)} aria-label={`Open ${b.title}`} className={`bn-book relative shrink-0 w-[4.5rem] h-[6.75rem] ${i === 0 ? 'bn-shelve' : ''}`}>
            <BookCover book={b} rounded="rounded-[3px]" className="w-full h-full" />
          </button>
        ))}
      </div>
      <div className="bn-ledge" aria-hidden="true" />
      <div className="flex gap-2 mt-5">
        <Button variant="soft" className="py-2.5" onClick={() => onOpenBook(added[0])}>Open its page</Button>
        <Button variant="secondary" className="py-2.5" onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}

const guessPrompt = (memory) => `A reader is trying to work out which book they are thinking of. What they remember:
"""
${memory}
"""
Name up to 4 real, published books it could be, the likeliest first. Leave out any book you aren't sure exists.
For EACH book output exactly these labeled lines and nothing else, with a line containing only "---" between books:
Title: <title>
Author: <author>
Blurb: <which of the remembered details fit, max 16 words, without spoiling the ending>
If nothing fits, output only: NONE`;

/** "The one with the boy and the tiger": the AI guesses, and the catalog confirms each guess is real. */
function Describe({ books, onChoose, onOpenBook, onBack }) {
  const api = useApi();
  const [memory, setMemory] = useState('');
  const [state, setState] = useState({ status: 'idle', guesses: [], error: '' });
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const find = async (e) => {
    e.preventDefault();
    setState({ status: 'thinking', guesses: [], error: '' });
    try {
      const ideas = parseSuggestions(await api.generateAI(guessPrompt(memory.trim().slice(0, 2000)))).slice(0, 4);
      const checked = await Promise.all(ideas.map(async (idea) => {
        const found = await searchBooks(`${idea.title} ${idea.author}`);
        const real = found.find((f) => isSameBook(f, idea));
        return real && { ...real, why: idea.blurb };
      }));
      if (alive.current) setState({ status: 'done', guesses: checked.filter(Boolean), error: '' });
    } catch (err) {
      if (alive.current) setState({ status: 'idle', guesses: [], error: err.message });
    }
  };
  const { status, guesses, error } = state;
  const shelf = useMemo(() => guesses.map((g) => ({ ...g, mine: books.find((b) => isSameTitle(b, g)) })), [guesses, books]);

  return (
    <>
      <form onSubmit={find} className="mt-4">
        <label htmlFor="remember" className="block text-stone-600 mb-3">The plot, a character, the cover, when you read it. Any scrap helps.</label>
        <textarea
          id="remember"
          autoFocus
          rows={4}
          value={memory}
          onChange={(e) => setMemory(e.target.value)}
          placeholder="A boy shares a lifeboat with a tiger"
          className="bn-page w-full text-base text-ink placeholder:text-stone-500 resize-none focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <div className="flex flex-wrap items-center gap-2 mt-4">
          <Button type="submit" className="py-2.5" disabled={memory.trim().length < 8 || status === 'thinking'}>Find my book</Button>
          <Button type="button" variant="ghost" className="py-2.5" onClick={onBack}>Search by title</Button>
        </div>
      </form>
      <div role="status" className="mt-8">
        {status === 'thinking' && <BookLoader size="sm" label="Looking along the shelves" />}
        {error && <p className="text-status-dnf">{error}</p>}
        {status === 'done' && !guesses.length && <p className="text-stone-600">Nothing matched that. Try adding another detail, like where it’s set or roughly when you read it.</p>}
        {shelf.length > 0 && <h3 className="font-display font-semibold text-xl mb-1">Could it be one of these?</h3>}
      </div>
      {shelf.length > 0 && (
        <ul className="divide-y divide-stone-300/70">
          {shelf.map((g) => (
            <li key={g.id}>
              <button onClick={() => (g.mine ? onOpenBook(g.mine) : onChoose(g))} className="group w-full flex items-center gap-4 py-4 text-left">
                <span className="bn-book relative block shrink-0 w-16 h-24"><BookCover book={g} rounded="rounded-[3px]" className="w-full h-full" /></span>
                <span className="min-w-0">
                  <span className="block font-display font-semibold text-lg leading-snug group-hover:underline underline-offset-2">{g.title}</span>
                  <span className="block text-stone-600">{g.author}</span>
                  {g.why && <span className="block mt-1 text-stone-700">{g.why}</span>}
                  {g.mine && <span className="block text-sm font-semibold text-status-read">On your shelf</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
