import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import PageHeader from '../ui/PageHeader';
import Tabs from '../ui/Tabs';
import Chip from '../ui/Chip';
import Button from '../ui/Button';
import MoreMenu from '../ui/MoreMenu';
import BookButton from '../ui/BookButton';
import { useToast } from '../ui/ToastProvider';
import WritePage from './WritePage';
import Threads from './Threads';
import { Thought, QuoteLine, Reflection, Source } from './Entries';
import { useShelfUndo } from '../../hooks/useUndo';
import { allTags, bookInHand, byDay, diaryEntries, entryKey, matches, quoteCollection } from '../../lib/journal';
import { journalToMarkdown, downloadMarkdown } from '../../lib/exportMd';
import { STATUS_OPTIONS } from '../../lib/status';

const TABS = [['diary', 'Diary'], ['quotes', 'Quotes'], ['threads', 'Threads']];
const SOME = 30; // entries shown before "Show older"

/**
 * The reader's journal: a page to write on, and everything they've written about
 * any book, by day (Diary), by book (Quotes), or by idea (Threads).
 */
export default function Journal({ books, dueCount, onReflect, onSelect, onUpdateBook, onAdd, onAsk }) {
  const [tab, setTab] = useState('diary');
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState('');
  const [shown, setShown] = useState(SOME);
  const [aboutId, setAboutId] = useState(null);
  const toast = useToast();
  const remove = useShelfUndo(books, onUpdateBook);

  const entries = useMemo(() => diaryEntries(books), [books]);
  const collection = useMemo(() => quoteCollection(books), [books]);
  const tags = useMemo(() => allTags(books), [books]);
  const about = books.find((b) => b._id === aboutId) || bookInHand(books);

  if (!books.length) {
    return (
      <div className="animate-in fade-in duration-500 mb-10">
        <PageHeader title="Your journal" />
        <p className="text-stone-600 max-w-prose">Thoughts and favorite lines are kept here, next to the books they came from. Add a book and you can start writing.</p>
        <Button size="lg" className="mt-5" onClick={onAdd}>Add a book</Button>
      </div>
    );
  }

  // What an entry needs to change itself; see Entries.jsx.
  const actions = (book) => ({
    onUpdate: (updates) => onUpdateBook(book._id, updates),
    remove: (...args) => remove(book._id, ...args),
  });
  const findTag = (t) => { setTag(t); setQuery(''); setTab('quotes'); };

  const found = entries.filter((e) => matches(e, query));
  const groups = collection
    .map((g) => ({ ...g, quotes: g.quotes.filter((e) => matches(e, query) && (!tag || (e.item.tags || []).includes(tag))) }))
    .filter((g) => g.quotes.length);
  const nothingFound = <p className="py-10 text-stone-600">Nothing in your {tab === 'diary' ? 'diary' : 'quotes'} matches “{query}”{tag && tab === 'quotes' ? ` with #${tag}` : ''}.</p>;

  return (
    <div className="animate-in fade-in duration-500 mb-10">
      <PageHeader
        title="Your journal"
        action={(entries.length > 0 || collection.length > 0) && (
          <MoreMenu label="Journal options" className="-mr-2.5" items={[{ label: 'Save a copy to this device', icon: Download, onClick: () => downloadMarkdown(journalToMarkdown(books), 'booknook-journal.md') }]} />
        )}
      />

      <div className="grid grid-cols-1 gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 lg:order-2">
          <div className="lg:sticky lg:top-24">
            <WritePage book={about} short onUpdate={(u) => onUpdateBook(about._id, u)} onSaved={() => { setQuery(''); setTab('diary'); toast.success('Saved in your journal.'); }}>
              <label className="flex items-center gap-2 mb-3 text-stone-600">
                <span className="shrink-0">about</span>
                <select value={about._id} onChange={(e) => setAboutId(e.target.value)} className="min-w-0 max-w-full truncate bg-surface border border-stone-300 rounded-full pl-3.5 pr-2 py-2 text-sm font-semibold text-ink">
                  {STATUS_OPTIONS.map(({ value, label }) => {
                    const list = books.filter((b) => b.status === value).sort((a, b) => a.title.localeCompare(b.title));
                    return list.length > 0 && <optgroup key={value} label={label}>{list.map((b) => <option key={b._id} value={b._id}>{b.title}</option>)}</optgroup>;
                  })}
                </select>
              </label>
            </WritePage>
            {dueCount > 0 && (
              <div className="mt-5 lg:mt-8 flex items-center justify-between gap-4">
                <p className="text-ink">{dueCount === 1 ? 'A question is' : `${dueCount} questions are`} waiting about your books.</p>
                <Button variant="soft" className="py-2.5 shrink-0" onClick={onReflect}>Look back</Button>
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <Tabs label="Your journal" tabs={TABS} value={tab} onChange={setTab} />
          {tab !== 'threads' && (tab === 'diary' ? entries : collection).length > 0 && (
            <div className="relative mt-5">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-500" />
              <input
                type="search"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setShown(SOME); }}
                aria-label={tab === 'diary' ? 'Search your diary' : 'Search your quotes'}
                placeholder="A word, a book, an author"
                className="w-full bg-surface border border-stone-300 rounded-full pl-11 pr-4 py-2.5 text-base text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400 [&::-webkit-search-cancel-button]:grayscale"
              />
            </div>
          )}

          <div role="tabpanel" aria-label="Diary" hidden={tab !== 'diary'} className="mt-8">
            {entries.length === 0 ? (
              <p className="text-stone-600 max-w-prose">Nothing here yet. Write about {about.title}, even one line, and it becomes your first entry.</p>
            ) : found.length === 0 ? nothingFound : (
              <>
                <Diary entries={found.slice(0, shown)} actions={actions} onSelect={onSelect} onTag={findTag} />
                {found.length > shown && <Button variant="soft" className="mt-8 py-2.5" onClick={() => setShown(shown + SOME)}>Show older</Button>}
              </>
            )}
          </div>

          <div role="tabpanel" aria-label="Quotes" hidden={tab !== 'quotes'} className="mt-6">
            {collection.length === 0 ? (
              <p className="text-stone-600 max-w-prose">Choose “A quote” and copy out a line worth keeping. They’ll collect here, book by book.</p>
            ) : (
              <>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-8" role="group" aria-label="Show one tag">
                    {tags.map((t) => <Chip key={t} active={tag === t} aria-pressed={tag === t} onClick={() => setTag(tag === t ? '' : t)} className="min-h-10">#{t}</Chip>)}
                  </div>
                )}
                {groups.length === 0 ? nothingFound : (
                  <div className="space-y-12">
                    {groups.map(({ book, quotes }) => (
                      <section key={book._id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] sm:grid-cols-[6rem_minmax(0,1fr)] gap-x-5 sm:gap-x-7">
                        <BookButton book={book} onOpen={onSelect} className="w-full aspect-[2/3] self-start" titleClass="text-[10px]" />
                        <div className="min-w-0">
                          <h2 className="font-display font-semibold text-xl leading-tight text-ink">{book.title}</h2>
                          <p className="text-stone-600">{book.author}</p>
                          <div className="mt-4 space-y-6">
                            {quotes.map((e) => <QuoteLine key={entryKey(e)} {...e} {...actions(book)} onTag={findTag} />)}
                          </div>
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div role="tabpanel" aria-label="Threads" hidden={tab !== 'threads'} className="mt-8">
            <Threads books={books} onSelect={onSelect} onAsk={onAsk} />
          </div>
        </div>
      </div>
    </div>
  );
}

const VIEWS = { thought: Thought, quote: QuoteLine, reflection: Reflection };

/** Entries down a notebook page, with the day written in the margin. */
function Diary({ entries, actions, onSelect, onTag }) {
  return (
    <div className="space-y-12">
      {byDay(entries).map((month) => (
        <section key={month.key}>
          <h2 className="font-display font-semibold text-2xl text-ink mb-5">{month.label}</h2>
          <div className="bn-margin space-y-8">
            {month.days.map((day) => (
              <div key={day.key} className="bn-margin-row">
                <p className="text-center leading-none pt-1">
                  <span className="block font-display font-semibold text-2xl text-ink tabular-nums">{day.day}</span>
                  <span className="block mt-1 text-xs text-stone-600">{day.weekday}</span>
                </p>
                <div className="min-w-0 space-y-7">
                  {day.entries.map((e) => {
                    const View = VIEWS[e.kind];
                    return <View key={entryKey(e)} {...e} {...actions(e.book)} onTag={onTag} source={<Source book={e.book} onOpen={onSelect} />} />;
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
