import { useEffect, useState } from 'react';
import Sheet from '../ui/Sheet';
import PictureMaker from '../ui/PictureMaker';
import { loadCover, loadImage } from '../../lib/coverImage';
import { loadFonts, pictureName, questionForCard } from '../../lib/shareCard';
import logoUrl from '../../assets/logo.svg';

const HEADINGS = { book: 'Share this book', quote: 'Share this quote', reflection: 'Share this thought' };

/** Makes a picture of a finished book, a quote, or an answer, to send or save. */
export default function ShareCard({ kind = 'book', book, quote, answer, onClose }) {
  const [card, setCard] = useState(null);

  // Drawn as it was when the window opened.
  const [start] = useState(() => ({
    kind,
    book,
    text: kind === 'quote' ? `“${quote.text}”` : answer?.text || '',
    question: kind === 'reflection' ? questionForCard(answer.prompt) : '',
    color: kind === 'quote' ? quote.color || 'amber' : '',
    page: quote?.page,
  }));
  useEffect(() => {
    let alive = true;
    Promise.all([loadCover(start.book, { large: true }), loadImage(logoUrl), loadFonts(`${start.book.title}${start.book.author}${start.text}${start.question}`)])
      .then(([cover, logo]) => alive && setCard({ ...start, cover, logo }));
    return () => { alive = false; };
  }, [start]);

  return (
    <Sheet label={HEADINGS[kind]} onClose={onClose} className="sm:max-w-3xl">
      <h2 className="font-display font-semibold text-2xl sm:text-3xl leading-tight pr-12 mb-5">{HEADINGS[kind]}</h2>
      <PictureMaker
        card={card}
        name={pictureName(book, kind)}
        label={kind === 'book' ? `A picture of ${book.title} standing on a shelf` : `A picture of these words on a page: ${start.text}`}
      />
    </Sheet>
  );
}
