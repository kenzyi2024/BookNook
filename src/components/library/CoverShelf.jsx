import BookButton from '../ui/BookButton';
import { useShelfFit } from '../../hooks/useShelfFit';
import Decoration, { decorName } from './Decoration';
import { placeOf } from '../../lib/decor';

/**
 * Books standing face-out on wooden shelves, so every cover is visible without
 * hovering. Decorations sit among them; tapping one opens it for moving.
 */
export default function CoverShelf({ books, decor = [], onDecor, onSelect, onPersistCover }) {
  const [ref, perRow] = useShelfFit();

  const items = [];
  for (let i = 0; i <= books.length; i++) {
    decor.forEach((g, n) => {
      if (placeOf(g, books.length) === i) items.push({ key: `g${g._id || n}`, gadget: g });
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
              ) : (
                <button key={key} type="button" onClick={() => onDecor(gadget)} aria-label={`${decorName(gadget)}, a decoration. Move it or put it away`} className="min-w-0 flex items-end justify-center">
                  <Decoration item={gadget} />
                </button>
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
