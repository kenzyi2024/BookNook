import { useMemo, useState } from 'react';
import Flower from './Flower';
import FlowerNote from './FlowerNote';
import { useInView } from '../../hooks/useInView';
import { useWide } from '../../hooks/useWidth';
import { arrangeBouquet, BOUQUET_MAX, flowerAt } from '../../lib/flowers';

const TIE = 118; // height of the ribbon above the foot of the picture

/** One flower for each finished book. Tap one to see which book it is. */
export default function Bouquet({ books, onOpen }) {
  const [wrap, wide] = useWide(700);
  const [ref, inView] = useInView();
  const [pickedId, setPickedId] = useState(null);
  const flowers = useMemo(() => arrangeBouquet(books, wide ? 1.3 : 1), [books, wide]);
  const picked = flowers.find((f) => f.book._id === pickedId);

  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const found = flowerAt(flowers, e.clientX - box.left - box.width / 2, box.height - TIE - (e.clientY - box.top));
    setPickedId(found && found.book._id !== pickedId ? found.book._id : null);
  };
  // The flowers move aside a little as a mouse passes, the near ones most.
  const lean = (e) => {
    if (e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--lean', ((e.clientX - box.left) / box.width - 0.5).toFixed(3));
  };

  return (
    <div ref={wrap}>
      <div
        ref={ref}
        role="img"
        aria-label={`A bouquet of ${flowers.length} flower${flowers.length === 1 ? '' : 's'}, one for each book`}
        className={`gd-bouquet ${inView ? 'gd-in' : ''} ${picked ? 'gd-picking' : ''}`}
        onClick={pick}
        onPointerMove={lean}
      >
        {flowers.map((f) => (
          <div
            key={f.book._id}
            className={`gd-stem ${f === picked ? 'gd-picked' : ''}`}
            style={{ rotate: `${f.angle}deg`, height: f.height, zIndex: f === picked ? 29 : f.layer, '--depth': f.layer < 10 ? -12 : f.layer < 20 ? 4 : 14 }}
          >
            <span style={{ '--wait': `${f.delay}s` }}>
              <em style={{ animationDuration: `${f.sway}s` }}>
                <Flower plate={f.flower.plate} style={{ marginLeft: f.left, bottom: f.bottom, clipPath: `inset(3% 4% ${f === picked ? 10 : f.hide}% 4%)` }} />
              </em>
            </span>
          </div>
        ))}
        <svg className="gd-wrap" viewBox="0 0 250 230" aria-hidden="true">
          <g filter="url(#bn-print)">
            <path d="M28 34L104 118 78 222H172L146 118 222 34Q176 82 125 80T28 34Z" fill="var(--kraft)" />
            <path d="M28 34Q76 82 125 80L108 118 78 222H118L104 118Z" fill="#2b2620" opacity="0.1" />
            <path d="M96 108Q125 119 154 108L157 127Q125 138 93 127Z" fill="#8d3c4b" />
            <path d="M122 118C100 96 78 104 84 119S112 130 124 121ZM128 118C150 96 172 104 166 119S138 130 126 121Z" fill="#8d3c4b" />
            <path d="M118 122L100 168 109 163 114 171 127 124ZM132 122L152 164 142 162 138 170 124 124Z" fill="#6b2433" />
            <circle cx="125" cy="119" r="8" fill="#6b2433" />
          </g>
        </svg>
      </div>
      <FlowerNote book={picked?.book} onOpen={onOpen}>
        {books.length > BOUQUET_MAX ? `Your latest ${BOUQUET_MAX} books, a flower for each.` : 'One flower for each book you finished.'}<br />Tap one to see which book it is.
      </FlowerNote>
    </div>
  );
}
