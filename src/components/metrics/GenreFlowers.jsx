import { useState } from 'react';
import Flower from './Flower';
import { BookStrip } from './charts';
import { useInView } from '../../hooks/useInView';
import { flowerFor } from '../../lib/flowers';

const MOST = 12;

/** A bunch of flowers for each kind of book. Tap one to see the books. */
export default function GenreFlowers({ genres, onOpen }) {
  const [open, setOpen] = useState(null);
  return (
    <ul className="grid md:grid-cols-2 gap-x-14">
      {genres.map((g) => <Genre key={g.label} group={g} open={open === g.label} onToggle={() => setOpen(open === g.label ? null : g.label)} onOpen={onOpen} />)}
    </ul>
  );
}

function Genre({ group, open, onToggle, onOpen }) {
  const [ref, inView] = useInView();
  const { label, books } = group;
  const shown = books.slice(0, MOST);
  return (
    <li ref={ref} className={`min-w-0 border-b border-stone-300/70 last:border-b-0 ${inView ? 'gd-in' : ''}`}>
      <button onClick={onToggle} aria-expanded={open} aria-label={`${label}: ${books.length} book${books.length === 1 ? '' : 's'}`} className="w-full min-h-22 grid grid-cols-[minmax(0,1fr)_auto_auto] items-end gap-3 py-2 text-left">
        <span className="leading-tight self-center">
          <span className="text-lg">{label}</span>
          <span className="block text-sm italic text-stone-600">{[...new Set(books.map((b) => flowerFor(b).name))].slice(0, 3).join(', ')}</span>
        </span>
        <span className="gd-bunch">
          {shown.map((b, i) => {
            const f = flowerFor(b);
            return (
              <span key={b._id} style={{ rotate: `${(i - (shown.length - 1) / 2) * Math.min(7, 60 / shown.length)}deg`, '--wait': `${i * 0.07}s`, width: `${Math.min(1.25, 8 / shown.length)}rem` }}>
                <Flower plate={f.plate} style={{ bottom: `-${f.ground * 0.8}%`, clipPath: `inset(3% 4% ${f.ground}% 4%)` }} />
              </span>
            );
          })}
        </span>
        <span className="bn-typed text-2xl text-brand-700 self-center min-w-8 text-right">{books.length}</span>
      </button>
      {open && <div className="-mt-3 pb-2"><BookStrip title={label} list={books} onOpen={onOpen} /></div>}
    </li>
  );
}
