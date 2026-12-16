import { useState } from 'react';
import { Library, Rows3, LayoutGrid, Sprout, ArrowUpDown, Search, ListOrdered } from 'lucide-react';
import ReadingPlan from './ReadingPlan';
import { SORT_OPTIONS, sortBooks } from '../../lib/sortBooks';
import { moveDecor } from '../../lib/decor';
import Bookcase from './Bookcase';
import CoverShelf from './CoverShelf';
import Decorate from './Decorate';
import { useProfile } from '../../context/ProfileContext';
import Button from '../ui/Button';
import MoreMenu from '../ui/MoreMenu';
import PageHeader from '../ui/PageHeader';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'reading', label: 'Reading' },
  { id: 'read', label: 'Finished' },
  { id: 'want_to_read', label: 'Want to Read' },
  { id: 'dnf', label: 'DNF' },
];

const VIEW_KEY = 'booknook_shelf_view';
const VIEWS = [
  { id: 'covers', label: 'Covers', icon: LayoutGrid },
  { id: 'spines', label: 'Spines', icon: Library },
  { id: 'status', label: 'By status', icon: Rows3 },
];

// Order + presentation for the separated view
const STATUS_SHELVES = [
  { id: 'reading', title: 'Reading now' },
  { id: 'want_to_read', title: 'Want to read' },
  { id: 'read', title: 'Finished' },
  { id: 'dnf', title: 'Set aside' },
];

