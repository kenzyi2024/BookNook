import { useEffect, useState } from 'react';
import { ChevronDown, Pause, Play, RotateCcw } from 'lucide-react';
import Sheet from '../ui/Sheet';
import Button from '../ui/Button';
import BookCover from '../ui/BookCover';
import SoundPicker from '../sound/SoundPicker';
import { AMBIANCES } from '../../lib/ambiance';
import { useSound } from '../../lib/sound';
import { toEmbedUrl } from '../../lib/embed';
import { useCover } from '../../hooks/useCover';
import { loadTimer, saveTimer, elapsed, start, pause } from '../../lib/timer';

const PLAYLIST_KEY = 'booknook_playlist';
const field = 'mt-1.5 w-full bg-surface border border-stone-300 rounded-xl px-3 py-3 text-base text-ink tabular-nums placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';

function clock(seconds) {
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  return h > 0 ? `${h}:${rest}` : rest;
}

/**
 * A reading timer, with sounds or music to read to. It runs on the clock, so it
 * stays right while the phone is locked, and closing it leaves it going.
 * Finishing logs the minutes and the page the reader stopped on.
 */
export default function ReadingTimer({ book, onClose, onLog }) {
  const [timer, setTimer] = useState(() => loadTimer(book._id));
  const [now, setNow] = useState(() => Date.now());
  const [minutes, setMinutes] = useState(null); // only if the reader corrects it
  const [page, setPage] = useState('');
  const [busy, setBusy] = useState(false);
  const coverUrl = useCover(book);
  const running = Boolean(timer.startedAt);
  const seconds = Math.floor(elapsed(timer, now) / 1000);
  const measured = Math.max(1, Math.round(seconds / 60));

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  const change = (next) => {
    setNow(Date.now());
    setTimer(next);
    saveTimer(book._id, next);
  };
  const finish = async (e) => {
    e.preventDefault();
    const typed = parseInt(minutes, 10);
    const stoppedAt = parseInt(page, 10);
    setBusy(true);
    const ok = await onLog(typed > 0 ? typed : measured, Number.isFinite(stoppedAt) ? stoppedAt : null);
    setBusy(false);
    if (ok === false) return; // nothing was saved, so keep the time
    saveTimer(book._id, null);
    onClose();
  };

  return (
    <Sheet label="Reading timer" onClose={onClose} className="sm:max-w-xl">
      <div className="flex items-end gap-5 pr-10">
        <div className="bn-book relative shrink-0 w-24 h-36">
          <BookCover book={{ ...book, coverUrl }} rounded="rounded-[3px]" className="w-full h-full" priority="high" />
        </div>
        <div className="min-w-0 pb-3">
          <h2 className="font-display font-semibold text-lg leading-tight text-ink line-clamp-2 break-words">{book.title}</h2>
          <p role="timer" aria-live="off" className="mt-1 font-display font-semibold text-5xl sm:text-6xl leading-none text-ink tabular-nums">{clock(seconds)}</p>
        </div>
      </div>
      <div className="bn-ledge" aria-hidden="true" />

      <div className="mt-5 flex items-center gap-2">
        <Button size="lg" className="min-w-36" onClick={() => change(running ? pause(timer) : start(timer))}>
          {running ? <Pause size={19} /> : <Play size={19} />} {running ? 'Pause' : seconds ? 'Carry on' : 'Start'}
        </Button>
        {seconds > 0 && (
          <Button size="lg" variant="ghost" onClick={() => { change({ banked: 0, startedAt: null }); setMinutes(null); }}><RotateCcw size={17} /> Start again</Button>
        )}
      </div>
      <p className="mt-2 text-stone-600">{running ? 'You can lock your phone or close this. It keeps time.' : 'Your time counts toward your stats and streak.'}</p>

      <form onSubmit={finish} className="mt-6">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold text-ink">
            Page you stopped on
            <input type="number" inputMode="numeric" min="0" max={book.totalPages || undefined} value={page} onChange={(e) => setPage(e.target.value)} placeholder={`Was ${book.currentPage || 0}`} className={field} />
          </label>
          <label className="text-sm font-semibold text-ink">
            Minutes
            <input type="number" inputMode="numeric" min="1" value={minutes ?? (seconds ? measured : '')} onChange={(e) => setMinutes(e.target.value)} className={field} />
          </label>
        </div>
        <Button type="submit" size="lg" variant={running || !seconds ? 'soft' : 'primary'} className="mt-3 w-full" disabled={busy || (seconds === 0 && !minutes)}>Save this sitting</Button>
      </form>

      <div className="mt-8 border-t border-stone-300/70"><Sounds /><Music /></div>
    </Sheet>
  );
}

function Fold({ title, note, startOpen = false, children }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <section className="border-b border-stone-300/70">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="w-full min-h-14 flex items-center justify-between gap-4 text-left">
        <span><span className="font-semibold text-ink">{title}</span>{note && <span className="text-stone-600">, {note}</span>}</span>
        <ChevronDown size={18} className={`shrink-0 text-stone-600 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="pb-6">{children}</div>}
    </section>
  );
}

function Sounds() {
  const { current } = useSound();
  const playing = AMBIANCES.find((a) => a.id === current)?.label;
  return <Fold title="Sounds to read to" note={playing && `${playing} is playing`}><SoundPicker /></Fold>;
}

function Music() {
  const [link, setLink] = useState(() => localStorage.getItem(PLAYLIST_KEY) || '');
  const embed = toEmbedUrl(link);
  return (
    <Fold title="Your own music">
      <label className="block text-sm font-semibold text-ink">
        A Spotify or YouTube link
        <input
          type="url"
          value={link}
          onChange={(e) => { setLink(e.target.value); localStorage.setItem(PLAYLIST_KEY, e.target.value); }}
          placeholder="Paste it here"
          className={field}
        />
      </label>
      {link.trim() && !embed && <p className="mt-2 text-stone-600">That doesn’t look like a Spotify or YouTube link.</p>}
      {embed && (
        <iframe
          title="Your music"
          src={embed.url}
          className="mt-3 w-full rounded-xl border-0"
          height={embed.kind === 'spotify' ? 152 : 200}
          allow="autoplay; encrypted-media; clipboard-write; picture-in-picture"
        />
      )}
    </Fold>
  );
}
