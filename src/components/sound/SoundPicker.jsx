import { useId, useState } from 'react';
import { Volume2 } from 'lucide-react';
import Chip from '../ui/Chip';
import Choice from '../ui/Choice';
import WindowView from '../home/WindowView';
import { AMBIANCES } from '../../lib/ambiance';
import { canSetVolume, sound, useSound } from '../../lib/sound';

const PLACES = ['rain', 'ocean', 'fire', 'cafe', 'forest'];
const NAMES = Object.fromEntries(AMBIANCES.map((a) => [a.id, a.label]));

/**
 * Sounds to read to: places, seen through a window, and steady noise. Tap again
 * to stop. The nook has its own choice of places, so it leaves them out here.
 */
export default function SoundPicker({ places = true }) {
  const { current, volume, minutes } = useSound();
  const [adjustable] = useState(canSetVolume);
  return (
    <div className="space-y-5">
      {places && (
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {PLACES.map((id) => <Place key={id} id={id} on={current === id} />)}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {AMBIANCES.filter((a) => !PLACES.includes(a.id)).map((a) => (
          <Chip key={a.id} active={current === a.id} aria-pressed={current === a.id} className="min-h-11" onClick={() => sound.toggle(a.id)}>{a.label}</Chip>
        ))}
      </div>
      {adjustable ? (
        <label className="flex items-center gap-3 text-stone-600">
          <Volume2 size={18} className="shrink-0" aria-hidden="true" />
          <span className="sr-only">Volume</span>
          <input type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => sound.setVolume(parseFloat(e.target.value))} className="w-full h-8 accent-brand-500" />
        </label>
      ) : (
        <p className="text-sm text-stone-600">Use your phone’s volume buttons to make it louder or softer.</p>
      )}
      <Choice label="Stop by itself" options={[[0, 'Never'], [30, '30 min'], [60, '1 hour']]} value={minutes} onChange={sound.setMinutes} />
    </div>
  );
}

function Place({ id, on }) {
  const svg = useId().replace(/\W/g, '');
  return (
    <button type="button" aria-pressed={on} onClick={() => sound.toggle(id)} className="group min-w-0 text-center">
      <svg viewBox="432 28 128 170" aria-hidden="true" className={`block w-full rounded-t-full ${on ? 'outline-3 outline-offset-2 outline-brand-500' : ''}`}>
        <WindowView id={svg} view={id} time={id === 'cafe' ? 'evening' : 'day'} />
        <path d={`M440 190V92a56 56 0 0 1 112 0v98z${id === 'fire' ? '' : 'M496 36v154M440 122h112'}`} fill="none" stroke={on ? 'var(--color-brand-500)' : 'var(--color-brand-300)'} strokeWidth="7" strokeLinejoin="round" />
      </svg>
      <span className={`block mt-1.5 text-xs sm:text-sm leading-tight ${on ? 'font-semibold text-ink' : 'text-stone-700 group-hover:text-ink'}`}>{NAMES[id]}</span>
    </button>
  );
}
