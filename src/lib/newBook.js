/** Turning what the reader fills in while adding a book into a saved book. */
import { isDateKey } from './readingDates';

/** Used when the reader doesn't know the page count; the form says so. */
export const GUESSED_PAGES = 300;

const whole = (v) => parseInt(v, 10) || 0;
const hasPage = (status) => status === 'reading' || status === 'dnf';

/** The form as a book. Fields that don't belong to the chosen shelf are left out. */
export function newBook(form) {
  const { status } = form;
  const totalPages = whole(form.pages) || GUESSED_PAGES;
  return {
    title: form.title.trim(),
    author: form.author.trim(),
    genre: form.genre || 'Fiction',
    totalPages,
    coverUrl: form.coverUrl || '',
    coverColor: form.coverColor,
    status,
    currentPage: status === 'read' ? totalPages : hasPage(status) ? whole(form.page) : 0,
    startedAt: (status === 'reading' && form.startedAt) || null,
    finishedAt: (status === 'read' && form.finishedAt) || null,
    rating: ((status === 'read' || status === 'dnf') && form.rating) || null,
  };
}

/** What still needs fixing before the book can be saved, or ''. */
export function placeProblem(form, today) {
  if (!form.title.trim()) return 'Add the book’s title first.';
  if (!form.author.trim()) return 'Add the author’s name. “Unknown” is fine.';
  if (form.pages !== '' && !(whole(form.pages) > 0)) return 'The page count should be a number above zero.';
  if (hasPage(form.status) && whole(form.page) > (whole(form.pages) || GUESSED_PAGES)) {
    return whole(form.pages) ? `That page is past the end. This book has ${whole(form.pages)} pages.` : 'How many pages does the book have? That page is past our guess.';
  }
  const date = form.status === 'reading' ? form.startedAt : form.status === 'read' ? form.finishedAt : '';
  if (date && !isDateKey(date)) return 'Enter a full date, or leave it empty.';
  if (date > today) return 'That date is in the future.';
  return '';
}
