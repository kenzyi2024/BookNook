import Flower from './Flower';
import { useInView } from '../../hooks/useInView';
import { growingPlate } from '../../lib/flowers';

/** The books being read, each a tulip that has opened as far as the reader has got. */
export default function Growing({ books, onOpen }) {
  const [ref, inView] = useInView();
  return (
    <ul ref={ref} className={`grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-4 gap-y-8 ${inView ? 'gd-in' : ''}`}>
      {books.map((b) => {
        const plate = growingPlate(b);
        return (
          <li key={b._id} className="min-w-0 text-center">
            <div className="gd-growing" style={{ '--p': Math.min(1, (b.currentPage || 0) / (b.totalPages || 1)) }}>
              <Flower plate={plate} className="gd-ghost" />
              <Flower plate={plate} className="gd-opened" />
              <span className="gd-mark">page {b.currentPage || 0}</span>
            </div>
            <h3 className="mt-2.5 text-lg leading-tight text-balance">{b.title}</h3>
            <button onClick={() => onOpen(b)} className="min-h-11 underline underline-offset-4 decoration-1">Open its page</button>
          </li>
        );
      })}
    </ul>
  );
}
