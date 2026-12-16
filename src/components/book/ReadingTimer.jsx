import { useState, useRef, useEffect } from 'react';
import { X, Play, Pause, RotateCcw, Volume2, VolumeX, Music, Check } from 'lucide-react';
import { createAmbiance, AMBIANCES } from '../../lib/ambiance';
import { toEmbedUrl } from '../../lib/embed';
import { useDialog } from '../../hooks/useDialog';
import { loadTimer, saveTimer, elapsed, start, pause } from '../../lib/timer';

const PLAYLIST_KEY = 'booknook_playlist';

/**
 * Full-screen reading timer with optional background sound or music. It runs on
 * the clock, so it stays right while the phone is locked, and closing it leaves
 * it going. Finishing logs the minutes and the page the reader stopped on.
 */
export default function ReadingTimer({ book, onClose, onLog }) {
  const [timer, setTimer] = useState(() => loadTimer(book._id));
  const [now, setNow] = useState(() => Date.now());
  const [minutes, setMinutes] = useState(null); // only if the reader corrects it
  const [busy, setBusy] = useState(false);
  const dialogRef = useDialog(onClose);
  const running = Boolean(timer.startedAt);
  const seconds = Math.floor(elapsed(timer, now) / 1000);
  const measured = Math.max(1, Math.round(seconds / 60));
  const change = (next) => {
    setNow(Date.now());
    setTimer(next);
    saveTimer(book._id, next);
  };
  const [amb, setAmb] = useState(null); // active ambiance id
  const [volume, setVolume] = useState(0.5);
  const [muted, setMuted] = useState(false);
  const [playlist, setPlaylist] = useState(() => localStorage.getItem(PLAYLIST_KEY) || '');
  const [page, setPage] = useState('');

  const ambiance = useRef(null);
  if (ambiance.current == null) {
    ambiance.current = createAmbiance();
  }

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);

  // Clean up audio on unmount
  useEffect(() => {
    const a = ambiance.current;
    return () => a && a.dispose();
  }, []);

  const chooseAmb = (id) => {
    const next = amb === id ? null : id;
    setAmb(next);
    if (!next || muted) ambiance.current.stop();
    else {
      ambiance.current.setVolume(volume);
      ambiance.current.play(next);
    }
  };

  const onVolume = (v) => {
    setVolume(v);
    ambiance.current.setVolume(v);
  };

  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    if (m) ambiance.current.stop();
    else if (amb) {
      ambiance.current.setVolume(volume);
      ambiance.current.play(amb);
    }
  };

  const savePlaylist = (val) => {
    setPlaylist(val);
    localStorage.setItem(PLAYLIST_KEY, val);
  };

  const mmss = () => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const pad = (n) => String(n).padStart(2, '0');
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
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

  const embed = toEmbedUrl(playlist);

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Reading timer" className="fixed inset-0 z-[100] flex flex-col items-center overflow-y-auto pt-[env(safe-area-inset-top)]"
      style={{ background: 'radial-gradient(ellipse at top, #7A3A14, #2A1608 70%)' }}
    >
      <button
        onClick={onClose}
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 p-2.5 text-white/70 hover:text-white transition-colors"
        aria-label="Close timer"
      >
        <X size={26} />
      </button>

      <div className="w-full max-w-md px-6 py-10 flex flex-col items-center text-center gap-6">
        <div>
          <p className="text-amber-200/70 text-sm uppercase tracking-widest mb-1">Reading</p>
          <h2 className="font-display font-bold text-2xl text-amber-50 leading-snug">{book.title}</h2>
        </div>

        {/* Timer dial */}
        <div className="w-56 h-56 rounded-full border-4 border-amber-200/20 flex items-center justify-center bg-black/20 shadow-2xl">
          <span className="font-display font-bold text-5xl text-amber-50 tabular-nums">{mmss()}</span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => change(running ? pause(timer) : start(timer))}
            className="bg-amber-100 text-[#7A3A14] font-bold px-8 py-3 rounded-full flex items-center gap-2 hover:bg-white transition-colors shadow-lg"
          >
            {running ? <Pause size={20} /> : <Play size={20} />} {running ? 'Pause' : seconds ? 'Carry on' : 'Start'}
          </button>
          <button
            onClick={() => { change({ banked: 0, startedAt: null }); setMinutes(null); }}
            className="text-amber-100/80 hover:text-white p-3 rounded-full hover:bg-white/10 transition-colors"
            aria-label="Reset"
          >
            <RotateCcw size={20} />
          </button>
        </div>

        {/* Finish */}
        <form onSubmit={finish} className="w-full text-left">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-amber-100/90">
              Page you stopped on
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max={book.totalPages || undefined}
                value={page}
                onChange={(e) => setPage(e.target.value)}
                placeholder={`Was ${book.currentPage || 0}`}
                className="mt-1 w-full bg-white/10 text-amber-50 placeholder:text-amber-100/60 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
            </label>
            <label className="text-sm text-amber-100/90">
              Minutes
              <input
                type="number"
                inputMode="numeric"
                min="1"
                value={minutes ?? (seconds ? measured : '')}
                onChange={(e) => setMinutes(e.target.value)}
                className="mt-1 w-full bg-white/10 text-amber-50 rounded-xl px-3 py-3 text-base focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
            </label>
          </div>
          <button type="submit" disabled={busy || (seconds === 0 && !minutes)} className="mt-3 w-full bg-amber-100 text-[#7A3A14] disabled:opacity-40 font-bold px-5 py-3 rounded-full flex items-center justify-center gap-2 hover:bg-white transition-colors">
            <Check size={18} /> Save this sitting
          </button>
          <p className="text-amber-100/80 text-sm mt-3 text-center">{running ? 'You can lock your phone or close this. It keeps time.' : 'Your time counts toward your stats and streak.'}</p>
        </form>

        {/* Ambiance */}
        <div className="w-full bg-black/20 rounded-2xl p-4 border border-amber-200/10">
          <div className="flex items-center justify-between mb-3">
            <span className="text-amber-100/80 text-sm font-semibold">Ambiance</span>
            <button onClick={toggleMute} className="text-amber-100/80 hover:text-white" aria-label="Mute">
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 justify-center mb-3">
            {AMBIANCES.map((a) => (
              <button
                key={a.id}
                onClick={() => chooseAmb(a.id)}
                className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                  amb === a.id && !muted
                    ? 'bg-amber-100 text-[#7A3A14] font-semibold'
                    : 'bg-white/10 text-amber-50 hover:bg-white/20'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={(e) => onVolume(parseFloat(e.target.value))}
            className="w-full accent-amber-300"
            aria-label="Ambiance volume"
          />
        </div>

        {/* Music embed */}
        <div className="w-full bg-black/20 rounded-2xl p-4 border border-amber-200/10">
          <div className="flex items-center gap-2 mb-3 text-amber-100/80 text-sm font-semibold">
            <Music size={16} /> Music (optional)
          </div>
          <input
            value={playlist}
            onChange={(e) => savePlaylist(e.target.value)}
            placeholder="Paste a Spotify or YouTube link…"
            className="w-full bg-white/10 text-amber-50 placeholder:text-amber-100/40 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-300 mb-3"
          />
          {embed && (
            <iframe
              title="playlist"
              src={embed.url}
              className="w-full rounded-xl"
              height={embed.kind === 'spotify' ? 152 : 180}
              frameBorder="0"
              allow="autoplay; encrypted-media; clipboard-write; picture-in-picture"
            />
          )}
        </div>

      </div>
    </div>
  );
}
