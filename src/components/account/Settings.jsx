import { useEffect, useRef, useState } from 'react';
import { Loader2, User } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../ui/ToastProvider';
import { aiSetting, setAiSetting } from '../../lib/ai';
import { fileToDataUrl } from '../../lib/image';
import { readingStats } from '../../lib/stats';
import NookScene from '../home/NookScene';
import Button from '../ui/Button';
import Choice, { ColorChoice } from '../ui/Choice';
import Section from '../ui/Section';
import Sheet from '../ui/Sheet';
import Switch from '../ui/Switch';
import YourLibrary from './YourLibrary';

/**
 * The reader's name and photo, how the nook looks, what BookNook may do, and
 * their library file. Every change is saved as it's made. `at="library"` opens
 * on the library part.
 */
export default function Settings({ at, books, onClose, onToggleSample, sampleLoaded, sampleBusy, onImport, onUndoImport, onErase }) {
  const { updateProfile } = useProfile();
  const { theme, setTheme, dark, toggleDark, hideReflections, setHideReflections } = useTheme();
  const [ai, setAi] = useState(() => aiSetting() === 'on');
  const [finished] = useState(() => readingStats(books, new Date().getFullYear()).finished);
  const libraryRef = useRef(null);
  useEffect(() => { if (at === 'library') libraryRef.current?.scrollIntoView({ behavior: 'instant' }); }, [at]);

  const chooseTheme = (id) => {
    setTheme(id);
    updateProfile({ theme: id }).catch(() => {}); // it still applies on this device
  };

  return (
    <Sheet label="Settings" onClose={onClose}>
      <h1 className="font-display font-semibold text-3xl leading-tight pr-12 mb-6">Settings</h1>
      <div className="space-y-10 pb-4">
        <Section title="You"><You /></Section>

        <Section title="Your nook">
          <NookScene finished={finished} time={dark ? 'evening' : 'day'} />
          <div className="mt-5 flex flex-wrap gap-x-10 gap-y-5">
            <Choice label="Light" options={[[false, 'Daytime'], [true, 'Lamplight']]} value={dark} onChange={(on) => { if (on !== dark) toggleDark(); }} />
            <ColorChoice value={theme} onChange={chooseTheme} />
          </div>
        </Section>

        <Section title="Help and reminders">
          <div className="space-y-6">
            <Switch
              label="AI features"
              hint="When you use one, only the text it needs is sent to Google’s Gemini. Google may use it to improve its products, and people there may read it. When this is off, nothing is sent."
              on={ai}
              onChange={(on) => { setAiSetting(on); setAi(on); }}
            />
            <Switch
              label="Look-back questions"
              hint="Questions about books you’ve finished, in your nook and journal. When this is off, they still wait in each book’s notes."
              on={!hideReflections}
              onChange={(on) => setHideReflections(!on)}
            />
          </div>
        </Section>

        <div ref={libraryRef} className="space-y-10 border-t border-stone-300/70 pt-7 scroll-mt-2">
          <YourLibrary books={books} onImport={onImport} onUndoImport={onUndoImport} onErase={onErase} />
        </div>

        <Section title="Sample books" lead={sampleLoaded ? 'Your shelf has sample books on it. Removing them takes away only what was added.' : 'Fill the shelf with sample books, notes and decorations to see how everything works. You can remove them again.'}>
          <Button variant="soft" className="py-2.5" onClick={onToggleSample} disabled={sampleBusy}>
            {sampleBusy && <Loader2 size={16} className="animate-spin" />} {sampleLoaded ? 'Remove the sample books' : 'Add sample books'}
          </Button>
        </Section>

        <p className="flex gap-5 text-sm text-stone-600">
          <a href="/privacy" className="py-2 hover:text-ink hover:underline underline-offset-4">Privacy</a>
          <a href="/terms" className="py-2 hover:text-ink hover:underline underline-offset-4">Terms</a>
        </p>
      </div>
    </Sheet>
  );
}

function You() {
  const { profile, updateProfile } = useProfile();
  const toast = useToast();
  const fileRef = useRef(null);
  const [name, setName] = useState(profile.name);

  const save = async (changes) => {
    try {
      await updateProfile(changes);
    } catch (err) {
      toast.error(err.message || 'Couldn’t save that.');
    }
  };
  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      await save({ profilePicture: await fileToDataUrl(file, 256, 0.85) });
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="flex items-center gap-5">
      <span className="shrink-0 w-20 h-20 rounded-full overflow-hidden bg-brand-500 text-white grid place-items-center">
        {profile.profilePicture ? <img src={profile.profilePicture} alt="Your photo" className="w-full h-full object-cover" /> : <User size={32} aria-hidden="true" />}
      </span>
      <div className="min-w-0 flex-1 max-w-sm">
        <label htmlFor="your-name" className="block text-sm font-semibold text-ink mb-1.5">Your name</label>
        <input
          id="your-name"
          value={name}
          maxLength={80}
          autoComplete="given-name"
          onChange={(e) => { setName(e.target.value); save({ name: e.target.value.trim() }); }}
          className="w-full bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <div className="flex gap-5 mt-1 text-sm font-semibold">
          <button type="button" onClick={() => fileRef.current?.click()} className="py-2.5 text-brand-700 hover:underline underline-offset-4">{profile.profilePicture ? 'Change photo' : 'Add a photo'}</button>
          {profile.profilePicture && <button type="button" onClick={() => save({ profilePicture: '' })} className="py-2.5 text-stone-600 hover:text-ink hover:underline underline-offset-4">Remove it</button>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" onChange={onPhoto} className="hidden" aria-label="Your photo" />
      </div>
    </div>
  );
}
