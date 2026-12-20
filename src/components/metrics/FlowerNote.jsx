import { flowerFor } from '../../lib/flowers';
import { formatReadingDate } from '../../lib/readingDates';

/** The label under the flowers: which book the picked one is, or a hint. */
export default function FlowerNote({ book, onOpen, children }) {
  const details = book && [
    flowerFor(book).name,
    book.rating > 0 && `${book.rating} star${book.rating === 1 ? '' : 's'}`,
    book.finishedAt && `finished ${formatReadingDate(book.finishedAt)}`,
  ].filter(Boolean).join(', ');
  return (
    <div className="min-h-24 grid place-items-center text-center" aria-live="polite">
      {book ? (
        <p className="leading-snug">
          <button onClick={() => onOpen(book)} className="min-h-11 text-xl underline underline-offset-4 decoration-1">{book.title}</button><br />
          {book.author}<br />
          <em>{details}</em>
        </p>
      ) : <p className="leading-snug">{children}</p>}
    </div>
  );
}
