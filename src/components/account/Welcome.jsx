import { useRef, useState } from 'react';
import { ArrowRight, Upload, Loader2 } from 'lucide-react';
import LandingPage from './LandingPage';
import InstallHint from './InstallHint';
import Button from '../ui/Button';
import { useProfile } from '../../context/ProfileContext';
import { protectStorage } from '../../lib/library';

/** First visit: start a shelf, or bring one over from another device. */
export default function Welcome({ onImport }) {
  const { updateProfile } = useProfile();
  const fileRef = useRef(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const attempt = async (work) => {
    setBusy(true);
    setError('');
    try {
      protectStorage();
      await work();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };
  const start = (e) => {
    e.preventDefault();
    attempt(() => updateProfile({ name: name.trim(), started: true }));
  };
  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) attempt(async () => { await onImport(await file.text()); });
  };

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      <div className="lg:w-1/2 flex items-center justify-center pt-14 pb-8 lg:py-0 lg:min-h-screen">
        <LandingPage />
      </div>
      <div className="lg:w-1/2 flex flex-col items-center justify-center px-4 pb-10 lg:min-h-screen">
        <main className="w-full max-w-md bg-surface border border-stone-200/70 rounded-3xl shadow-sm p-6 sm:p-8">
          <h1 className="font-display font-bold text-3xl text-ink mb-2">Make yourself at home</h1>
          <p className="text-stone-600 mb-5">
            No account and no password. Your books and notes stay on this device, where only you can see them.
          </p>
          <InstallHint className="mb-5" />
          <form onSubmit={start}>
            <label htmlFor="reader-name" className="block text-sm font-semibold text-stone-600 mb-1">What should we call you? (optional)</label>
            <input
              id="reader-name"
              value={name}
              maxLength={80}
              onChange={(e) => setName(e.target.value)}
              autoComplete="given-name"
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
            <Button type="submit" size="lg" disabled={busy} className="w-full mt-4">
              {busy ? <Loader2 size={18} className="animate-spin" /> : <>Start my shelf <ArrowRight size={18} /></>}
            </Button>
          </form>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="w-full mt-3 py-2.5 inline-flex items-center justify-center gap-2 text-sm font-semibold text-stone-600 hover:text-brand-600"
          >
            <Upload size={15} /> I have a library from another device
          </button>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" aria-label="BookNook library file" />
          {error && <p role="alert" className="text-sm text-status-dnf mt-2 text-center">{error}</p>}
        </main>
        <footer className="pt-6 text-center text-xs text-stone-500">
          <a href="/privacy" className="hover:text-ink">Privacy</a>
          <span className="mx-2" aria-hidden="true">·</span>
          <a href="/terms" className="hover:text-ink">Terms</a>
        </footer>
      </div>
    </div>
  );
}
