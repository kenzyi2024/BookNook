import { useEffect, useState } from 'react';
import { Archive } from 'lucide-react';
import { library } from '../../lib/library';

const DAY = 86400000;
const SNOOZE = 'booknook_backup_snooze';

/** A quiet monthly nudge to save a copy, since this device holds the only one. */
export default function BackupReminder({ books, onOpen }) {
  const [due, setDue] = useState(false);
  const enough = books.filter((b) => !b.demo).length >= 5;

  useEffect(() => {
    if (!enough) return;
    let snoozed = 0;
    try {
      snoozed = Number(localStorage.getItem(SNOOZE)) || 0;
    } catch {
      /* ignore */
    }
    library.lastBackupAt().then((at) => {
      const month = Date.now() - 30 * DAY;
      setDue((!at || Date.parse(at) < month) && snoozed < month);
    }, () => {});
  }, [enough]);

  if (!due || !enough) return null;
  const dismiss = () => {
    try {
      localStorage.setItem(SNOOZE, String(Date.now()));
    } catch {
      /* ignore */
    }
    setDue(false);
  };
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-stone-200 bg-surface px-4 py-3 text-sm">
      <Archive size={18} className="text-brand-500 shrink-0" />
      <p className="flex-1 min-w-48 text-stone-600">Your books live only on this device. Save a copy so you can’t lose them.</p>
      <button onClick={() => { dismiss(); onOpen(); }} className="font-semibold text-brand-700 hover:underline">Save a backup</button>
      <button onClick={dismiss} className="font-semibold text-stone-500 hover:text-ink">Later</button>
    </div>
  );
}
