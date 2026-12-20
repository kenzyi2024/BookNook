import { useToast } from '../components/ui/ToastProvider';
import { logPage } from '../lib/progress';
import { filledMessage } from '../lib/readingDates';

/** Saves a timed sitting with a book: (minutes, page or null) → false if it wasn't saved. */
export function useSitting(book, onUpdate) {
  const toast = useToast();
  return async (minutes, page) => {
    const { updates, filled } = logPage(book, page ?? book.currentPage ?? 0, { minutes });
    const ok = await onUpdate(updates);
    if (ok !== false) toast.success(filled.length ? filledMessage(filled) : `Saved ${minutes} minute${minutes === 1 ? '' : 's'} of reading.`);
    return ok;
  };
}
