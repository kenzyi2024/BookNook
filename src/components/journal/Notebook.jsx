import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../ui/Button';
import { useWide } from '../../hooks/useWidth';
import { fmtShortDate } from '../../lib/format';
import { entryKey } from '../../lib/journal';
import { dot, pageTurn, scratch } from '../../lib/smallSounds';
import './journal.css';

const PER_PAGE = 2;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Writing by hand: a notebook with a page to write on and, behind it, what was
 * written before. With room it lies open at both; on a phone it's one page at a
 * time, turned with the arrows or a swipe.
 *
 * `entries` are the earlier ones, newest first. `onKeep` returns false if the
 * page wasn't saved.
 */
export default function Notebook({ book, entries, text, onText, onKeep, placeholder, label }) {
  const [wrap, wide] = useWide(760);
  const [turned, setTurned] = useState(0); // 0: the page being written; 1 and up: earlier ones
  const [busy, setBusy] = useState(false);
  const write = useRef(null);
  const past = useRef(null);
  const stage = useRef(null); // where a turning leaf is drawn
  const touch = useRef(null);

  const pages = Math.max(1, Math.ceil(entries.length / PER_PAGE));
  const at = Math.min(wide ? Math.max(1, turned) : turned, pages);
  const shown = entries.slice((Math.max(1, at) - 1) * PER_PAGE, Math.max(1, at) * PER_PAGE);

  /** A copy of `leaf` turns over the spine, uncovering what's behind it. */
  const turnOver = (leaf, back = false) => {
    pageTurn();
    if (calm() || !leaf || !stage.current) return;
    const face = leaf.cloneNode(true);
    const area = leaf.querySelector('textarea');
    if (area) face.querySelector('textarea').value = area.value;
    face.hidden = false;
    face.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    const flip = document.createElement('div');
    flip.className = 'nb-flip';
    const behind = document.createElement('div');
    behind.className = 'nb-leaf nb-back';
    flip.append(face, behind);
    stage.current.append(flip);
    const angles = ['rotateY(0deg)', 'rotateY(-178deg)'];
    if (back) angles.reverse();
    flip.animate(angles.map((transform) => ({ transform })), { duration: 850, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)' });
    setTimeout(() => flip.remove(), 840);
  };

  const turn = (by) => {
    const next = at + by;
    if (next < (wide ? 1 : 0) || next > pages || (next > 0 && !entries.length)) return;
    if (wide) {
      pageTurn();
      if (!calm()) past.current.animate([{ transform: `rotateY(${by > 0 ? 38 : -30}deg)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' });
    } else {
      turnOver(at ? past.current : write.current);
    }
    setTurned(next);
  };

  const keep = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const leaf = write.current;
    const kept = leaf.cloneNode(true); // as it was written, to turn over once it's safe
    kept.querySelector('textarea').value = text;
    const ok = await onKeep();
    setBusy(false);
    if (ok === false) return;
    turnOver(kept);
    setTurned(0);
  };

  const onInput = (e) => {
    const { value, selectionStart } = e.target;
    if (value.length > text.length) {
      const letter = value[selectionStart - 1] || '';
      if (/[.,!?'’]/.test(letter)) dot();
      else if (/\S/.test(letter)) scratch();
    }
    onText(value);
  };

  return (
    <div ref={wrap} className="nb-wrap">
      <div
        className="nb"
        onTouchStart={(e) => { touch.current = [e.touches[0].clientX, e.touches[0].clientY]; }}
        onTouchEnd={(e) => {
          const dx = e.changedTouches[0].clientX - touch.current[0];
          const dy = e.changedTouches[0].clientY - touch.current[1];
          if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) turn(dx > 0 ? 1 : -1);
        }}
      >
        <div className="nb-board" />
        <div className="nb-edges" />

        <div className="nb-leaf nb-past" ref={past} hidden={!wide && at === 0}>
          <div className="nb-run"><span>Earlier pages</span>{entries.length > 0 && <span>{Math.max(1, at)} of {pages}</span>}</div>
          <div className="nb-old">
            {shown.length ? shown.map((e) => (
              <article key={entryKey(e)}>
                <p className="bn-hand whitespace-pre-line break-words">{e.kind === 'quote' ? `“${e.item.text}”` : e.item.text}</p>
                <small>{e.book.title}{e.date ? `, ${fmtShortDate(e.date)}` : ''}</small>
              </article>
            )) : <p className="italic">Pages you keep will be here.</p>}
          </div>
          <div className="nb-foot">
            <button type="button" className="nb-turn" onClick={() => turn(1)} aria-label="Earlier pages" disabled={at >= pages}><ChevronLeft size={21} /></button>
            <button type="button" className="nb-turn" onClick={() => turn(-1)} aria-label="Later pages" disabled={wide && at <= 1}><ChevronRight size={21} /></button>
          </div>
        </div>

        <div className="nb-leaf nb-write" ref={write} hidden={!wide && at > 0}>
          <div className="nb-run"><span className="truncate">{book.title}</span><span>{fmtShortDate(new Date())}</span></div>
          <textarea className="nb-ruled" value={text} onChange={onInput} aria-label={label} placeholder={placeholder} maxLength={20000} />
          <div className="nb-foot">
            <button type="button" className={`nb-turn ${wide || !entries.length ? 'invisible' : ''}`} onClick={() => turn(1)} aria-label="Earlier pages"><ChevronLeft size={21} /></button>
            <Button size="lg" disabled={!text.trim() || busy} onClick={keep}>Keep this page</Button>
          </div>
        </div>
        <div ref={stage} className="nb-stage" aria-hidden="true" />
      </div>
    </div>
  );
}
