import { useEffect, useId, useRef, useState } from 'react';
import WindowView from './WindowView';
import { CAT_B } from '../../lib/logoPaths';
import { purr } from '../../lib/smallSounds';
import { useSound } from '../../lib/sound';
import { useTheme } from '../../context/ThemeContext';

const SPINES = [1, 2, 3, 4, 5, 6].map((n) => `var(--spine-${n})`);
const PER_PILE = 13;
const thickness = (b) => Math.max(8, Math.min(14, (b.totalPages || 300) / 42));
/** Enter and Space press a drawn button, as they would a real one. */
const pressWithKeys = (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault();
  e.currentTarget.dispatchEvent(new MouseEvent('click', { bubbles: true }));
};

/**
 * The reader's nook: the cat asleep in an armchair by a window, and next to it a
 * pile that grows by one book for every book finished this year. The lamp is the
 * app's light and dark: tap it to switch. With `onOpen`, books in the pile open.
 */
export default function NookScene({ finished, time, onOpen }) {
  const id = useId().replace(/\W/g, ''); // two nooks can be on screen at once
  const { dark: lit, toggleDark } = useTheme();
  const { view } = useSound();
  const pile = finished.slice(0, PER_PILE * 2);
  const when = lit ? 'night' : time;
  return (
    <div className="relative overflow-hidden border-[6px] sm:border-[10px] border-surface shadow-[0_2px_5px_#2b262044,0_18px_34px_-12px_#2b262066] bg-(--nook-wall)">
      <svg
        viewBox="134 0 540 340"
        preserveAspectRatio="xMidYMax meet"
        className="block w-full aspect-[540/340] md:aspect-auto md:h-[clamp(20rem,39vw,28rem)]"
        role="group"
        aria-label={`Your reading nook${lit ? ' by lamplight' : ''}. ${finished.length ? `${finished.length} finished book${finished.length === 1 ? '' : 's'} piled by the armchair.` : 'The floor beside the armchair is waiting for your first finished book.'}`}
      >
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0" stopColor="#ffd58a" stopOpacity="0.85" />
            <stop offset="1" stopColor="#ffd58a" stopOpacity="0" />
          </radialGradient>
          <pattern id={`${id}-paper`} width="44" height="340" patternUnits="userSpaceOnUse"><rect width="22" height="340" fill="var(--nook-stripe)" /></pattern>
        </defs>

        {/* The middle fits a phone; wider screens see more of the room. */}
        <g filter="url(#bn-print)">
          <Room id={id} />
          <Bookcase />
          <Pictures />
          <ellipse cx="395" cy="304" rx="235" ry="23" fill="var(--nook-rug)" />
          <ellipse cx="395" cy="304" rx="218" ry="19" fill="none" stroke="#e6d3a0" strokeWidth="2" />
          <ellipse cx="395" cy="304" rx="196" ry="15" fill="none" stroke="#a9c3bf" strokeWidth="2" strokeDasharray="7 6" />

          <WindowView id={id} time={when} view={view} />
          <path d="M440 190V92a56 56 0 0 1 112 0v98zM496 36v154M440 122h112" fill="none" stroke="#f7efdb" strokeWidth="6" />
          <rect x="430" y="188" width="132" height="9" fill="#f7efdb" />
          <path d="M538 176c-2-14-12-16-14-24 10 2 14 10 15 16 0-10 4-20 13-24 0 12-6 18-10 32z" fill="#4d6040" />
          <path d="M529 174h22l-3 15h-16z" fill="#8a4b35" />

          {/* floor lamp */}
          <path d="M206 112v178M186 291h40" stroke="#33231b" strokeWidth="5" strokeLinecap="round" />
          <path d="M182 78h48l16 42h-80z" fill={lit ? '#ffdf9e' : '#efe0b8'} />
          <path d="M190 78l-14 42M199 78l-7 42M208 78v42M217 78l7 42M224 78l13 42" stroke="#a58a52" strokeWidth="1.3" opacity="0.7" />
          <path d="M226 120v20" stroke="#33231b" strokeWidth="1.6" />
          <circle cx="226" cy="142" r="3" fill="#33231b" />

          {/* armchair */}
          <path d="M252 296v10M372 296v10" stroke="#33231b" strokeWidth="8" strokeLinecap="round" />
          <path d="M248 236c-6-62 4-102 64-102s70 40 64 102z" fill="var(--nook-chair)" />
          <path d="M272 226c-3-44 4-70 40-70s43 26 40 70z" fill="var(--nook-chair-soft)" />
          {[[296, 176], [328, 176], [312, 164]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.4" fill="#203526" opacity="0.5" />)}
          <rect x="262" y="220" width="100" height="40" rx="13" fill="var(--nook-chair-soft)" />
          <path d="M232 224a19 19 0 0 1 38 0v30h84v-30a19 19 0 0 1 38 0v64a11 11 0 0 1-11 11H243a11 11 0 0 1-11-11z" fill="var(--nook-chair)" />
          <Cat />

          {/* the year's pile */}
          {pile.map((b, i) => {
            const tower = Math.floor(i / PER_PILE);
            const thick = thickness(b);
            const below = pile.slice(tower * PER_PILE, i).reduce((h, o) => h + thickness(o), 0);
            const seed = [...b.title].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
            const w = 54 + (seed % 17);
            const x = 412 + tower * 84 + ((seed >> 4) % 9);
            const y = 308 - below - thick;
            return (
              <g key={b._id} {...(onOpen ? { onClick: () => onOpen(b), className: 'cursor-pointer' } : {})}>
                <title>{b.title}</title>
                <rect x={x} y={y} width={w} height={thick - 1} rx="1.5" fill={SPINES[seed % 6]} />
                <rect x={x + 6} y={y} width="2.5" height={thick - 1} fill="#e6d3a0" />
                <rect x={x + w - 9} y={y} width="2.5" height={thick - 1} fill="#e6d3a0" />
              </g>
            );
          })}
        </g>

        {lit && (
          <g pointerEvents="none">
            <rect x="-1000" width="2800" height="340" fill="#2a1a22" opacity="0.34" style={{ mixBlendMode: 'multiply' }} />
            <circle cx="208" cy="112" r="230" fill={`url(#${id}-glow)`} opacity="0.75" style={{ mixBlendMode: 'soft-light' }} />
            <circle cx="208" cy="112" r="120" fill={`url(#${id}-glow)`} opacity="0.5" />
          </g>
        )}
        <rect x="160" y="66" width="72" height="232" fill="transparent" className="cursor-pointer" onClick={toggleDark}>
          <title>{lit ? 'Turn the lamp off' : 'Light the lamp'}</title>
        </rect>
      </svg>
      <div className="absolute inset-0 pointer-events-none mix-blend-multiply bg-(image:--paper-tex)" />
    </div>
  );
}

function Room({ id }) {
  return (
    <>
      <rect x="-1000" y="-40" width="2800" height="420" fill="var(--nook-wall)" />
      <rect x="-1000" y="-40" width="2800" height="380" fill={`url(#${id}-paper)`} />
      <rect x="-1000" y="206" width="2800" height="62" fill="var(--nook-trim)" />
      {Array.from({ length: 36 }, (_, i) => <path key={i} d={`M${-300 + i * 38} 214h28v44h-28z`} fill="none" stroke="var(--nook-floor)" strokeWidth="1.6" opacity="0.55" />)}
      <rect x="-1000" y="202" width="2800" height="5" fill="var(--nook-floor)" />
      <rect x="-1000" y="266" width="2800" height="110" fill="var(--nook-floor)" />
      {[284, 303, 324].map((y) => <path key={y} d={`M-1000 ${y}H1800`} stroke="var(--nook-dark)" strokeWidth="1.4" opacity="0.4" />)}
    </>
  );
}

/** Asleep until it's tapped; then it opens its eyes and purrs for a moment. */
function Cat() {
  const [awake, setAwake] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const wake = () => {
    setAwake(true);
    purr();
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAwake(false), 3200);
  };
  const [fur, stripe, cream, line] = ['#b8733f', '#8a4c26', '#f7e8cc', '#3b2418'];
  return (
    <g transform="translate(264 174) scale(0.96)" role="button" tabIndex={0} aria-label="The cat. Tap to wake it." className="cursor-pointer" onClick={wake} onKeyDown={pressWithKeys}>
      <ellipse cx="54" cy="55" rx="46" ry="3.5" fill="#1f3325" opacity="0.55" />
      <g className="bn-cat">
        <path d="M13 50C8 30 26 9 54 7C82 5 98 24 97 42C96 52 87 56 76 56H26C18 56 14 55 13 50Z" fill={fur} />
        <path d="M50 7.4c-1 5 0 9 3 12M62 7.4c0 5 2 9 5 11.5M74 10.5c0 5 2 8 6 10M85 17c0 4 1 7 4 9" fill="none" stroke={stripe} strokeWidth="3.6" strokeLinecap="round" />
        <path d="M64 52C59 37 71 27 85 32" fill="none" stroke={stripe} strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      </g>
      <g className="bn-cat-tail">
        <path d="M92 44C93 57 70 57 47 52" fill="none" stroke={fur} strokeWidth="10.5" strokeLinecap="round" />
        <path d="M86 50.5l3 5M76 50l1 7M66 49.5l-.5 6" stroke={stripe} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M51 52.8L47 52" stroke={cream} strokeWidth="10" strokeLinecap="round" />
      </g>
      <g transform={awake ? 'translate(0 -3)' : undefined}>
        <path className="bn-cat-ear" d="M33 22L45 10.5Q46.5 20 45 30Z" fill={fur} />
        <path d="M36.5 22.5L43 16.5Q43.6 22 42.5 27Z" fill="#d99a86" />
        <path d="M23 22L11 10.5Q9.5 20 11 30Z" fill={fur} />
        <path d="M19.5 22.5L13 16.5Q12.4 22 13.5 27Z" fill="#d99a86" />
        <path d="M8 38C8 26 17 19.5 28 19.5S48 26 48 38C48 48 39 53 28 53S8 48 8 38Z" fill={fur} />
        <path d="M28 20.5v7M22.3 21.8l1.2 5M33.7 21.8l-1.2 5" stroke={stripe} strokeWidth="2.8" strokeLinecap="round" />
        <path d="M10 34l4 1M10 39l4-.5M46 34l-4 1M46 39l-4-.5" stroke={stripe} strokeWidth="2" strokeLinecap="round" />
        <path d="M28 38c5 0 10 3.5 10 8s-5 6.5-10 6.5-10-2-10-6.5 5-8 10-8z" fill={cream} />
        {awake ? [19.5, 36.5].map((x) => (
          <g key={x}>
            <ellipse cx={x} cy="35" rx="4" ry="4.3" fill="#e6d27a" />
            <ellipse cx={x} cy="35" rx="1.4" ry="3.6" fill={line} />
          </g>
        )) : <path d="M15 35q4.5 4.2 9 0M32 35q4.5 4.2 9 0" fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round" />}
        <path d="M25.6 41.5h4.8L28 44.3z" fill="#8d3c4b" />
        <path d="M28 44.3c-.5 2.6-3.2 3-4.6 1.6M28 44.3c.5 2.6 3.2 3 4.6 1.6" fill="none" stroke={line} strokeWidth="1.5" strokeLinecap="round" />
        <path d="M15 44L4 42M15 47L5 49M41 44l11-2M41 47l10 2" stroke={cream} strokeWidth="1.1" strokeLinecap="round" />
      </g>
      <path d="M13 54.5c0-4 12-4 12 0zM31 54.5c0-4 12-4 12 0z" fill={cream} />
      {!awake && (
        <g aria-hidden="true">
          <text className="bn-zz" x="48" y="12">z</text>
          <text className="bn-zz" x="56" y="4" style={{ animationDelay: '1.5s' }}>z</text>
        </g>
      )}
    </g>
  );
}

/** To the left on wide screens: a full bookcase. */
function Bookcase() {
  return (
    <g>
      <rect x="-128" y="36" width="218" height="246" rx="3" fill="#5b3d2a" />
      {[0, 1, 2].map((row) => (
        <g key={row}>
          <rect x="-118" y={46 + row * 76} width="198" height="66" fill="var(--nook-dark)" />
          {Array.from({ length: row === 1 ? 8 : 12 }, (_, i) => {
            const h = 40 + ((i * 7 + row * 11) % 5) * 4;
            const x = -113 + i * 15.6;
            const top = 112 + row * 76 - h;
            return (
              <g key={i}>
                <rect x={x} y={top} width={11 + ((i + row) % 3) * 1.5} height={h} fill={SPINES[(i * 5 + row * 2) % 6]} />
                <path d={`M${x + 2} ${top + 8}h8M${x + 2} ${top + 12}h8`} stroke="#e6d3a0" strokeWidth="1.2" />
              </g>
            );
          })}
        </g>
      ))}
      <path d="M44 188c-3-20-16-22-18-32 12 2 18 12 20 20 1-12 6-22 18-26-1 14-8 22-13 38z" fill="#6f7f4d" />
      <path d="M32 174h28l-4 14H36z" fill="#a9c3bf" />
    </g>
  );
}

/** To the right on wide screens: a pressed flower and the cat's b, above a tea table. */
function Pictures() {
  return (
    <g>
      <rect x="700" y="48" width="84" height="104" fill="#4c3526" />
      <rect x="708" y="56" width="68" height="88" fill="#f5ead0" />
      <path d="M742 136c-2-20 0-34 1-46M742 118c-10-2-14-8-15-16 9 1 14 7 15 16zM743 110c9-3 13-9 14-16-9 1-13 7-14 16z" stroke="#4d6040" strokeWidth="2" fill="#6f7f4d" />
      <path d="M743 92c-14-2-17-14-9-20 4 3 6 5 9 9 3-5 6-7 10-9 7 7 4 18-10 20z" fill="#8d3c4b" />
      <rect x="798" y="78" width="54" height="54" fill="#4c3526" />
      <rect x="804" y="84" width="42" height="42" fill="#a9c3bf" />
      <path transform="translate(810 91) scale(0.118)" fill="#2c4733" fillRule="evenodd" d={CAT_B.path} />
      <ellipse cx="770" cy="222" rx="52" ry="8" fill="#5b3d2a" />
      <path d="M770 224v66M746 292h48" stroke="#5b3d2a" strokeWidth="7" strokeLinecap="round" />
      <path d="M752 200h26v9c0 7-5 10-13 10s-13-3-13-10z" fill="#f5ead0" />
      <path d="M778 203c9 0 9 10-1 10" fill="none" stroke="#f5ead0" strokeWidth="3" />
    </g>
  );
}
