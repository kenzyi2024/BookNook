import { useState } from 'react';
import { Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { useUndo, insertAt } from '../../hooks/useUndo';
import { useToast } from '../ui/ToastProvider';
import { renderMarkdown } from '../../lib/markdown';
import { extractMotifs, newMotif, newSighting } from '../../lib/motifs';
import Section from '../ui/Section';
import Button from '../ui/Button';

const field = 'bg-surface border border-stone-300 rounded-xl px-3 py-2.5 text-ink placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-brand-400';

/**
 * Motifs to follow through the book: add your own or take them from the themes
 * above, note where each turns up, and have the AI weave the notes together.
 */
export default function MotifTracker({ book, onUpdate }) {
  const api = useApi();
  const toast = useToast();
  const remove = useUndo(book, onUpdate);
  const motifs = book.motifs || [];
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  const tracked = new Set(motifs.map((m) => m.name.toLowerCase()));
  const suggested = extractMotifs(book.aiAnalysis || '').filter((m) => !tracked.has(m.toLowerCase()));
  const seen = motifs.some((m) => m.sightings.length);
  const patch = (id, change) => onUpdate({ motifs: motifs.map((m) => (m.id === id ? change(m) : m)) });

  const add = async (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    if (tracked.has(clean.toLowerCase())) { toast.error('You’re already following that one.'); return; }
    if ((await onUpdate({ motifs: [...motifs, newMotif(clean)] })) !== false) setName('');
  };

  const weave = async () => {
    setBusy(true);
    try {
      const notes = motifs
        .map((m) => `- ${m.name}: ${m.sightings.map((s) => `${s.page ? `p.${s.page} ` : ''}${s.note}`.trim()).join('; ') || '(noticed, no note)'}`)
        .join('\n');
      const reach = book.status === 'read' ? 'They have finished the book.' : `They are on page ${book.currentPage || 0} and have not finished, so reveal nothing beyond it.`;
      const text = await api.generateAI(
        `For "${book.title}" by ${book.author}, a reader tracked these motifs and where they noticed them:\n${notes}\n\n${reach} ` +
        'Weave the reader’s own observations into a short, thoughtful synthesis (2 or 3 short paragraphs) about how these motifs work together. ' +
        'Ground it in their notes. Plain prose, warm but insightful.'
      );
      await onUpdate({ motifSynthesis: text });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title="Motifs you’re following" lead={motifs.length ? undefined : 'Pick something that keeps turning up, like water or mirrors, and note each time you spot it.'}>
      {motifs.length > 0 && (
        <ul className="mb-5">
          {motifs.map((m, i) => (
            <Motif
              key={m.id}
              motif={m}
              onSpot={(page, note) => patch(m.id, (x) => ({ ...x, sightings: [...x.sightings, newSighting(page, note)] }))}
              onForget={(s) => patch(m.id, (x) => ({ ...x, sightings: x.sightings.filter((y) => y !== s) }))}
              onRemove={() => remove(`Stopped following ${m.name}.`, { motifs: motifs.filter((x) => x !== m) }, (b) => ({ motifs: insertAt(b.motifs, i, m) }))}
            />
          ))}
        </ul>
      )}
      <form onSubmit={add} className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={200} aria-label="Motif to follow" placeholder="Something to watch for" className={`${field} flex-1 min-w-0`} />
        <Button type="submit" variant="secondary" pill={false} disabled={!name.trim()}>Follow</Button>
      </form>
      {suggested.length > 0 && (
        <Button variant="ghost" size="sm" className="mt-3 -ml-3 text-left" onClick={() => onUpdate({ motifs: [...motifs, ...suggested.map(newMotif)] })}>
          Follow {suggested.slice(0, 3).join(', ')}{suggested.length > 3 ? ` and ${suggested.length - 3} more` : ''} from the themes above
        </Button>
      )}
      {seen && (
        <div className="mt-6">
          {book.motifSynthesis && <div className="md-content text-ink text-[17px] leading-relaxed max-w-prose mb-4" dangerouslySetInnerHTML={{ __html: renderMarkdown(book.motifSynthesis) }} />}
          <Button variant="soft" onClick={weave} disabled={busy}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {busy ? 'Writing' : book.motifSynthesis ? 'Weave them again' : 'Weave my notes together'}
          </Button>
        </div>
      )}
    </Section>
  );
}

function Motif({ motif, onSpot, onForget, onRemove }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState('');
  const [note, setNote] = useState('');
  const save = async (e) => {
    e.preventDefault();
    if (!note.trim() && !page.trim()) return;
    if ((await onSpot(page, note)) === false) return;
    setPage('');
    setNote('');
    setOpen(false);
  };
  return (
    <li className="py-3 border-b border-stone-200">
      <div className="flex items-center gap-2">
        <span className="flex-1 min-w-0 font-semibold text-ink break-words">{motif.name}</span>
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="shrink-0 py-2 px-1 text-sm font-semibold text-brand-700">Spotted it</button>
        <button onClick={onRemove} aria-label={`Stop following ${motif.name}`} className="shrink-0 p-2.5 -mr-2.5 text-stone-500 hover:text-status-dnf"><Trash2 size={15} /></button>
      </div>
      {open && (
        <form onSubmit={save} className="flex flex-wrap gap-2 mt-1 mb-2">
          <input type="number" inputMode="numeric" min="0" value={page} onChange={(e) => setPage(e.target.value)} placeholder="Page" aria-label="Page" className={`${field} w-24`} />
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={5000} placeholder="What did you notice?" aria-label="What did you notice?" className={`${field} flex-1 min-w-40`} />
          <Button type="submit" pill={false}>Save</Button>
        </form>
      )}
      {motif.sightings.length > 0 && (
        <ul>
          {motif.sightings.map((s) => (
            <li key={s.id} className="flex items-start gap-4 text-stone-700">
              <span className="shrink-0 w-14 pt-1.5 text-sm text-stone-600 tabular-nums">{s.page ? `p. ${s.page}` : ''}</span>
              <span className="flex-1 min-w-0 pt-1 break-words">{s.note || 'Noticed'}</span>
              <button onClick={() => onForget(s)} aria-label="Remove this sighting" className="shrink-0 p-2.5 -mr-2.5 text-stone-500 hover:text-status-dnf"><X size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
