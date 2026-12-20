import { useEffect, useRef, useState } from 'react';
import Flower from './Flower';
import FlowerNote from './FlowerNote';
import { useInView } from '../../hooks/useInView';
import { flowerFor } from '../../lib/flowers';

/** A year as a meadow: each book grows in the month it was finished, longer ones taller. */
export default function Meadow({ timeline, onOpen }) {
  const [ref, inView] = useInView();
  const [pickedId, setPickedId] = useState(null);
  const scroller = useRef(null);
  const picked = timeline.flatMap((m) => m.books).find((b) => b._id === pickedId);
  const last = timeline.findLastIndex((m) => m.books.length > 0);

  // On a phone, start where the latest flowers are.
  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollLeft = (el.scrollWidth * (last + 1)) / timeline.length - el.clientWidth;
  }, [last, timeline.length]);

  return (
    <div>
      <div ref={scroller} className="-mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto no-scrollbar">
        <div className="w-[64rem] lg:w-full">
          <ol ref={ref} className={`gd-meadow ${inView ? 'gd-in' : ''}`}>
            {timeline.map((m, i) => (
              <li key={m.key} style={{ '--w': `${Math.min(58, 116 / Math.max(1, m.books.length))}%` }}>
                {m.books.map((b, j) => {
                  const f = flowerFor(b);
                  return (
                    <button
                      key={b._id}
                      type="button"
                      aria-label={`${b.title}, ${m.full}`}
                      aria-pressed={b._id === pickedId}
                      onClick={() => setPickedId(b._id === pickedId ? null : b._id)}
                      className="gd-grown"
                      style={{ height: `${Math.min(98, 42 + (b.totalPages || 300) / 8.5)}%`, '--wait': `${(i % 6) * 0.1 + j * 0.15}s` }}
                    >
                      <span><Flower plate={f.plate} style={{ bottom: `-${f.ground}%`, clipPath: `inset(3% 4% ${f.ground}% 4%)` }} /></span>
                    </button>
                  );
                })}
              </li>
            ))}
          </ol>
          <div className="grid grid-cols-12 text-center italic mt-1.5" aria-hidden="true">
            {timeline.map((m) => <span key={m.key}>{m.full.slice(0, 3)}</span>)}
          </div>
        </div>
      </div>
      <FlowerNote book={picked} onOpen={onOpen}>Tap a flower to see its book.</FlowerNote>
    </div>
  );
}
