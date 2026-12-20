import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Sprout } from 'lucide-react';
import Flower from './Flower';
import Button from '../ui/Button';
import Sheet from '../ui/Sheet';
import { useToast } from '../ui/ToastProvider';
import { flowerFor, growingPlate } from '../../lib/flowers';
import { datesForStatus } from '../../lib/readingDates';
import { seedDrop } from '../../lib/smallSounds';

const PAPERS = [['#8a3b45', '#fff3df'], ['#d7c48c', '#33201c'], ['#8fa9a6', '#1f2b2a'], ['#efe3c6', '#33201c']];
const SOME = 4;
const an = (word) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);

/** Books to read, as packets of seeds. Planting one starts it. */
export default function Seeds({ books, onUpdateBook, onOpen, onAsk }) {
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState(null); // { book, paper }, kept while it's planted, after it has left the list
  if (!books.length && !picked) return <p className="text-stone-600">Every seed is planted. Add a book you want to read and a new packet appears here.</p>;
  return (
    <>
      <ul className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {books.slice(0, all ? undefined : SOME).map((b, i) => <li key={b._id} className="grid"><Packet book={b} paper={i} onClick={() => setPicked({ book: b, paper: i })} /></li>)}
      </ul>
      {books.length > SOME && <Button variant="ghost" className="mt-4 -ml-4" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${books.length}`}</Button>}
      {picked && <Plant {...picked} onUpdateBook={onUpdateBook} onOpen={onOpen} onAsk={onAsk} onClose={() => setPicked(null)} />}
    </>
  );
}

function Packet({ book, paper, small = false, ...props }) {
  const [color, ink] = PAPERS[paper % PAPERS.length];
  const As = props.onClick ? 'button' : 'div';
  return (
    <As className={`gd-packet ${small ? 'gd-small' : ''}`} style={{ '--c': color, color: ink }} {...props}>
      <span className="gd-window"><Flower plate={flowerFor(book).plate} /></span>
      <span className="block text-lg leading-tight text-balance line-clamp-4">{book.title}</span>
      {!small && <span className="block italic mt-1 leading-snug">{book.author}<br />{book.totalPages} pages</span>}
    </As>
  );
}

function Plant({ book, paper, onUpdateBook, onOpen, onAsk, onClose }) {
  const toast = useToast();
  const [planting, setPlanting] = useState(false);
  const timers = useRef([]);
  useEffect(() => { const t = timers.current; return () => t.forEach(clearTimeout); }, []);
  const { name } = flowerFor(book);

  const plant = async () => {
    const { updates } = datesForStatus(book, 'reading');
    if ((await onUpdateBook(book._id, { status: 'reading', ...updates })) === false) return;
    setPlanting(true);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm) for (let i = 0; i < 9; i++) timers.current.push(setTimeout(seedDrop, 1500 + i * 85));
    timers.current.push(setTimeout(() => { toast.success(`Planted. “${book.title}” is on your armrest now.`); onClose(); }, calm ? 900 : 3900));
  };

  return (
    <Sheet label={book.title} onClose={onClose} className="sm:max-w-lg">
      {planting ? (
        <>
          <h2 className="text-2xl text-center px-10">{book.title}</h2>
          <div className="gd-bed">
            <Packet book={book} paper={paper} small />
            {Array.from({ length: 9 }, (_, i) => <u key={i} style={{ '--wait': `${0.8 + i * 0.085}s`, '--x': `${((i * 29) % 90) - 45}px` }} />)}
            <Flower plate={growingPlate(book)} className="gd-sprout" />
            <div className="gd-soil" />
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-5 pr-8">
            <Packet book={book} paper={paper} small />
            <div>
              <h2 className="text-2xl leading-tight">{book.title}</h2>
              <p className="mt-1">{book.author}, {book.totalPages} pages</p>
              <p className="mt-3">Finish it and it blooms as {an(name)}.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 mt-6">
            <Button size="lg" onClick={plant}><Sprout size={19} /> Plant it and start reading</Button>
            <Button size="lg" variant="soft" onClick={() => onAsk(book)}><MessageCircle size={18} /> Talk about it</Button>
            <Button size="lg" variant="ghost" onClick={() => onOpen(book)}>Open its page</Button>
          </div>
        </>
      )}
    </Sheet>
  );
}