export default function LibraryView({ books, onSelect, onAdd, onFindNext, onToggleSample, sampleLoaded, onUpdateBook, onPersistCover: persistCover }) {
  const { profile: user, updateProfile } = useProfile();
  const [filter, setFilter] = useState('all');
  const [view, setViewState] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) || 'covers';
    } catch {
      return 'covers';
    }
  });
  const setView = (v) => {
    setViewState(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* just for this visit */
    }
  };
  const [decorating, setDecorating] = useState(null); // { id? } while the window is open
  const [sort, setSort] = useState('added_desc');
  const [query, setQuery] = useState('');
  const [planning, setPlanning] = useState(false);

  const decor = user?.shelfDecor || [];
  const saveDecor = (shelfDecor) => updateProfile({ shelfDecor });
  const placeGadget = (idx, position) => saveDecor(moveDecor(decor, decor[idx]._id, position, books.length)).catch(() => {});

  const filtered = filter === 'all' ? books : books.filter((b) => b.status === filter);
  const sorted = sortBooks(filtered, sort);
  const q = query.trim().toLowerCase();
  const searched = q
    ? sorted.filter((b) => `${b.title} ${b.author} ${b.genre || ''} ${(b.moods || []).join(' ')}`.toLowerCase().includes(q))
    : sorted;

  const statusShelves = STATUS_SHELVES
    .map((sh) => ({ ...sh, list: books.filter((b) => b.status === sh.id) }))
    .filter((sh) => sh.list.length);

  return (
    <div className="mt-2 mb-20 animate-in fade-in duration-500">
      {/* Page title — kept at the very top so it aligns with the other tabs */}
      <div className="relative z-20">
        <PageHeader
          icon={Library}
          title="Your shelf"
          subtitle={books.length ? `${books.length} book${books.length === 1 ? '' : 's'} on your shelves` : ''}
          action={books.length > 0 && <Button variant="soft" className="py-2.5" onClick={onFindNext}>What’s next?</Button>}
        />
      </div>

      {/* Toolbar — one clean bar: filters + search + sort · view + more */}
      <div className={`relative z-40 mb-4 flex-wrap items-center gap-2 ${books.length ? 'flex' : 'hidden'}`}>
        {/* segmented status filters */}
        <div className={`max-w-full overflow-x-auto no-scrollbar bg-surface border border-stone-200 rounded-full p-1 ${view === 'status' ? 'hidden' : 'inline-flex'}`}>
          {FILTERS.map((f) => {
            const count = f.id === 'all' ? books.length : books.filter((b) => b.status === f.id).length;
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`px-3.5 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  active ? 'bg-brand-500 text-white' : 'text-stone-600 hover:text-brand-600'
                }`}
              >
                {f.label} <span className={active ? 'text-white/70' : 'text-stone-400'}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* search */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 pointer-events-none" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title or author"
            aria-label="Search your library"
            className="w-44 focus:w-56 transition-all bg-surface border border-stone-200 rounded-full pl-9 pr-3 py-2 text-sm text-ink placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
        </div>

        {/* sort */}
        <div className="relative">
          <ArrowUpDown size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 pointer-events-none" />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="appearance-none text-sm font-medium text-stone-600 bg-surface border border-stone-200 rounded-full pl-9 pr-4 py-2 hover:border-brand-300 transition-colors cursor-pointer"
            aria-label="Sort books"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
        </div>

        {/* right cluster: view mode + overflow */}
        <div className="ml-auto flex items-center gap-2">
          <div role="group" aria-label="Shelf view" className="inline-flex bg-surface border border-stone-200 rounded-full p-1">
            {VIEWS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setView(id)}
                title={label}
                aria-label={label}
                aria-pressed={view === id}
                className={`p-2 rounded-full transition-colors ${view === id ? 'bg-brand-500 text-white' : 'text-stone-600 hover:text-brand-600'}`}
              >
                <Icon size={16} />
              </button>
            ))}
          </div>

          <MoreMenu
            label="Shelf options"
            items={[
              { label: 'Plan what to read next', icon: ListOrdered, onClick: () => setPlanning(true) },
              { label: 'Decorate the shelf', icon: Sprout, onClick: () => setDecorating({}) },
            ]}
          />
        </div>
      </div>

      {books.length === 0 ? (
        <EmptyLibrary onAdd={onAdd} onFindNext={onFindNext} onLoadSample={!sampleLoaded ? onToggleSample : undefined} />
      ) : searched.length === 0 ? (
        <div className="text-stone-400 italic py-10">
          {query ? `No books match “${query}”.` : 'No books in this filter — try another tab.'}
        </div>
      ) : (
        view === 'status' && !q ? (
          <div className="space-y-12">
            {statusShelves.map((sh) => (
              <section key={sh.id} aria-label={sh.title}>
                <h2 className="font-display font-semibold text-2xl text-ink mb-4">
                  {sh.title} <span className="text-stone-500 font-normal text-lg tabular-nums">{sh.list.length}</span>
                </h2>
                <CoverShelf books={sortBooks(sh.list, sort)} onSelect={onSelect} onPersistCover={persistCover} />
              </section>
            ))}
          </div>
        ) : view !== 'spines' ? (
          <CoverShelf books={searched} decor={filter === 'all' && !q ? decor : []} onDecor={(g) => setDecorating({ id: g._id })} onSelect={onSelect} onPersistCover={persistCover} />
        ) : (
        <Bookcase
          books={searched}
          decor={filter === 'all' && !q ? decor : []}
          onDecor={(g) => setDecorating({ id: g._id })}
          onSelect={onSelect}
          onPersistCover={persistCover}
          onPlaceGadget={placeGadget}
        />
        )
      )}

      {decorating && (
        <Decorate decor={decor} books={sortBooks(books, sort)} pickedId={decorating.id} onChange={saveDecor} onClose={() => setDecorating(null)} />
      )}
      {planning && <ReadingPlan books={books} onUpdateBook={onUpdateBook} onOpen={onSelect} onClose={() => setPlanning(false)} />}
    </div>
  );
}

/** An empty ledge, and ways to put something on it. */
function EmptyLibrary({ onAdd, onFindNext, onLoadSample }) {
  return (
    <div className="pt-20">
      <div className="bn-ledge" aria-hidden="true" />
      <h2 className="mt-8 font-display font-semibold text-2xl text-ink">Nothing on the shelf yet</h2>
      <p className="mt-1 text-stone-600 max-w-prose">Start with the book on your nightstand, or let the Companion suggest one.</p>
      <div className="flex flex-wrap gap-2 mt-5">
        <Button size="lg" onClick={onAdd}>Add a book</Button>
        <Button size="lg" variant="soft" onClick={onFindNext}>Suggest one</Button>
        {onLoadSample && <Button size="lg" variant="ghost" onClick={onLoadSample}>Show me samples</Button>}
      </div>
    </div>
  );
}
