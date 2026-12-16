import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import FindBook from './FindBook';
import PlaceBook from './PlaceBook';
import { useDialog } from '../../hooks/useDialog';

/**
 * Adding books: find one, say where it goes, then straight on to the next, so a
 * whole shelf can be filled in one go.
 *
 * Opening this window and choosing a book are both browser history entries
 * (`add: 'find' | 'place'`), so the phone's back button moves through them.
 * Closing means going back; App takes the window away when it leaves history.
 */
export default function AddBook({ books, onAdd, onOpenBook }) {
  const picked = useRef(null);
  const [chosen, setChosen] = useState(null); // the book being placed
  const [added, setAdded] = useState([]); // put on the shelf since this window opened
  const close = () => window.history.go(chosen ? -2 : -1);
  const back = () => window.history.back();
  const dialogRef = useDialog(chosen ? back : close);

  useEffect(() => {
    const onPop = (e) => {
      const placing = e.state?.add === 'place';
      if (placing && !picked.current) window.history.back(); // "forward" to a book that's already been added
      setChosen(placing ? picked.current : null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const choose = (book) => {
    window.history.pushState({ ...window.history.state, add: 'place' }, '');
    picked.current = book;
    setChosen(book);
  };
  // The book's page takes this window's place in history, so leave the second step first.
  const openBook = (book) => {
    if (!chosen) { onOpenBook(book); return; }
    window.addEventListener('popstate', () => onOpenBook(book), { once: true });
    back();
  };
  const place = async (book) => {
    const saved = await onAdd(book, { quiet: true });
    if (!saved) return;
    picked.current = null;
    setAdded((list) => [saved, ...list]);
    back();
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center sm:p-6 bg-stone-900/50 sm:backdrop-blur-sm animate-in fade-in" onClick={close}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Add a book"
        onClick={(e) => e.stopPropagation()}
        className="relative bg-paper text-ink w-full h-dvh sm:h-[min(88dvh,50rem)] sm:max-w-3xl sm:rounded-3xl sm:shadow-2xl overflow-hidden outline-none pt-[env(safe-area-inset-top)]"
      >
        <button
          onClick={close}
          aria-label="Close"
          className="absolute right-3 sm:right-5 top-[calc(env(safe-area-inset-top)+0.75rem)] sm:top-5 z-10 w-11 h-11 rounded-full flex items-center justify-center bg-paper/85 text-stone-600 hover:text-ink hover:bg-stone-200"
        >
          <X size={22} />
        </button>
        {/* Finding stays as it was left, so going back returns to the same results. */}
        <div hidden={Boolean(chosen)} className="h-full">
          <FindBook key={added.length} active={!chosen} books={books} added={added} onChoose={choose} onOpenBook={openBook} onDone={close} />
        </div>
        {chosen && <PlaceBook start={chosen} books={books} onBack={back} onPlace={place} onOpenBook={openBook} />}
      </div>
    </div>
  );
}
