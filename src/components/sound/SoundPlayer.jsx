import { useEffect, useRef, useState } from 'react';
import { Music4, Square } from 'lucide-react';
import SoundPicker from './SoundPicker';
import { AMBIANCES } from '../../lib/ambiance';
import { sound, useSound } from '../../lib/sound';

/** The sound button in the bar. It opens over the page without stopping the reader using it. */
export default function SoundPlayer({ className = '' }) {
  const { current } = useSound();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const button = useRef(null);
  const playing = AMBIANCES.find((a) => a.id === current)?.label;

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    // On a phone the panel is as wide as the bar, so it's placed against the bar itself.
    <div className="md:relative" ref={ref}>
      <button
        ref={button}
        onClick={() => setOpen(!open)}
        aria-label={playing ? `Sounds, ${playing} is playing` : 'Sounds to read to'}
        aria-expanded={open}
        className={`${className} ${current ? 'bg-cream !text-[#2b2620]' : ''}`}
      >
        <Music4 size={19} className={current ? 'animate-pulse' : ''} />
      </button>
      {open && (
        <section aria-label="Sounds to read to" className="absolute z-50 top-full mt-2 inset-x-3 md:left-auto md:right-0 md:w-[26rem] max-h-[calc(100dvh-10rem)] overflow-y-auto rounded-3xl border border-stone-200 bg-paper text-ink shadow-2xl p-5 animate-in fade-in">
          <div className="flex items-center justify-between min-h-11 mb-3">
            <h2 className="font-display font-semibold text-2xl text-ink">Sounds to read to</h2>
            {current && (
              <button onClick={sound.stop} className="inline-flex items-center gap-1.5 min-h-11 px-2 -mr-2 font-semibold text-brand-700 hover:underline underline-offset-4"><Square size={13} className="fill-current" /> Stop</button>
            )}
          </div>
          <SoundPicker />
        </section>
      )}
    </div>
  );
}
