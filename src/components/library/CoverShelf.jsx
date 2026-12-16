import { useEffect, useRef, useState } from 'react';
import BookButton from '../ui/BookButton';
import { GadgetArt } from '../../lib/gadgetArt';
import { frameClass } from '../../lib/gadgets';

/**
 * Books standing face-out on wooden shelves, so every cover is visible without
 * hovering. Decorations sit among them where the reader placed them (they're
 * moved in the spines view).
 */
export default function CoverShelf({ books, decor = [], onSelect, onPersistCover }) {
  const ref = useRef(null);
  const [perRow, setPerRow] = useState(3);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => setPerRow(Math.max(3, Math.floor(el.clientWidth / (el.clientWidth < 560 ? 108 : 132))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const items = [];
  for (let i = 0; i <= books.length; i++) {
    decor.forEach((g, n) => {
      if (Math.min(books.length, Math.max(0, g.position ?? books.length)) === i) items.push({ key: `g${g._id || n}`, gadget: g });
    });
    if (i < books.length) items.push({ key: books[i]._id, book: books[i] });
  }
  const rows = [];
  for (let i = 0; i < items.length; i += perRow) rows.push(items.slice(i, i + perRow));

  return (
    <div ref={ref} className="space-y-7">
      {rows.map((row, r) => (
        <div key={row[0].key}>
          <div className="grid items-end gap-x-4 sm:gap-x-6 px-3 sm:px-5" style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}>
            {row.map(({ key, book, gadget }) =>
              book ? (
                <BookButton
                  key={key}
                  book={book}
                  onOpen={onSelect}
                  onPersistCover={onPersistCover}
                  className="w-full aspect-[2/3]"
                  titleClass="text-xs sm:text-sm"
                  priority={r < 2 ? 'high' : 'auto'}
                >
                  {book.status === 'reading' && <Progress book={book} />}
                </BookButton>
              ) : gadget.type === 'photo' ? (
                <div key={key} className={`${frameClass(gadget.frame)} mx-auto max-w-full`}>
                  <img src={gadget.image} alt={gadget.caption || 'Photo'} className="w-20 h-24 object-cover" />
                </div>
              ) : (
                <div key={key} className="h-24 flex items-end justify-center" aria-hidden="true">
                  <GadgetArt variant={gadget.variant} className="w-20 h-full" />
                </div>
              )
            )}
          </div>
          <div className="bn-ledge" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

/** A ribbon bookmark hanging from the book being read, with how far along it is. */
function Progress({ book }) {
  const pct = Math.min(100, Math.round(((book.currentPage || 0) / (book.totalPages || 1)) * 100));
  return (
    <span className="absolute -top-1 right-2 bg-brand-600 text-white text-xs font-semibold tabular-nums px-1.5 pt-2 pb-3 [clip-path:polygon(0_0,100%_0,100%_100%,50%_78%,0_100%)]">
      {pct}%
    </span>
  );
}
