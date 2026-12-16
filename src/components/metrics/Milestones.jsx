import { useMemo } from 'react';
import { milestones, stillToCome } from '../../lib/milestones';
import { useShelfFit } from '../../hooks/useShelfFit';
import Section from '../ui/Section';
import BadgeCreature from './BadgeCreature';

const num = (n) => n.toLocaleString();

/** Milestones reached stand on the mantel; the rest show how far there is to go. */
export default function Milestones({ books }) {
  const all = useMemo(() => milestones(books), [books]);
  const [ref, perRow] = useShelfFit();
  const reached = all.filter((m) => m.reached);
  const coming = stillToCome(all);
  const fit = Math.min(perRow, 5);
  const rows = [];
  for (let i = 0; i < reached.length; i += fit) rows.push(reached.slice(i, i + fit));

  return (
    <Section title="Milestones" lead={reached.length === 0 ? 'Finish your first book and something will turn up on this shelf.' : coming.length === 0 ? 'You’ve reached every one of them.' : undefined}>
      <div ref={ref} className="space-y-6">
        {rows.map((row) => (
          <ul key={row[0].id} className="bn-labeled-shelf gap-x-3 px-2 sm:px-4" style={{ gridTemplateColumns: `repeat(${fit}, minmax(0, 1fr))` }}>
            <li className="bn-ledge -mx-2 sm:-mx-4" role="presentation" aria-hidden="true" />
            {row.map((m, i) => (
              <li key={m.id} className="bn-on-shelf min-w-0" style={{ gridColumn: i + 1 }}>
                <span className="self-end justify-self-center text-brand-700"><BadgeCreature id={m.id} size={96} standing /></span>
                <span />
                <span className="block pt-2 text-center">
                  <span className="block font-semibold leading-snug text-ink">{m.name}</span>
                  <span className="block text-sm leading-snug text-stone-600">{m.goal}</span>
                </span>
              </li>
            ))}
          </ul>
        ))}
      </div>
      {coming.length > 0 && (
        <>
          <h3 className="mt-10 mb-2 font-display font-semibold text-xl text-ink">Still to come</h3>
          <ul className="grid sm:grid-cols-2 gap-x-14">
            {coming.map((m) => (
              <li key={m.id} className="flex items-center gap-4 py-3">
                <span className="shrink-0 text-stone-500"><BadgeCreature id={m.id} size={52} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-ink"><span className="font-semibold">{m.name}.</span> {m.goal}</p>
                  <div className="mt-1.5 h-1.5 rounded-full bg-brand-100 overflow-hidden" aria-hidden="true">
                    <div className="h-full rounded-full bg-brand-500" style={{ width: `${(m.have / m.need) * 100}%` }} />
                  </div>
                  <p className="mt-1 text-sm text-stone-600 tabular-nums">
                    {m.id === 'chunky' && m.have > 0 ? `Your longest so far is ${num(m.have)} pages` : `${num(m.have)} of ${num(m.need)} ${m.unit}s`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </Section>
  );
}
