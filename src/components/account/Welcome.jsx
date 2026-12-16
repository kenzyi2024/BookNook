import { useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import InstallHint from './InstallHint';
import NookScene from '../home/NookScene';
import Button from '../ui/Button';
import { ColorChoice } from '../ui/Choice';
import { useProfile } from '../../context/ProfileContext';
import { useTheme } from '../../context/ThemeContext';
import { protectStorage } from '../../lib/library';
import { timeOfDay } from '../../lib/format';
import logoImg from '../../assets/logo.png';

/** First visit: the reader's own nook, ready to move in to, or to fill from another device. */
export default function Welcome({ onImport }) {
  const { updateProfile } = useProfile();
  const { theme, setTheme } = useTheme();
  const fileRef = useRef(null);
  const [time] = useState(() => timeOfDay(new Date().getHours()));
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(''); // '' | 'start' | 'file'
  const [error, setError] = useState('');

  const attempt = async (what, work) => {
    setBusy(what);
    setError('');
    try {
      protectStorage();
      await work();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setBusy('');
    }
  };
  const start = (e) => {
    e.preventDefault();
    attempt('start', () => updateProfile({ name: name.trim(), theme, started: true }));
  };
  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) attempt('file', async () => { await onImport(await file.text()); });
  };

  return (
    <div className="min-h-dvh bg-paper text-ink pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-4 sm:py-8">
        <img src={logoImg} alt="BookNook" className="h-14 sm:h-20 w-auto -ml-1 -my-1.5" />
        <div className="mt-3 sm:mt-5"><NookScene finished={[]} time={time} /></div>

        <main className="mt-7 sm:mt-10 grid gap-x-16 gap-y-7 md:grid-cols-2">
          <div>
            <h1 className="font-display font-semibold text-[2.1rem] sm:text-5xl leading-[1.08] tracking-tight text-balance">Make yourself at home</h1>
            <p className="mt-3 text-lg text-stone-700 max-w-prose text-pretty">
              A quiet place to keep the books you read, the lines you love and what you thought of them.
            </p>
            <p className="mt-3 text-stone-700 max-w-prose text-pretty">
              There’s no account and no password. Your books and notes stay on this device, where only you can see them.
            </p>
          </div>

          <div>
            <InstallHint className="mb-6" />
            <form onSubmit={start} className="space-y-5">
              <div>
                <label htmlFor="reader-name" className="block text-sm font-semibold mb-1.5">What should we call you? <span className="font-normal text-stone-600">You can skip this.</span></label>
                <input
                  id="reader-name"
                  value={name}
                  maxLength={80}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="given-name"
                  className="w-full bg-surface border border-stone-300 rounded-xl px-4 py-3 text-base text-ink focus:outline-none focus:ring-2 focus:ring-brand-400"
                />
              </div>
              <ColorChoice label="Pick a color for your nook" value={theme} onChange={setTheme} />
              <Button type="submit" size="lg" disabled={Boolean(busy)} className="w-full">
                {busy === 'start' && <Loader2 size={18} className="animate-spin" />} Start my shelf
              </Button>
            </form>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={Boolean(busy)}
              className="mt-2 w-full min-h-11 inline-flex items-center justify-center gap-2 font-semibold text-brand-700 hover:underline underline-offset-4 disabled:opacity-60"
            >
              {busy === 'file' && <Loader2 size={16} className="animate-spin" />} I have a library from another device
            </button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" aria-label="BookNook library file" />
            {error && <p role="alert" className="mt-2 text-status-dnf text-center">{error}</p>}
          </div>
        </main>
        <footer className="mt-10 flex gap-5 text-sm text-stone-600">
          <a href="/privacy" className="py-2 hover:text-ink hover:underline underline-offset-4">Privacy</a>
          <a href="/terms" className="py-2 hover:text-ink hover:underline underline-offset-4">Terms</a>
        </footer>
      </div>
    </div>
  );
}
