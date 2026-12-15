import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';

import Navbar from './components/layout/Navbar';
import Welcome from './components/account/Welcome';
import LibraryView from './components/library/LibraryView';
import AmbientPlayer from './components/ambient/AmbientPlayer';
import DustMotes from './components/ambient/DustMotes';
import BookLoader from './components/ui/BookLoader';
import AiPermission from './components/ui/AiPermission';
import BackupReminder from './components/ui/BackupReminder';
import { dueReflections, currentPrompt } from './lib/reflections';
import { Feather, X } from 'lucide-react';

// Split the secondary tabs, book detail, and modals out of the initial bundle —
// the Library view is the default landing tab, so the rest load on first use.
const MetricsView = lazy(() => import('./components/metrics/MetricsView'));
const DiscoverView = lazy(() => import('./components/discover/DiscoverView'));
const CommonplaceBook = lazy(() => import('./components/quotes/CommonplaceBook'));
const ReflectionsPanel = lazy(() => import('./components/reflections/ReflectionsPanel'));
const BookDetailView = lazy(() => import('./components/book/BookDetailView'));
const AddBookModal = lazy(() => import('./components/book/AddBookModal'));
import { useApi } from './hooks/useApi';
import { useProfile } from './context/ProfileContext';
import { useTheme } from './context/ThemeContext';
import { useToast } from './components/ui/ToastProvider';
import { buildMockBooks, buildMockGadgets, DEMO_TAG, isDemoBook } from './lib/mockLibrary';
import { setGadgetPos } from './lib/gadgetPos';
import { library, onOtherTabChange } from './lib/library';
import { parseLibrary } from './lib/libraryFile';

