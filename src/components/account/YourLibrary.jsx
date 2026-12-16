import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Send, Upload } from 'lucide-react';
import { useProfile } from '../../context/ProfileContext';
import { useToast } from '../ui/ToastProvider';
import { library } from '../../lib/library';
import { exportLibrary, canShareFiles } from '../../lib/libraryFile';
import { fmtDate } from '../../lib/format';
import Button from '../ui/Button';
import ConfirmDialog from '../ui/ConfirmDialog';
import Section from '../ui/Section';
import InstallHint from './InstallHint';

const plural = (n) => `${n} book${n === 1 ? '' : 's'}`;

/** Keep a copy of the library, move it between devices, or erase it. */
export default function YourLibrary({ books, onImport, onUndoImport, onErase }) {
  const { profile } = useProfile();
  const toast = useToast();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);

  useEffect(() => {
    library.lastBackupAt().then(setLastSaved, () => {});
  }, []);

  const save = async (share) => {
    try {
      if (!(await exportLibrary(books, profile, { share }))) return; // cancelled
      await library.markBackedUp();
      setLastSaved(new Date().toISOString());
    } catch (err) {
      toast.error(err.message || 'Couldn’t save the file.');
    }
  };

  const undo = async () => {
    try {
      await onUndoImport();
      toast.success('Your library is back to how it was.');
    } catch (err) {
      toast.error(err.message || 'Couldn’t undo that.');
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // let the same file be picked again
    if (!file) return;
    setImporting(true);
    try {
      const { added, updated } = await onImport(await file.text());
      if (added + updated) toast.success(`${plural(added)} added, ${updated} updated.`, 12000, { label: 'Undo', onClick: undo });
      else toast.success('This device already has everything in that file.', 8000);
    } catch (err) {
      toast.error(err.message || 'Couldn’t read that file.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <Section title="Your library" lead="Everything is kept on this device only. Save a copy now and then, so a lost phone or a cleared browser can’t take your books with it.">
        <InstallHint hasBooks={books.length > 0} className="mb-5" />
        <div className="flex flex-wrap gap-2">
          <Button className="py-2.5" onClick={() => save(false)} disabled={!books.length}><Download size={16} /> Save a copy</Button>
          {canShareFiles() && (
            <Button variant="soft" className="py-2.5" onClick={() => save(true)} disabled={!books.length}><Send size={16} /> Send to another device</Button>
          )}
        </div>
        <p className="mt-2 text-stone-600">{lastSaved ? `Last saved ${fmtDate(lastSaved)}.` : 'No copy saved yet.'}</p>

        <h3 className="mt-7 font-semibold text-ink">Bring in a library file</h3>
        <p className="mt-0.5 text-stone-600 max-w-prose">This adds to what’s here and never removes a book. If a book changed on both devices, the newest version is kept, along with the sittings, thoughts and quotes from both.</p>
        <Button variant="soft" className="mt-3 py-2.5" onClick={() => fileRef.current?.click()} disabled={importing}>
          {importing ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />} Open a file
        </Button>
        <input ref={fileRef} type="file" accept=".json,application/json" onChange={onFile} className="hidden" aria-label="BookNook library file" />
      </Section>

      <Section title="Start over" lead="Erase your books, notes, name, photo and settings from this device.">
        <Button variant="danger" className="-ml-4 py-2.5" onClick={() => setConfirming(true)}>Erase everything on this device</Button>
        <ConfirmDialog
          open={confirming}
          danger
          title="Erase everything?"
          message={`This permanently deletes ${books.length ? `all ${plural(books.length)} and everything you’ve written about them` : 'your library'} from this device. ${lastSaved ? `Your last copy was saved ${fmtDate(lastSaved)}, so anything newer will be gone.` : books.length ? 'You haven’t saved a copy, so there’s no getting them back.' : ''}`}
          confirmLabel="Erase"
          onCancel={() => setConfirming(false)}
          onConfirm={onErase}
        />
      </Section>
    </>
  );
}
