import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useUndo, insertAt } from '../../hooks/useUndo';
import { useToast } from '../ui/ToastProvider';
import { makeId, posOf, initials, parseCast, CANVAS_W, CANVAS_H } from '../../lib/characters';
import Section from '../ui/Section';
import Button from '../ui/Button';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';
const pair = (a, b) => [a, b].sort().join('|');

/**
 * The people in the book: a list that says who everyone is and how they're
 * connected, and a map of the same that can be arranged by dragging. The AI can
 * fill in the cast, but only up to the page the reader has reached.
 */
export default function WhosWho({ book, onUpdate }) {
  const api = useApi();
  const toast = useToast();
  const remove = useUndo(book, onUpdate);
  const people = book.characters || [];
  const links = book.relationships || [];
  const nameOf = (id) => people.find((c) => c.id === id)?.name || 'someone';
  const [busy, setBusy] = useState(false);
  const [mapOpen, setMapOpen] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  const latest = useRef(book);
  useEffect(() => { latest.current = book; }, [book]);

  const suggest = async () => {
    setBusy(true);
    try {
      const reach = book.status === 'read' ? 'The reader has finished the book.' : `The reader is on page ${book.currentPage || 0} of ${book.totalPages}. Include only people met by then and do not reveal anything beyond that point.`;
      const text = await api.generateAI(
        `List the main characters of "${book.title}" by ${book.author}. ${reach} Use EXACTLY this format for each character, separated by a line of ---:\n` +
        `Name: <name>\nRole: <2 to 5 word role>\nConnections: <comma-separated list of "Other Name (relationship)"> or none\n---\nLimit to 8 characters.`
      );
      const { characters: cast, edges } = parseCast(text);
      if (!cast.length) { toast.error('That didn’t come back as a list of characters. Try again.'); return; }
      // Merge into the book as it is now, not as it was when the question was asked.
      const all = [...(latest.current.characters || [])];
      const before = all.length;
      const byName = new Map(all.map((c) => [c.name.toLowerCase(), c]));
      cast.forEach((c) => {
        if (byName.has(c.name.toLowerCase())) return;
        const added = { id: makeId(), name: c.name, role: c.role || '', note: c.note || '' };
        all.push(added);
        byName.set(c.name.toLowerCase(), added);
      });
      const allLinks = [...(latest.current.relationships || [])];
      const have = new Set(allLinks.map((r) => pair(r.from, r.to)));
      edges.forEach((e) => {
        const from = byName.get(e.fromName.toLowerCase());
        const to = byName.get(e.toName.toLowerCase());
        if (!from || !to || from === to || have.has(pair(from.id, to.id))) return;
        have.add(pair(from.id, to.id));
        allLinks.push({ id: makeId('r'), from: from.id, to: to.id, label: e.label || '' });
      });
      if ((await onUpdate({ characters: all, relationships: allLinks })) === false) return;
      const n = all.length - before;
      toast.success(n ? `Added ${n} ${n === 1 ? 'person' : 'people'}.` : 'Everyone it knows is already here.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removePerson = (c, i) =>
    remove(
      `${c.name} removed.`,
      { characters: people.filter((x) => x !== c), relationships: links.filter((r) => r.from !== c.id && r.to !== c.id) },
      (b) => ({
        characters: insertAt(b.characters, i, c),
        relationships: [...(b.relationships || []), ...links.filter((r) => r.from === c.id || r.to === c.id)],
      })
    );
  const removeLink = (r) =>
    remove('Connection removed.', { relationships: links.filter((x) => x !== r) }, (b) => ({ relationships: [...(b.relationships || []), r] }));

  return (
    <Section
      title="Who’s who"
      lead={people.length ? undefined : 'Keep track of the cast, and how they’re tied together.'}
      action={
        <Button variant="soft" size="sm" onClick={suggest} disabled={busy}>
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />} {busy ? 'Looking' : 'Fill in the cast'}
        </Button>
      }
    >
      {people.length > 0 && (
        <ul className="mb-6">
          {people.map((c, i) => {
            const mine = links.filter((r) => r.from === c.id || r.to === c.id);
            return (
              <li key={c.id} className="flex items-start gap-3 py-3 border-b border-stone-200">
                <span aria-hidden="true" className="shrink-0 w-10 h-10 rounded-full bg-brand-100 text-brand-800 grid place-items-center text-sm font-semibold">{initials(c.name)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-ink"><span className="font-semibold">{c.name}</span>{c.role && <span className="text-stone-600">, {c.role}</span>}</p>
                  {c.note && <p className="text-sm text-stone-600">{c.note}</p>}
                  {mine.length > 0 && (
                    <ul className="flex flex-wrap gap-x-4 text-sm text-stone-600">
                      {mine.map((r) => (
                        <li key={r.id} className="inline-flex items-center">
                          {r.from === c.id ? `${nameOf(r.to)}${r.label ? ` (${r.label})` : ''}` : nameOf(r.from)}
                          <button onClick={() => removeLink(r)} aria-label={`Disconnect ${nameOf(r.from)} and ${nameOf(r.to)}`} className="p-2 text-stone-500 hover:text-status-dnf"><X size={13} /></button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button onClick={() => removePerson(c, i)} aria-label={`Remove ${c.name}`} className="shrink-0 p-2.5 -mr-2.5 text-stone-500 hover:text-status-dnf"><Trash2 size={15} /></button>
              </li>
            );
          })}
        </ul>
      )}
      <AddPerson people={people} onAdd={(c) => onUpdate({ characters: [...people, c] })} />
      {people.length > 1 && (
        <>
          <Connect
            people={people}
            onConnect={(r) => {
              if (links.some((x) => pair(x.from, x.to) === pair(r.from, r.to))) {
                toast.error('Those two are already connected.');
                return false;
              }
              return onUpdate({ relationships: [...links, r] });
            }}
          />
          <button onClick={() => setMapOpen(!mapOpen)} aria-expanded={mapOpen} className="mt-4 py-2 font-semibold text-brand-700">
            {mapOpen ? 'Hide the map' : 'See them on a map'}
          </button>
          {mapOpen && <CastMap people={people} links={links} onMove={(id, x, y) => onUpdate({ characters: people.map((c) => (c.id === id ? { ...c, x, y } : c)) })} />}
        </>
      )}
    </Section>
  );
}

function AddPerson({ people, onAdd }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const save = async (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (people.some((c) => c.name.toLowerCase() === clean.toLowerCase())) { toast.error(`${clean} is already here.`); return; }
    if ((await onAdd({ id: makeId(), name: clean, role: role.trim(), note: '' })) === false) return;
    setName('');
    setRole('');
  };
  return (
    <form onSubmit={save} className="flex flex-wrap gap-2">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} aria-label="Character name" placeholder="Name" className={`${field} flex-1 min-w-32`} />
      <input value={role} onChange={(e) => setRole(e.target.value)} maxLength={200} aria-label="Who they are" placeholder="Who they are" className={`${field} flex-1 min-w-32`} />
      <Button type="submit" variant="secondary" pill={false} disabled={!name.trim()}>Add</Button>
    </form>
  );
}

function Connect({ people, onConnect }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [label, setLabel] = useState('');
  const has = (id) => people.some((c) => c.id === id);
  const ready = has(from) && has(to) && from !== to;
  const save = async (e) => {
    e.preventDefault();
    if (!ready || (await onConnect({ id: makeId('r'), from, to, label: label.trim() })) === false) return;
    setTo('');
    setLabel('');
  };
  const who = (value, set, text) => (
    <select value={has(value) ? value : ''} onChange={(e) => set(e.target.value)} aria-label={text} className={`${field} flex-1 min-w-32`}>
      <option value="">{text}</option>
      {people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
  return (
    <form onSubmit={save} className="flex flex-wrap gap-2 mt-2">
      {who(from, setFrom, 'Connect')}
      {who(to, setTo, 'With')}
      <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={200} aria-label="How they’re connected" placeholder="Sister, rival, mentor" className={`${field} flex-1 min-w-32`} />
      <Button type="submit" variant="secondary" pill={false} disabled={!ready}>Connect</Button>
    </form>
  );
}

/** Scrolls sideways on a phone so names stay readable; only the people drag. */
function CastMap({ people, links, onMove }) {
  const svg = useRef(null);
  const frame = useRef(null);
  useEffect(() => { // start in the middle, where people are first placed
    const el = frame.current;
    el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);
  const [drag, setDrag] = useState(null); // { id, x, y }
  const at = new Map(people.map((c, i) => [c.id, drag?.id === c.id ? drag : posOf(c, i, people.length)]));
  const point = (e) => {
    const p = svg.current.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const { x, y } = p.matrixTransform(svg.current.getScreenCTM().inverse());
    return { x: Math.max(60, Math.min(CANVAS_W - 60, x)), y: Math.max(46, Math.min(CANVAS_H - 90, y)) };
  };
  const drop = () => {
    if (!drag) return;
    if (drag.moved) onMove(drag.id, drag.x, drag.y);
    setDrag(null);
  };
  const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  return (
    <div ref={frame} className="mt-2 overflow-x-auto rounded-2xl bg-brand-50">
      <svg ref={svg} viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`} className="block w-full min-w-[40rem] select-none" role="img" aria-label="Map of how the characters are connected. The list above has the same details.">
        {links.map((r) => {
          const a = at.get(r.from);
          const b = at.get(r.to);
          if (!a || !b) return null;
          const label = short(r.label || '', 24);
          const x = (a.x + b.x) / 2;
          const y = (a.y + b.y) / 2;
          const w = label.length * 10 + 20;
          return (
            <g key={r.id}>
              <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="var(--color-brand-300)" strokeWidth="2.5" />
              {label && (
                <>
                  <rect x={x - w / 2} y={y - 16} width={w} height="30" rx="15" fill="var(--color-brand-50)" />
                  <text x={x} y={y + 5} textAnchor="middle" fontSize="19" fill="var(--color-stone-700)">{label}</text>
                </>
              )}
            </g>
          );
        })}
        {people.map((c) => {
          const p = at.get(c.id);
          return (
            <g
              key={c.id}
              transform={`translate(${p.x}, ${p.y})`}
              className="touch-none cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag({ id: c.id, x: p.x, y: p.y, moved: false }); }}
              onPointerMove={(e) => { if (drag?.id === c.id) setDrag({ id: c.id, ...point(e), moved: true }); }}
              onPointerUp={drop}
              onPointerCancel={() => setDrag(null)}
            >
              <circle r="36" fill="var(--color-brand-500)" />
              <text textAnchor="middle" y="8" fontSize="24" fontWeight="700" fill="#fff">{initials(c.name)}</text>
              <text textAnchor="middle" y="62" fontSize="23" fontWeight="600" fill="var(--color-ink)" stroke="var(--color-brand-50)" strokeWidth="6" strokeLinejoin="round" paintOrder="stroke">{short(c.name, 20)}</text>
              {c.role && <text textAnchor="middle" y="86" fontSize="19" fill="var(--color-stone-600)" stroke="var(--color-brand-50)" strokeWidth="6" strokeLinejoin="round" paintOrder="stroke">{short(c.role, 26)}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
