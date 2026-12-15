import { useState, useRef, useEffect } from 'react';
import { Download, Upload, Loader2, Trash2, Send, Undo2 } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { useToast } from '../ui/ToastProvider';
import { library } from '../../lib/library';
import { exportLibrary, canShareFiles } from '../../lib/libraryFile';
import { fmtDate } from '../../lib/format';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import InstallHint from './InstallHint';

const plural = (n) => `${n} book${n === 1 ? '' : 's'}`;

/** Back up the library, move it between devices, or erase it. */
export default function YourData({ books, onImport, onUndoImport, onErase }) {
  const { profile } = useProfile();
  const toast = useToast();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [confirmErase, setConfirmErase] = useState(false);
  const [lastBackup, setLastBackup] = useState(null);

  useEffect(() => {
    library.lastBackupAt().then(setLastBackup, () => {});
  }, []);

  const save = async (share) => {
    try {
      if (!(await exportLibrary(books, profile, { share }))) return; // cancelled
      await library.markBackedUp();
      setLastBackup(new Date().toISOString());
    } catch (err) {
      toast.error(err.message || 'Could not save the file.');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked again
    if (!file) return;
    setImporting(true);
    try {
      const { added, updated } = await onImport(await file.text());
      setCanUndo(added + updated > 0);
      toast.success(added + updated ? `${plural(added)} added, ${updated} updated.` : 'This device already has everything in that file.', 8000);
    } catch (err) {
      toast.error(err.message || 'Could not read that file.');
    } finally {
      setImporting(false);
    }
  };

  const undo = async () => {
    try {
      await onUndoImport();
      setCanUndo(false);
      toast.success('Your library is back to how it was.');
    } catch (err) {
      toast.error(err.message || 'Could not undo.');
    }
  };

  return (
    <section className="mt-6 pt-5 border-t border-stone-100" aria-labelledby="your-data">
      <h4 id="your-data" className="text-sm font-semibold text-stone-500 uppercase tracking-wider mb-1">Your library</h4>
      <p className="text-sm text-stone-600 mb-3">
        Everything is kept on this device only. Save a copy now and then, so a lost phone or cleared browser can’t take your books with it.
      </p>
      <InstallHint className="mb-3" />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="soft" onClick={() => save(false)} disabled={!books.length}>
          <Download size={15} /> Save a backup
        </Button>
        {canShareFiles() && (
          <Button size="sm" variant="soft" onClick={() => save(true)} disabled={!books.length}>
            <Send size={15} /> Send to another device
          </Button>
        )}
        <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={importing}>
          {importing ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} Open a library file
        </Button>
        {canUndo && (
          <Button size="sm" variant="ghost" onClick={undo}><Undo2 size={15} /> Undo</Button>
        )}
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" aria-label="BookNook library file" />
      </div>
      <p className="text-xs text-stone-500 mt-2">
        {lastBackup ? `Last saved ${fmtDate(lastBackup)}. ` : 'No backup saved yet. '}
        Opening a file adds to this library and never removes books. If a book changed on both devices, the newest version is used, and
        reading sessions, journal entries and quotes from both are kept.
      </p>

      <button onClick={() => setConfirmErase(true)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-stone-500 hover:text-status-dnf">
        <Trash2 size={14} /> Erase everything on this device
      </button>
      <ConfirmDialog
        open={confirmErase}
        danger
        title="Erase everything?"
        message={`This permanently deletes ${books.length ? `all ${plural(books.length)} and their notes` : 'your library'} from this device. ${lastBackup ? `Your last backup was ${fmtDate(lastBackup)}.` : 'You haven’t saved a backup.'}`}
        confirmLabel="Erase"
        onCancel={() => setConfirmErase(false)}
        onConfirm={onErase}
      />
    </section>
  );
}
