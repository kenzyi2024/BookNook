import { useEffect, useState } from 'react';
import { Share, Download } from 'lucide-react';
import Button from '../ui/Button';

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 && !/Android/.test(navigator.userAgent)); // iPads say they're Macs

// Chrome offers the install prompt once, early — keep it until it's needed.
let savedPrompt = null;
const waiting = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    savedPrompt = e;
    waiting.forEach((fn) => fn(e));
  });
}

/**
 * How to put BookNook on the home screen. This matters on iPhone and iPad:
 * Safari can erase a website's data after a week without a visit. The installed
 * app keeps its own separate library there, so a new reader should install it
 * first, and one who `hasBooks` has to bring a copy of them along.
 */
export default function InstallHint({ hasBooks = false, className = '' }) {
  const [prompt, setPrompt] = useState(savedPrompt);
  const [installed, setInstalled] = useState(isInstalled);

  useEffect(() => {
    waiting.add(setPrompt);
    return () => { waiting.delete(setPrompt); };
  }, []);

  if (installed) return null;
  if (isIos()) {
    const tap = <>Tap <Share size={16} className="inline -mt-1" aria-label="the Share button" /> in Safari, then <b className="font-semibold">Add to Home Screen</b>.</>;
    return (
      <div className={`rounded-2xl bg-brand-50 border border-brand-200 p-4 text-ink ${className}`}>
        {hasBooks ? (
          <>
            <p className="font-semibold">Move in to your Home Screen</p>
            <p className="mt-1 text-stone-700">Safari can clear a website’s data after a week without a visit. The Home Screen app is safer, but it starts with an empty shelf, so bring your books along:</p>
            <ol className="mt-2 space-y-1 list-decimal pl-5 text-stone-700">
              <li>Save a copy of your library below.</li>
              <li>{tap}</li>
              <li>Open BookNook from there and choose <b className="font-semibold">I have a library from another device</b>.</li>
            </ol>
          </>
        ) : (
          <>
            <p className="font-semibold">On an iPhone or iPad, start from your Home Screen</p>
            <p className="mt-1 text-stone-700">{tap} Open BookNook from there before adding books, because Safari can clear a website’s data after a week without a visit.</p>
          </>
        )}
      </div>
    );
  }
  if (!prompt) return null;
  const install = async () => {
    prompt.prompt();
    const { outcome } = await prompt.userChoice;
    savedPrompt = null;
    setPrompt(null);
    if (outcome === 'accepted') setInstalled(true);
  };
  return (
    <div className={className}>
      <Button variant="soft" className="py-2.5" onClick={install}><Download size={16} /> Install BookNook on this device</Button>
    </div>
  );
}
