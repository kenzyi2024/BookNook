import BookCover from './BookCover';
import { useCover } from '../../hooks/useCover';

/** A book cover you can tap to open the book. Size it with `className`. */
export default function BookButton({ book, onOpen, onPersistCover, className = 'w-16 h-24', titleClass, priority, children }) {
  const coverUrl = useCover(book, onPersistCover);
  return (
    <button
      onClick={() => onOpen(book)}
      aria-label={`Open ${book.title}`}
      title={book.title}
      className={`bn-book relative shrink-0 block ${className}`}
    >
      <BookCover book={{ ...book, coverUrl }} rounded="rounded-[3px]" className="w-full h-full" titleClass={titleClass} priority={priority} />
      {children}
    </button>
  );
}
