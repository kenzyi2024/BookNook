import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '../components/ui/ToastProvider';

export const insertAt = (list = [], i, item) => [...list.slice(0, i), item, ...list.slice(i)];

/**
 * Remove something from a book and offer to put it back. `undo` receives the
 * book as it is when Undo is pressed, so changes made in between are kept.
 * The offer goes away with the page, since the book can change elsewhere.
 */
export function useUndo(book, onUpdate) {
  const toast = useToast();
  const latest = useRef({ book, onUpdate });
  const offers = useRef([]);
  useEffect(() => { latest.current = { book, onUpdate }; }, [book, onUpdate]);
  useEffect(() => {
    const open = offers.current;
    return () => open.forEach(toast.dismiss);
  }, [toast]);

  return useCallback(async (message, updates, undo) => {
    if ((await latest.current.onUpdate(updates)) === false) return;
    const id = toast.success(message, 8000, {
      label: 'Undo',
      onClick: () => latest.current.onUpdate(undo(latest.current.book)),
    });
    offers.current.push(id);
  }, [toast]);
}
