import { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';

import Navbar from './components/layout/Navbar';
import Welcome from './components/account/Welcome';
import HomeView from './components/home/HomeView';
import DustMotes from './components/ambient/DustMotes';
import BookLoader from './components/ui/BookLoader';
import AiPermission from './components/ui/AiPermission';
import BackupReminder from './components/ui/BackupReminder';
import { dueReflections, currentPrompt } from './lib/reflections';

// Split the secondary tabs, book detail, and modals out of the initial bundle —
// the nook is the default landing tab, so the rest load on first use.
const MetricsView = lazy(() => import('./components/metrics/MetricsView'));
const LibraryView = lazy(() => import('./components/library/LibraryView'));
const CompanionView = lazy(() => import('./components/companion/CompanionView'));
const Journal = lazy(() => import('./components/journal/Journal'));
const ReflectionsPanel = lazy(() => import('./components/reflections/ReflectionsPanel'));
const BookDetailView = lazy(() => import('./components/book/BookDetailView'));
const Settings = lazy(() => import('./components/account/Settings'));
const AddBook = lazy(() => import('./components/add/AddBook'));
import { useApi } from './hooks/useApi';
import { useProfile } from './context/ProfileContext';
import { useTheme } from './context/ThemeContext';
import { useToast } from './components/ui/ToastProvider';
import { buildMockBooks, buildMockGadgets, DEMO_TAG, isDemoBook } from './lib/mockLibrary';
import { library, onOtherTabChange } from './lib/library';
import { parseLibrary } from './lib/libraryFile';
import { warmCovers } from './lib/warmCovers';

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
  const [settings, setSettings] = useState(''); // '' | 'open' | 'library'
  const [activeTab, setActiveTab] = useState('home');
  const [opening, setOpening] = useState(null); // a chat another screen asked for
  const [visit, setVisit] = useState(0); // tapping a tab again starts it afresh
  // The open book is looked up from `books` by id, so it always reflects the
  // latest saved/optimistic state (and closes itself if the book disappears).
  const [selectedId, setSelectedId] = useState(null);
  const selectedBook = useMemo(() => books.find((b) => b._id === selectedId) || null, [books, selectedId]);
  const [adding, setAdding] = useState(false);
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

  // Every cover gets ready in the background, so it's there before it's needed.
  useEffect(() => {
    if (booksLoaded) warmCovers(books);
  }, [booksLoaded, books]);

  // Tabs, open books and the Add Book window are browser history entries, so the
  // phone's back button or swipe returns to the previous screen instead of
  // leaving the app.
  useEffect(() => {
    window.history.replaceState({ tab: 'home', book: null }, '');
    const onPop = (e) => {
      setActiveTab(e.state?.tab || 'home');
      setSelectedId(e.state?.book || null);
      setAdding(Boolean(e.state?.add));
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
  const goTo = useCallback((tab) => { setOpening(null); setVisit((n) => n + 1); show(tab, null); }, [show]);
  const openBook = useCallback((book) => book && show(activeTab, book._id), [show, activeTab]);
  const openAdd = () => {
    window.history.pushState({ ...window.history.state, add: 'find' }, '');
    setAdding(true);
  };
  // Going to a book from the Add Book window replaces the window in history.
  const openFromAdd = (book) => {
    window.history.replaceState({ tab: activeTab, book: book._id }, '');
    setAdding(false);
    setSelectedId(book._id);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  // Start a companion chat from elsewhere: about a book, with a question, or to find one.
  const ask = (book, mode = 'talk', question = '') => {
    setOpening((prev) => ({ book, mode, question, id: (prev?.id || 0) + 1 }));
    show('companion', null);
  };
  const persistCover = useCallback((id, patch) => {
    setBooks((prev) => prev.map((b) => (b._id === id ? { ...b, ...patch } : b)));
    api.updateBook(id, patch).catch(() => {});
  }, [api]);
  const closeBook = () => window.history.back();

  /** Returns the saved book, or false if it wasn't saved (the reader has been told why). */
  const handleAddBook = async (newBook, { quiet = false } = {}) => {
    try {
      const saved = await api.createBook(newBook);
      setBooks((prev) => [saved, ...prev]);
      if (!quiet) toast.success(`“${saved.title}” is on your shelf.`);
      return saved;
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
      // When it changed decides which book is in hand, so take that from the saved copy.
      const { updatedAt } = await api.updateBook(id, updates);
      setBooks((prev) => prev.map((b) => (b._id === id ? { ...b, updatedAt } : b)));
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
        await updateProfile({ shelfDecor: [...(user?.shelfDecor || []), ...gadgets] });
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
      <Navbar
        activeTab={activeTab}
        onTab={goTo}
        onAdd={openAdd}
        onSettings={() => setSettings('open')}
        user={user}
      />

      <main className="max-w-6xl mx-auto overflow-x-clip p-4 sm:p-6 pb-32 md:pb-20">
        {!selectedBook && activeTab === 'home' && <BackupReminder books={books} onOpen={() => setSettings('library')} />}
        <Suspense fallback={<div className="py-20 flex justify-center"><BookLoader /></div>}>
          {selectedBook ? (
            <BookDetailView
              key={selectedBook._id}
              book={selectedBook}
              books={books}
              onUpdate={(updates) => handleUpdateBook(selectedBook._id, updates)}
              onPersistCover={persistCover}
              onBack={closeBook}
              onDelete={handleDeleteBook}
              onReflect={() => openReflectForBook(selectedBook)}
              onOpenBook={openBook}
              onAsk={ask}
            />
          ) : activeTab === 'home' ? (
            <HomeView
              books={books}
              dueCount={hideReflections ? 0 : dueList.length}
              onReflect={openReflect}
              onHideReflect={() => { setHideReflections(true); toast.success('Reflection reminders hidden. Turn them back on in Settings.'); }}
              onOpen={openBook}
              onUpdateBook={handleUpdateBook}
              onPersistCover={persistCover}
              onAdd={openAdd}
              onLoadSample={toggleSample}
              onTab={goTo}
              onAsk={ask}
            />
          ) : activeTab === 'library' ? (
            <LibraryView
              books={books}
              onSelect={openBook}
              onAdd={openAdd}
              onFindNext={() => ask(null, 'find', 'What should I read next?')}
              onToggleSample={toggleSample}
              sampleLoaded={sampleLoaded}
              onUpdateBook={handleUpdateBook}
              onPersistCover={persistCover}
            />
          ) : activeTab === 'companion' ? (
            <CompanionView key={`${visit}-${opening?.id || 0}`} books={books} onAdd={handleAddBook} onOpenBook={openBook} opening={opening} />
          ) : activeTab === 'quotes' ? (
            <Journal
              books={books}
              dueCount={hideReflections ? 0 : dueList.length}
              onReflect={openReflect}
              onSelect={openBook}
              onUpdateBook={handleUpdateBook}
              onAdd={openAdd}
              onAsk={ask}
            />
          ) : (
            <MetricsView books={books} onOpen={openBook} onAsk={ask} onUpdateBook={handleUpdateBook} />
          )}
        </Suspense>
      </main>

      <AiPermission />
      <Suspense fallback={null}>
        {settings && (
          <Settings
            at={settings}
            books={books}
            onClose={() => setSettings('')}
            onToggleSample={toggleSample}
            sampleLoaded={sampleLoaded}
            sampleBusy={sampleBusy}
            onImport={handleImport}
            onUndoImport={undoImport}
            onErase={eraseAll}
          />
        )}
        {adding && <AddBook books={books} onAdd={handleAddBook} onOpenBook={openFromAdd} />}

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
