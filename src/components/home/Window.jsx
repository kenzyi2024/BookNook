import { useState } from 'react';
import { ChevronDown, CloudRain, Coffee, Flame, Mountain, Trees, Volume2, VolumeX, Waves } from 'lucide-react';
import SoundPicker from '../sound/SoundPicker';
import { sound, useSound } from '../../lib/sound';

const PLACES = [
  ['hills', 'Hills', Mountain],
  ['rain', 'Rain', CloudRain],
  ['ocean', 'Ocean', Waves],
  ['fire', 'Fireplace', Flame],
  ['cafe', 'Café', Coffee],
  ['forest', 'Forest', Trees],
];

/**
 * What's outside the nook's window. Each place but the hills has a sound, which
 * can be muted while the view stays.
 */
export default function Window() {
  const { view, current, muted } = useSound();
  const [more, setMore] = useState(false);
  const canPlay = current || view !== 'hills';
  return (
    <section aria-labelledby="outside" className="mt-4">
      <div className="flex items-center justify-between min-h-11 mb-2">
        <h2 id="outside" className="text-2xl">Outside the window</h2>
        {canPlay ? (
          <button onClick={sound.toggleMute} className="inline-flex items-center gap-2 min-h-11 pl-3">
            {current ? <><Volume2 size={20} /> Mute</> : <><VolumeX size={20} /> Play sound</>}
          </button>
        ) : muted ? <span className="text-stone-600 italic">Sound is off</span> : null}
      </div>
      <div role="group" aria-label="Outside the window" className="grid grid-cols-3 md:grid-cols-6 gap-2">
        {PLACES.map(([id, label, Icon]) => {
          const on = view === id;
          return (
            <button
              key={id}
              aria-pressed={on}
              onClick={() => sound.lookAt(id)}
              className={`flex items-center justify-center gap-1.5 min-h-12 rounded-[4px] transition-colors ${on ? 'bn-cloth text-cream' : 'shadow-[inset_0_0_0_1.5px_var(--color-stone-300)]'}`}
            >
              <Icon size={19} strokeWidth={1.75} className="shrink-0" /> {label}
            </button>
          );
        })}
      </div>
      <button onClick={() => setMore(!more)} aria-expanded={more} className="mt-1 inline-flex items-center gap-1.5 min-h-11 underline underline-offset-4 decoration-1">
        More sounds and volume <ChevronDown size={16} className={`transition-transform ${more ? 'rotate-180' : ''}`} />
      </button>
      {more && <div className="pt-2 pb-3 max-w-xl"><SoundPicker places={false} /></div>}
    </section>
  );
}
