import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '../components/ui/ToastProvider';

export const insertAt = (list = [], i, item) => [...list.slice(0, i), item, ...list.slice(i)];

/**
 * Remove something from one of `books` and offer to put it back. `undo` receives
 * that book as it is when Undo is pressed, so changes made in between are kept.
 * The offer goes away with the page, since the book can change elsewhere.
 */
export function useShelfUndo(books, onUpdateBook) {
  const toast = useToast();
  const latest = useRef({ books, onUpdateBook });
  const offers = useRef([]);
  useEffect(() => { latest.current = { books, onUpdateBook }; }, [books, onUpdateBook]);
  useEffect(() => {
    const open = offers.current;
    return () => open.forEach(toast.dismiss);
  }, [toast]);

  return useCallback(async (id, message, updates, undo) => {
    if ((await latest.current.onUpdateBook(id, updates)) === false) return;
    const offer = toast.success(message, 8000, {
      label: 'Undo',
      onClick: () => {
        const book = latest.current.books.find((b) => b._id === id);
        if (book) latest.current.onUpdateBook(id, undo(book));
      },
    });
    offers.current.push(offer);
  }, [toast]);
}

/** The same for a page about a single book. */
export function useUndo(book, onUpdate) {
  const remove = useShelfUndo([book], (_, updates) => onUpdate(updates));
  return useCallback((...args) => remove(book._id, ...args), [remove, book._id]);
}
