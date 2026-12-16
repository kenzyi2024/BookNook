import { useId } from 'react';

const SPINES = [1, 2, 3, 4, 5, 6].map((n) => `var(--spine-${n})`);
const SKY = {
  morning: ['#f7d9b8', '#cfe3e6'],
  day: ['#bfe0ee', '#e6f2ee'],
  evening: ['#e88f5d', '#7a5a86'],
  night: ['#1d2b4d', '#38456f'],
};
const PER_PILE = 13;

/**
 * The reader's nook: an armchair by a window that follows the time of day, and
 * next to it a pile that grows by one book for every book finished this year.
 */
export default function NookScene({ finished, time }) {
  const id = useId().replace(/\W/g, ''); // two nooks can be on screen at once
  const dim = time === 'night' ? 0.3 : time === 'evening' ? 0.12 : 0;
  const lit = time === 'evening' || time === 'night';
  const [top, bottom] = SKY[time];
  const pile = finished.slice(0, PER_PILE * 2);
  return (
    <svg
      viewBox="134 0 540 340"
      preserveAspectRatio="xMidYMax meet"
      className="block w-full aspect-[540/340] sm:aspect-auto sm:h-80 rounded-3xl"
      role="img"
      aria-label={`Your reading nook in the ${time === 'day' ? 'daytime' : time}. ${finished.length ? `${finished.length} finished book${finished.length === 1 ? '' : 's'} piled by the armchair.` : 'The floor beside the armchair is waiting for your first finished book.'}`}
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor="#ffd58a" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-pane`}><path d="M440 190V92a56 56 0 0 1 112 0v98z" /></clipPath>
      </defs>

      {/* room */}
      {/* The middle fits a phone; wider screens see more of the room. */}
      <rect x="-1000" width="2800" height="340" fill="var(--nook-wall)" />
      <rect x="-1000" y="268" width="2800" height="72" fill="var(--nook-floor)" />
      <rect x="-1000" y="260" width="2800" height="9" fill="var(--nook-trim)" />
      <Bookcase />
      <Pictures />
      <ellipse cx="395" cy="304" rx="235" ry="23" fill="var(--nook-rug)" />
      <ellipse cx="395" cy="304" rx="205" ry="17" fill="none" stroke="var(--nook-wall)" strokeWidth="2.5" />

      {/* window */}
      <g clipPath={`url(#${id}-pane)`}>
        <rect x="440" y="30" width="112" height="162" fill={`url(#${id}-sky)`} />
        {lit ? (
          <>
            <circle cx="524" cy="74" r="13" fill="#fdf1d3" />
            {time === 'night' && [[458, 70], [478, 52], [500, 102], [462, 112], [538, 112], [490, 78]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#fff" />)}
          </>
        ) : (
          <circle cx="468" cy={time === 'morning' ? 138 : 78} r="15" fill="#fff3cf" />
        )}
        <path d="M440 160c30-22 55-12 70-2s30 4 42-8v42H440z" fill={time === 'night' ? '#1c3136' : '#6f9272'} />
        <path d="M440 176c24-10 50-8 66-2s34 4 46-4v22H440z" fill={time === 'night' ? '#14262a' : '#547a5b'} />
      </g>
      <path d="M440 190V92a56 56 0 0 1 112 0v98zM496 36v154M440 122h112" fill="none" stroke="var(--nook-trim)" strokeWidth="6" />
      <rect x="430" y="188" width="132" height="9" rx="2" fill="var(--nook-trim)" />
      {/* sill plant */}
      <path d="M538 176c-2-14-12-16-14-24 10 2 14 10 15 16 0-10 4-20 13-24 0 12-6 18-10 32z" fill="#5d8a5f" />
      <path d="M529 174h22l-3 15h-16z" fill="var(--color-brand-500)" />

      {/* floor lamp */}
      {lit && <circle cx="206" cy="112" r="150" fill={`url(#${id}-glow)`} />}
      <path d="M206 112v178M186 291h40" stroke="var(--nook-ink)" strokeWidth="5" strokeLinecap="round" />
      <path d="M184 78h44l16 42h-76z" fill={lit ? '#ffdf9e' : 'var(--nook-shade)'} />

      {/* armchair */}
      <path d="M252 296v10M372 296v10" stroke="var(--nook-ink)" strokeWidth="8" strokeLinecap="round" />
      <path d="M248 236c-6-62 4-102 64-102s70 40 64 102z" fill="var(--nook-chair)" />
      <path d="M272 226c-3-44 4-70 40-70s43 26 40 70z" fill="var(--nook-chair-soft)" />
      <rect x="262" y="220" width="100" height="40" rx="13" fill="var(--nook-chair-soft)" />
      <path d="M232 224a19 19 0 0 1 38 0v30h84v-30a19 19 0 0 1 38 0v64a11 11 0 0 1-11 11H243a11 11 0 0 1-11-11z" fill="var(--nook-chair)" />
      {/* sleeping cat */}
      <g className="bn-cat">
        <path d="M282 222c0-19 17-27 33-27s32 8 32 25c0 4-4 5-8 5h-48c-5 0-9 0-9-3z" fill="var(--nook-cat)" />
        <path d="M283 209l-2-15 10 7h9l10-6-1 15c0 9-6 14-13 14s-13-6-13-15z" fill="var(--nook-cat)" />
      </g>
      <path d="M289 211q3 3 6 0M299 211q3 3 6 0" fill="none" stroke="var(--nook-wall)" strokeWidth="1.8" strokeLinecap="round" />

      {/* the year's pile */}
      {pile.map((b, i) => {
        const x = 412 + Math.floor(i / PER_PILE) * 84;
        const thick = Math.max(8, Math.min(14, (b.totalPages || 300) / 42));
        const below = pile.slice(Math.floor(i / PER_PILE) * PER_PILE, i).reduce((h, o) => h + Math.max(8, Math.min(14, (o.totalPages || 300) / 42)), 0);
        const seed = [...b.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
        const w = 54 + (seed % 17);
        const dx = (seed >> 4) % 9;
        return (
          <g key={b._id}>
            <rect x={x + dx} y={308 - below - thick} width={w} height={thick - 1} rx="1.5" fill={SPINES[seed % 6]} />
            <rect x={x + dx + 6} y={308 - below - thick} width="3" height={thick - 1} fill="#fff" opacity="0.35" />
          </g>
        );
      })}

      {dim > 0 && <rect x="-1000" width="2800" height="340" fill="#1b1430" opacity={dim} style={{ mixBlendMode: 'multiply' }} />}
      {lit && <circle cx="250" cy="170" r="190" fill={`url(#${id}-glow)`} opacity="0.4" style={{ mixBlendMode: 'soft-light' }} />}
    </svg>
  );
}

/** To the left on wide screens: a full bookcase. */
function Bookcase() {
  return (
    <g>
      <rect x="-128" y="36" width="218" height="246" rx="4" fill="var(--nook-rug)" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect x="-118" y={46 + row * 76} width="198" height="66" fill="var(--nook-ink)" opacity="0.55" />
          {Array.from({ length: row === 1 ? 8 : 12 }, (_, i) => {
            const h = 40 + ((i * 7 + row * 11) % 5) * 4;
            return <rect key={i} x={-113 + i * 15.6} y={112 + row * 76 - h} width={11 + ((i + row) % 3) * 1.5} height={h} rx="1" fill={SPINES[(i * 5 + row * 2) % 6]} />;
          })}
        </g>
      ))}
      <path d="M44 188c-3-20-16-22-18-32 12 2 18 12 20 20 1-12 6-22 18-26-1 14-8 22-13 38z" fill="#5d8a5f" />
      <path d="M32 174h28l-4 14H36z" fill="var(--nook-trim)" />
    </g>
  );
}

/** To the right on wide screens: pictures above a tea table. */
function Pictures() {
  return (
    <g>
      <rect x="706" y="54" width="72" height="92" fill="var(--nook-trim)" />
      <rect x="714" y="62" width="56" height="76" fill="var(--nook-chair-soft)" />
      <circle cx="742" cy="92" r="13" fill="var(--nook-wall)" />
      <path d="M714 138v-18c14-12 26 4 38-4 8-5 12-3 18 0v22z" fill="var(--nook-rug)" />
      <rect x="794" y="78" width="54" height="54" fill="var(--nook-trim)" />
      <path d="M802 86h38v38h-38z" fill="var(--nook-wall)" />
      <path d="M821 118V98m0 9c-7 0-9-5-9-9 6 0 9 4 9 9zm0-3c6 0 8-4 8-8-5 0-8 3-8 8z" fill="#5d8a5f" stroke="#5d8a5f" strokeWidth="2" />
      <ellipse cx="770" cy="222" rx="52" ry="8" fill="var(--nook-chair)" />
      <path d="M770 224v66M746 292h48" stroke="var(--nook-chair)" strokeWidth="7" strokeLinecap="round" />
      <path d="M752 200h26v9c0 7-5 10-13 10s-13-3-13-10z" fill="var(--nook-trim)" />
      <path d="M778 203c9 0 9 10-1 10" fill="none" stroke="var(--nook-trim)" strokeWidth="3" />
    </g>
  );
}
