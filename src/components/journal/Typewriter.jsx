import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Button from '../ui/Button';
import { bell, carriage, dot, key as keySound, spaceBar } from '../../lib/smallSounds';
import { WORDMARK_SOLID } from '../../lib/logoPaths';
import './journal.css';

const ROWS = ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM,.?'];
const EXTRA = [['Backspace', 'DEL', 'tw-del', 'Delete'], null, ['Enter', 'RETURN', 'tw-wide', 'New line'], ["'", '’', '', 'Apostrophe']];
const bars = (from, to) =>
  Array.from({ length: 31 }, (_, i) => {
    const a = ((-72 + (i * 144) / 30) * Math.PI) / 180;
    return `M${380 + Math.sin(a) * from} ${26 + Math.cos(a) * from * 0.56}L${380 + Math.sin(a) * to} ${26 + Math.cos(a) * to * 0.6}`;
  }).join('');
const TYPEBARS = bars(44, 176);

/**
 * Writing on the typewriter. The keys on screen work, and so does a real or a
 * phone keyboard: tap the paper. `onKeep` returns false if it wasn't saved.
 */
export default function Typewriter({ book, text, onText, onKeep, placeholder, label }) {
  const [pos, setPos] = useState(text.length); // where the next letter lands
  const [busy, setBusy] = useState(false);
  const area = useRef(null);
  const sheet = useRef(null);
  const car = useRef(null);
  const caret = useRef(null);
  const deck = useRef(null);
  const arm = useRef(null);
  const line = useRef(null); // how far down the paper the last letter was
  const returned = useRef(false);
  const timers = useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => { const t = timers.current; return () => t.forEach(clearTimeout); }, []);

  // The carriage carries the paper so that the next letter is over the typebars.
  // Reaching the end of a line rings the bell and sends it back.
  useLayoutEffect(() => {
    const paper = sheet.current;
    if (!paper?.clientWidth) return;
    const { offsetTop, offsetLeft } = caret.current;
    const wrapped = line.current !== null && offsetTop > line.current && !returned.current;
    if (wrapped) { bell(); carriage(); }
    car.current.classList.toggle('tw-back', wrapped || returned.current);
    car.current.style.transform = `translateX(${(paper.clientWidth / 2 - offsetLeft) * (paper.clientWidth > 440 ? 0.5 : 0.13)}px)`;
    line.current = offsetTop;
    returned.current = false;
  }, [text, pos]);

  const press = (name) => {
    const el = deck.current.querySelector(`[data-key="${CSS.escape(name)}"]`);
    el?.classList.add('tw-down');
    later(() => el?.classList.remove('tw-down'), 95);
    return el;
  };
  /** The sights and sounds of one letter. */
  const strike = (letter) => {
    if (letter === '\n') { press('Enter'); carriage(); bell(); returned.current = true; return; }
    const el = press(letter.toUpperCase().replace('’', "'"));
    arm.current.style.setProperty('--a', `${((el?.offsetLeft ?? 300) / (deck.current.clientWidth || 600) - 0.5) * 100}deg`);
    arm.current.classList.add('tw-hit');
    later(() => arm.current?.classList.remove('tw-hit'), 70);
    if (letter === ' ') spaceBar(); else keySound();
  };

  const onInput = (e) => {
    const { value, selectionStart } = e.target;
    if (value.length > text.length) strike(value[selectionStart - 1] || ' ');
    else { press('Backspace'); dot(); }
    onText(value);
    setPos(selectionStart);
  };
  const onKey = (name) => {
    navigator.vibrate?.(8);
    const before = text.slice(0, pos);
    const after = text.slice(pos);
    if (name === 'Backspace') {
      press(name);
      dot();
      onText(before.slice(0, -1) + after);
      setPos(Math.max(0, pos - 1));
      return;
    }
    const letter = name === 'Enter' ? '\n' : /(^|[.?!]\s+|\n)$/.test(before) ? name : name.toLowerCase();
    strike(letter);
    onText(before + letter + after);
    setPos(pos + 1);
  };

  const keep = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const paper = sheet.current;
    const copy = paper.cloneNode(true); // the page that comes out of the machine
    const ok = await onKeep();
    setBusy(false);
    if (ok === false) return;
    carriage();
    line.current = null;
    setPos(0);
    copy.classList.add('tw-out');
    paper.parentNode.append(copy);
    paper.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 600, delay: 250, fill: 'backwards', easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    setTimeout(() => copy.remove(), 700);
  };

  return (
    <div className="tw">
      <div className="tw-table" />
      <div className="tw-save"><Button size="lg" className={text.trim() ? '' : 'invisible'} disabled={busy} onClick={keep}>Keep this page</Button></div>
      <div className="tw-car" ref={car}>
        <div className="tw-platen" />
        <div className="tw-sheet" ref={sheet} aria-hidden="true">
          <div>
            <span className="tw-dim">{new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}{'\n'}{book.title}{'\n\n'}</span>
            {text.slice(0, pos)}<span ref={caret} className="tw-caret" />{text.slice(pos)}
            {!text && <span className="tw-dim"> {placeholder}</span>}
          </div>
        </div>
        <div className="tw-bail"><i /><i /></div>
      </div>

      <div className="tw-hood">
        <svg viewBox="0 0 760 178" aria-hidden="true">
          <g filter="url(#bn-print)">
            <path d="M168 4H592L580 56C554 146 460 178 380 178S206 146 180 56Z" fill="#33231b" />
            <path d={TYPEBARS} stroke="#b9a98a" strokeWidth="4" strokeLinecap="round" />
            <path d="M332 14h96l-10 26q-38 20-76 0z" fill="#8d8068" />
            <circle cx="352" cy="27" r="4.5" fill="#f5ead0" />
            <circle cx="408" cy="27" r="4.5" fill="#f5ead0" />
          </g>
          <path className="tw-arm" ref={arm} d="M376 178L378 2h4l2 176z" fill="#f5ead0" />
          <g filter="url(#bn-print)">
            <path d="M0 178V66Q4 14 54 10H196Q214 10 206 28L188 58C214 130 300 154 380 154S546 130 572 58L554 28Q546 10 564 10H706Q756 14 760 66V178Z" fill="var(--machine)" />
            <path d="M22 56Q28 28 60 26H176M738 56Q732 28 700 26H584" fill="none" stroke="#f3e8bf" strokeWidth="5" strokeLinecap="round" opacity="0.8" />
            <path d="M188 58C214 130 300 154 380 154S546 130 572 58" fill="none" stroke="var(--machine-deep)" strokeWidth="5" />
            <path d="M0 162H760V178H0Z" fill="var(--machine-deep)" />
            <rect x="574" y="96" width="136" height="42" rx="4" fill="#6b2433" />
          </g>
          <path transform="translate(581.5 107) scale(0.0806)" fill="#f7efdb" fillRule="evenodd" d={WORDMARK_SOLID} />
        </svg>
      </div>

      <div
        className="tw-deck"
        ref={deck}
        onPointerDown={(e) => {
          const el = e.target.closest('[data-key]');
          if (!el) return;
          e.preventDefault(); // the phone's own keyboard stays down
          onKey(el.dataset.key);
        }}
      >
        {ROWS.map((row, i) => (
          <div key={row} className="tw-row">
            {[...row].map((k) => <Key key={k} id={k} text={k} />)}
            {EXTRA[i] && <Key id={EXTRA[i][0]} text={EXTRA[i][1]} className={EXTRA[i][2]} name={EXTRA[i][3]} />}
          </div>
        ))}
        <div className="tw-row"><Key id=" " text="SPACE" className="tw-space" name="Space" /></div>
      </div>

      <textarea
        ref={area}
        className="tw-field"
        value={text}
        onChange={onInput}
        onSelect={(e) => setPos(e.target.selectionStart)}
        aria-label={label}
        placeholder={placeholder}
        maxLength={20000}
        autoComplete="off"
        spellCheck={false}
      />
      <div className="tw-grain" />
    </div>
  );
}

/** Keys are for fingers and mice; the text field does the same for everyone else. */
function Key({ id, text, className = '', name = id }) {
  return <button type="button" tabIndex={-1} data-key={id} aria-label={name} className={`tw-key ${className}`}><span>{text}</span></button>;
}
