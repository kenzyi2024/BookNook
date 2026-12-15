import { useEffect, useState } from 'react';
import { Share, Download } from 'lucide-react';
import Button from '../ui/Button';

const isInstalled = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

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
 * Safari can erase a website's data after a week without a visit, and the
 * installed app keeps its own separate library, so it should come first.
 */
export default function InstallHint({ className = '' }) {
  const [prompt, setPrompt] = useState(savedPrompt);
  const [installed, setInstalled] = useState(isInstalled);

  useEffect(() => {
    waiting.add(setPrompt);
    return () => { waiting.delete(setPrompt); };
  }, []);

  if (installed) return null;
  if (isIos()) {
    return (
      <div className={`rounded-2xl bg-brand-50 border border-brand-100 p-4 text-left text-sm text-brand-900 ${className}`}>
        <p className="font-semibold">Add BookNook to your Home Screen first</p>
        <p className="mt-1 leading-relaxed">
          Tap <Share size={14} className="inline -mt-1" aria-label="the Share button" />, then <strong>Add to Home Screen</strong>, and open
          it from there. Safari can clear books kept in a browser tab if you don’t visit for a week.
        </p>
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
      <Button variant="soft" onClick={install}><Download size={16} /> Install BookNook</Button>
    </div>
  );
}
