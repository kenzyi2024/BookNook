const SKY = {
  morning: ['#f7d9b8', '#cfe3e6'],
  day: ['#bfe0ee', '#e6f2ee'],
  evening: ['#e88f5d', '#7a5a86'],
  night: ['#1d2b4d', '#38456f'],
};
const GREY = ['#8fa3ad', '#b9c6c9'];
const DROPS = [[446, 40], [460, 74], [470, 48], [484, 92], [492, 56], [506, 80], [514, 44], [528, 98], [536, 62], [546, 84], [452, 120], [478, 132], [500, 124], [522, 138], [542, 126]];

/**
 * What's outside an arched window: the hills by default, or the place a
 * background sound comes from. Drawn in the nook's own coordinates, in the
 * window from (440, 36) to (552, 190). `id` keeps its gradients apart.
 */
export default function WindowView({ view = 'hills', time = 'day', id }) {
  const night = time === 'night';
  const lit = night || time === 'evening';
  const [top, bottom] = view === 'rain' && !night ? GREY : SKY[time];
  return (
    <g clipPath={`url(#${id}-pane)`}>
      <defs>
        <clipPath id={`${id}-pane`}><path d="M440 190V92a56 56 0 0 1 112 0v98z" /></clipPath>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      {view === 'fire' ? <Hearth /> : (
        <>
          <rect x="440" y="30" width="112" height="162" fill={`url(#${id}-sky)`} />
          {view !== 'rain' && (lit ? (
            <>
              <circle cx="524" cy="74" r="13" fill="#fdf1d3" />
              {night && [[458, 70], [478, 52], [500, 102], [462, 112], [538, 112], [490, 78]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#fff" />)}
            </>
          ) : (
            <circle cx="468" cy={time === 'morning' ? 138 : 78} r="15" fill="#fff3cf" />
          ))}
          {view === 'ocean' ? <Sea night={night} /> : view === 'forest' ? <Woods night={night} /> : view === 'cafe' ? <Cafe /> : (
            <>
              <path d="M440 160c30-22 55-12 70-2s30 4 42-8v42H440z" fill={night ? '#1c3136' : view === 'rain' ? '#5d7a6c' : '#6f9272'} />
              <path d="M440 176c24-10 50-8 66-2s34 4 46-4v22H440z" fill={night ? '#14262a' : view === 'rain' ? '#466354' : '#547a5b'} />
            </>
          )}
          {view === 'rain' && (
            <g className="bn-rain" stroke="#f3f8fa" strokeWidth="2" strokeLinecap="round" opacity="0.75">
              {/* A second set up and to the right, so the fall repeats without a jump. */}
              {[0, 1].map((n) => DROPS.map(([x, y]) => <path key={`${n}${x}`} d={`M${x + n * 33} ${y - n * 110}l-4 13`} />))}
            </g>
          )}
        </>
      )}
    </g>
  );
}

function Sea({ night }) {
  return (
    <>
      <rect x="440" y="124" width="112" height="70" fill={night ? '#1b3a55' : '#4f93a8'} />
      <g className="bn-tide">
        <path d="M410 146q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v50H410z" fill={night ? '#234a66' : '#6aabba'} />
        <path d="M400 166q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0v40H400z" fill={night ? '#2c5a75' : '#8cc3cb'} />
      </g>
    </>
  );
}

function Woods({ night }) {
  const [back, front] = night ? ['#1c3a38', '#12292a'] : ['#6f9a78', '#3f6b4e'];
  const tree = (x, foot, h) => `M${x} ${foot - h}l${h * 0.28} ${h * 0.42}h-${h * 0.1}l${h * 0.16} ${h * 0.58}h-${h * 0.68}l${h * 0.16}-${h * 0.58}h-${h * 0.1}z`;
  return (
    <>
      {[452, 478, 504, 530, 552].map((x, i) => <path key={x} d={tree(x, 186, 74 + (i % 3) * 12)} fill={back} />)}
      {[440, 466, 494, 520, 546].map((x, i) => <path key={x} d={tree(x, 196, 64 + ((i + 1) % 3) * 12)} fill={front} />)}
    </>
  );
}

function Cafe() {
  return (
    <>
      <rect x="440" y="86" width="112" height="106" fill="#a5674a" />
      <rect x="452" y="122" width="52" height="52" fill="#ffdf9e" />
      <path d="M478 122v52M452 148h52" stroke="#6e3f2b" strokeWidth="3" />
      <rect x="514" y="122" width="26" height="70" fill="#6e3f2b" />
      <rect x="519" y="128" width="16" height="30" fill="#ffdf9e" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${440 + i * 16} 104h16v12a8 8 0 0 1-16 0z`} fill={i % 2 ? '#fbf3e6' : '#c0503f'} />)}
    </>
  );
}

function Hearth() {
  return (
    <>
      <rect x="440" y="30" width="112" height="162" fill="#2b1a13" />
      <circle cx="496" cy="160" r="54" fill="#e8772e" opacity="0.35" />
      <g className="bn-flame">
        <path d="M496 96c22 26 32 42 28 60-3 14-14 22-28 22s-25-8-28-22c-3-14 5-22 12-32 3 8 6 10 9 11-3-16 0-28 7-39z" fill="#ef8f35" />
        <path d="M497 128c11 13 16 22 14 32-2 8-7 12-14 12s-13-4-14-12c-1-8 3-13 7-19 2 4 3 5 5 5-1-8 0-13 2-18z" fill="#ffd27a" />
      </g>
      <path d="M458 172l74 12M534 170l-76 14" stroke="#7b4a2c" strokeWidth="11" strokeLinecap="round" />
    </>
  );
}
