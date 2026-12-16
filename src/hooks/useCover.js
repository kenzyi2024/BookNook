import { useEffect, useState } from 'react';
import { resolveCover, needsPersist, markPersisted } from '../lib/covers';

/** A book's cover URL: the saved one, or one looked up now and saved once. */
export function useCover(book, onPersist) {
  const [found, setFound] = useState('');
  useEffect(() => {
    if (book.coverUrl) return undefined;
    let alive = true;
    resolveCover(book.title, book.author, '').then((r) => {
      if (!alive || !r.coverUrl) return;
      setFound(r.coverUrl);
      if (onPersist && needsPersist(book._id)) {
        markPersisted(book._id);
        onPersist(book._id, { coverUrl: r.coverUrl });
      }
    });
    return () => { alive = false; };
  }, [book._id, book.title, book.author, book.coverUrl, onPersist]);
  return book.coverUrl || found;
}