export default function App() {
  const { profile: user, status, updateProfile, reload: reloadProfile } = useProfile();
  const { setTheme, hideReflections, setHideReflections } = useTheme();
  const api = useApi();
  const toast = useToast();

  // Apply the reader's saved theme.
  useEffect(() => {
    if (user?.theme) setTheme(user.theme);
  }, [user?.theme, setTheme]);

  const [books, setBooks] = useState([]);
  const [booksLoaded, setBooksLoaded] = useState(false);
  const [showAccount, setShowAccount] = useState(false);
  const [activeTab, setActiveTab] = useState('library');
  // The open book is looked up from `books` by id, so it always reflects the
  // latest saved/optimistic state (and closes itself if the book disappears).
  const [selectedId, setSelectedId] = useState(null);
  const selectedBook = useMemo(() => books.find((b) => b._id === selectedId) || null, [books, selectedId]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);
  const sampleLoaded = books.some(isDemoBook);

  // Reflections that are due to resurface (spaced retrieval on the reader's notes).
  const dueList = useMemo(() => dueReflections(books), [books]);
  const [reflectItems, setReflectItems] = useState(null); // snapshot while the panel is open
  const openReflect = () => { setReflectItems(dueList); };
  const openReflectForBook = (book) => {
    const prompt = currentPrompt(book);
    if (prompt) setReflectItems([{ book, prompt }]);
  };

  const reloadBooks = useCallback(async () => {
    try {
      setBooks(await api.getBooks());
      setBooksLoaded(true);
    } catch (err) {
      console.error('Error loading library:', err);
      toast.error('Your library couldn’t be opened. Try reloading BookNook.', 10000);
    }
  }, [api, toast]);

  useEffect(() => {
    if (status !== 'ready') return undefined;
    reloadBooks(); // eslint-disable-line react-hooks/set-state-in-effect -- state is set after the read
    return onOtherTabChange(() => { reloadBooks(); reloadProfile(); });
  }, [status, reloadBooks, reloadProfile]);

  // Tabs and open books are browser history entries, so the phone's back
  // button or swipe returns to the previous screen instead of leaving the app.
  useEffect(() => {
    window.history.replaceState({ tab: 'library', book: null }, '');
    const onPop = (e) => {
      setActiveTab(e.state?.tab || 'library');
      setSelectedId(e.state?.book || null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const show = useCallback((tab, book) => {
    window.history.pushState({ tab, book }, '');
    setActiveTab(tab);
    setSelectedId(book);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  const goTo = useCallback((tab) => show(tab, null), [show]);
  const openBook = useCallback((book) => book && show(activeTab, book._id), [show, activeTab]);
  const closeBook = () => window.history.back();

  const handleAddBook = async (newBook) => {
    try {
      const saved = await api.createBook(newBook);
      setBooks((prev) => [saved, ...prev]);
      toast.success(`"${saved.title}" was added to your library!`);
      return true;
    } catch (err) {
      toast.error(err.message || 'Failed to add book.');
      return false;
    }
  };

  const handleUpdateBook = async (id, updates) => {
    // Optimistic update. On failure, roll back only the fields this update
    // touched — and only where they still hold our value — so a failed save
    // never undoes a different change that succeeded in the meantime.
    let prior = null;
    setBooks((prev) => prev.map((b) => {
      if (b._id === id) { prior = b; return { ...b, ...updates }; }
      return b;
    }));
    try {
      await api.updateBook(id, updates);
      return true;
    } catch (err) {
      if (prior) {
        setBooks((prev) => prev.map((b) => {
          if (b._id !== id) return b;
          const restored = { ...b };
          for (const key of Object.keys(updates)) {
            if (b[key] === updates[key]) restored[key] = prior[key];
          }
          return restored;
        }));
      }
      toast.error(err.message || 'Failed to save changes. Your change was reverted.');
      return false;
    }
  };

  const handleDeleteBook = async (id) => {
    try {
      await api.deleteBook(id);
      setBooks((prev) => prev.filter((b) => b._id !== id));
      closeBook();
      toast.success('Book deleted.');
    } catch (err) {
      toast.error(err.message || 'Failed to delete the book.');
    }
  };

  const handleImport = async (text) => {
    const { books: incoming, profile } = parseLibrary(text);
    const result = await library.importBooks(incoming);
    if (!user.started) await updateProfile({ ...profile, started: true });
    await reloadBooks();
    return result;
  };
  const undoImport = async () => {
    await library.undoImport();
    await reloadBooks();
  };
  const eraseAll = async () => {
    try {
      await library.eraseAll();
      window.location.replace('/');
    } catch (err) {
      toast.error(err.message || 'Could not erase the library.');
    }
  };

  const loadSample = async () => {
    setSampleBusy(true);
    try {
      const before = books.length;
      let added = 0;
      let skipped = 0;
      // Add each book independently so a duplicate title (409) just gets skipped.
      for (const b of buildMockBooks()) {
        try {
          const saved = await api.createBook(b);
          if (saved?._id) added += 1;
        } catch {
          skipped += 1;
        }
      }
      // Scatter demo gadgets across the shelves.
      try {
        const gadgets = buildMockGadgets(before + added);
        const updated = await updateProfile({ shelfDecor: [...(user?.shelfDecor || []), ...gadgets] });
        const decor = updated?.shelfDecor;
        if (decor) {
          decor
            .filter((g) => g.caption === DEMO_TAG)
            .slice(-gadgets.length)
            .forEach((g, idx) => {
              if (g._id) setGadgetPos(g._id, gadgets[idx].position);
            });
        }
      } catch {
        /* ignore */
      }
      await reloadBooks();
      if (added) toast.success(`Sample library loaded${skipped ? ` (${skipped} you already had were skipped)` : ''}.`);
      else toast.error('Those sample books are already in your library.');
    } finally {
      setSampleBusy(false);
    }
  };

  const removeSample = async () => {
    setSampleBusy(true);
    try {
      for (const b of books.filter(isDemoBook)) {
        try {
          await api.deleteBook(b._id);
        } catch {
          /* already gone */
        }
      }
      try {
        const current = user?.shelfDecor || [];
        const kept = current.filter((g) => g.caption !== DEMO_TAG);
        if (kept.length !== current.length) await updateProfile({ shelfDecor: kept });
      } catch {
        /* ignore */
      }
      await reloadBooks();
      toast.success('Sample data removed.');
    } finally {
      setSampleBusy(false);
    }
  };

  const toggleSample = () => (sampleLoaded ? removeSample() : loadSample());

  if (status === 'blocked') {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-6">
        <div role="alert" className="max-w-md text-center">
          <h1 className="font-display font-bold text-2xl text-ink mb-2">BookNook can’t save on this device</h1>
          <p className="text-stone-600">
            Your browser is blocking storage, which often happens in a private window. Open BookNook in a normal window to see your library.
          </p>
        </div>
      </div>
    );
  }
  if (status === 'ready' && !user.started) return <Welcome onImport={handleImport} />;
  if (status === 'loading' || !booksLoaded) {
    return <div className="min-h-screen bg-paper flex items-center justify-center"><BookLoader /></div>;
  }

  return (
    <div className="min-h-screen bg-paper text-ink font-sans selection:bg-brand-200">
      <DustMotes />
      <AmbientPlayer />
      <Navbar
        activeTab={activeTab}
        onTab={goTo}
        onAdd={() => setShowAddModal(true)}
        user={user}
        showAccount={showAccount}
        onShowAccount={setShowAccount}
        onUndoImport={undoImport}
        onErase={eraseAll}
        books={books}
        onImport={handleImport}
        onToggleSample={toggleSample}
        sampleLoaded={sampleLoaded}
        sampleBusy={sampleBusy}
      />

      <main className="max-w-6xl mx-auto p-4 sm:p-6 pb-32 sm:pb-24">
        {!selectedBook && activeTab === 'library' && <BackupReminder books={books} onOpen={() => setShowAccount(true)} />}
        {!selectedBook && !hideReflections && dueList.length > 0 && (
          <div className="w-full mb-6 flex items-center gap-4 rounded-3xl border border-brand-100 bg-gradient-to-r from-brand-50 to-surface p-4 sm:p-5 shadow-sm">
            <button onClick={openReflect} className="flex items-center gap-4 text-left flex-1 min-w-0">
              <span className="w-12 h-12 rounded-full bg-brand-500 text-white flex items-center justify-center shadow-sm shrink-0">
                <Feather size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display font-semibold text-ink text-lg">A moment to reflect</span>
                <span className="block text-sm text-stone-500">
                  {dueList.length} book{dueList.length === 1 ? '' : 's'} to revisit — recall a little, and it sticks.
                </span>
              </span>
              <span className="hidden sm:inline text-sm font-semibold text-brand-700 shrink-0">Reflect now →</span>
            </button>
            <button
              onClick={() => { setHideReflections(true); toast.success('Reflection reminders hidden. Turn them back on in Account & appearance, or open any book’s Reflections tab.'); }}
              aria-label="Hide reflection reminders from home"
              title="Hide from home"
              className="shrink-0 p-2 rounded-full text-stone-400 hover:text-ink hover:bg-stone-100 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <Suspense fallback={<div className="py-20 flex justify-center"><BookLoader /></div>}>
          {selectedBook ? (
            <BookDetailView
              key={selectedBook._id}
              book={selectedBook}
              books={books}
              onUpdate={(updates) => handleUpdateBook(selectedBook._id, updates)}
              onBack={closeBook}
              onDelete={handleDeleteBook}
              onReflect={() => openReflectForBook(selectedBook)}
              onOpenBook={openBook}
            />
          ) : activeTab === 'library' ? (
            <LibraryView
              books={books}
              onSelect={openBook}
              onAddBook={handleAddBook}
              onToggleSample={toggleSample}
              sampleLoaded={sampleLoaded}
              onUpdateBook={handleUpdateBook}
            />
          ) : activeTab === 'discover' ? (
            <DiscoverView books={books} onAdd={handleAddBook} />
          ) : activeTab === 'quotes' ? (
            <CommonplaceBook books={books} onSelect={openBook} onUpdateBook={handleUpdateBook} />
          ) : (
            <MetricsView books={books} />
          )}
        </Suspense>
      </main>

      <AiPermission />
      <Suspense fallback={null}>
        {showAddModal && <AddBookModal onClose={() => setShowAddModal(false)} onAdd={handleAddBook} />}

        {reflectItems && reflectItems.length > 0 && (
          <ReflectionsPanel
            items={reflectItems}
            onSave={(bookId, reflection) => handleUpdateBook(bookId, { reflection })}
            onClose={() => setReflectItems(null)}
          />
        )}
      </Suspense>
    </div>
  );
}
