import { useEffect, useRef, useState } from 'react';
import BookSpine from './BookSpine';
import FairyLights from './FairyLights';
import { ShelfWave1, ShelfWave2 } from './ShelfWaves';
import Decoration, { decorName } from './Decoration';
import { placeOf } from '../../lib/decor';

// Approximate max slot width used to estimate how many items fit per shelf.
const SLOT = 82;

/** A decoration: drag it with a mouse, use the arrow keys, or tap it for more. */
function GadgetSlot({ gadget, dragging, onDragStart, onDragEnd, onOpen, onNudge }) {
  return (
    <button
      type="button"
      draggable
      aria-label={`${decorName(gadget)}, a decoration. Press the arrow keys to move it, or open it`}
      title={decorName(gadget)}
      onClick={onOpen}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', 'gadget');
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      onKeyDown={(e) => {
        const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
        if (step) { e.preventDefault(); onNudge(step); }
      }}
      className={`shrink-0 w-20 flex items-end justify-center self-end pb-1 cursor-grab active:cursor-grabbing ${dragging ? 'opacity-40' : ''}`}
    >
      <Decoration item={gadget} className="h-28" />
    </button>
  );
}

/**
 * A real multi-shelf bookcase: books (and decor gadgets) flow left-to-right and
 * wrap onto a new shelf below. Gadgets can be dragged and dropped between books;
 * their shelf position is stored as "how many books precede them".
 */
export default function Bookcase({ books, decor = [], onSelect, onPersistCover, onPlaceGadget, onDecor }) {
  const ref = useRef(null);
  const [perRow, setPerRow] = useState(8);
  const [dragIdx, setDragIdx] = useState(null);
  const [overPos, setOverPos] = useState(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      setPerRow(Math.max(3, Math.floor((el.clientWidth - 24) / SLOT)));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Interleave books + gadgets, tracking how many books precede each slot.
  const seq = [];
  const gAt = {};
  decor.forEach((g, i) => {
    const p = placeOf(g, books.length);
    (gAt[p] = gAt[p] || []).push({ g, i });
  });
  for (let bi = 0; bi <= books.length; bi++) {
    (gAt[bi] || []).forEach(({ g, i }) => seq.push({ kind: 'gadget', g, idx: i, booksBefore: bi }));
    if (bi < books.length) seq.push({ kind: 'book', book: books[bi], booksBefore: bi });
  }

  const rows = [];
  for (let i = 0; i < seq.length; i += perRow) rows.push(seq.slice(i, i + perRow));

  const onOver = (pos) => (e) => {
    if (dragIdx == null) return;
    e.preventDefault();
    setOverPos(pos);
  };
  const onDropAt = (pos) => (e) => {
    e.preventDefault();
    if (dragIdx != null) onPlaceGadget(dragIdx, pos);
    setDragIdx(null);
    setOverPos(null);
  };

  return (
    <div ref={ref}>
      {rows.map((row, ri) => (
        <div key={ri} className="relative mb-16 md:mb-24">
          <FairyLights />
          <div className="flex items-end gap-3 px-3 min-h-[248px]">
            {row.map((it) => {
              const key = it.kind === 'book' ? it.book._id : `g${it.idx}`;
              const marker = dragIdx != null && overPos === it.booksBefore;
              return (
                <div
                  key={key}
                  onDragOver={onOver(it.booksBefore)}
                  onDrop={onDropAt(it.booksBefore)}
                  className={`flex items-end shrink-0 ${marker ? 'border-l-2 border-brand-500 pl-1 -ml-1' : ''}`}
                >
                  {it.kind === 'book' ? (
                    <BookSpine book={it.book} index={it.booksBefore} onSelect={onSelect} onPersistCover={onPersistCover} />
                  ) : (
                    <GadgetSlot
                      gadget={it.g}
                      dragging={dragIdx === it.idx}
                      onDragStart={() => setDragIdx(it.idx)}
                      onDragEnd={() => { setDragIdx(null); setOverPos(null); }}
                      onOpen={() => onDecor(it.g)}
                      onNudge={(dir) => onPlaceGadget(it.idx, it.booksBefore + dir)}
                    />
                  )}
                </div>
              );
            })}
            {/* drop-at-the-very-end zone (last shelf only) */}
            {ri === rows.length - 1 && (
              <div
                onDragOver={onOver(books.length)}
                onDrop={onDropAt(books.length)}
                className={`self-stretch w-10 ${dragIdx != null && overPos === books.length ? 'border-l-2 border-brand-500' : ''}`}
              />
            )}
          </div>
          {ri % 2 === 0 ? <ShelfWave1 /> : <ShelfWave2 />}
        </div>
      ))}
    </div>
  );
}
