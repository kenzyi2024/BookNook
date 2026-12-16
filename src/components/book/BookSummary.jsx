import { useState, useEffect, useRef } from 'react';
import { Sparkles, Pencil, Loader2, ChevronDown } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { renderMarkdown } from '../../lib/markdown';
import { isLongSummary } from '../../lib/summary';
import Button from '../ui/Button';
import Section from '../ui/Section';

const UNKNOWN = 'UNKNOWN';

/**
 * The book's spoiler-free summary, shown in its overview.
 *
 * Summaries come from the recommendation the book was added from, from an
 * on-request AI generation (never automatic), or from the reader. A long
 * summary is clamped with a "Read more" toggle. Nothing here overwrites an
 * existing summary except the reader's own explicit edit.
 */
export default function BookSummary({ book, onUpdate }) {
  const api = useApi();
  const summary = (book.summary || '').trim();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  // Latest saved summary, so a generation that finishes late never replaces one
  // the reader wrote in the meantime.
  const latest = useRef(summary);
  useEffect(() => { latest.current = summary; }, [summary]);

  const generate = async () => {
    setGenerating(true);
    setError('');
    try {
      const prompt =
        `Write a spoiler-free summary of the book "${book.title}" by ${book.author}, like a back-cover description: ` +
        'the premise, setting and main characters in 2 short paragraphs. Do not reveal anything past the opening chapters. ' +
        `If you don't know this specific book well enough to describe it accurately, reply with exactly: ${UNKNOWN}`;
      const text = (await api.generateAI(prompt)).trim();
      if (!text || text.toUpperCase().startsWith(UNKNOWN)) {
        setError('We couldn’t find a reliable summary for this book. You can write your own.');
        return;
      }
      if (latest.current) return; // a summary appeared meanwhile — keep it
      onUpdate({ summary: text });
    } catch (err) {
      setError(err.message || 'Couldn’t generate a summary. Try again.');
    } finally {
      setGenerating(false);
    }
  };

  const startEdit = () => {
    setDraft(summary);
    setEditing(true);
    setError('');
  };
  const saveEdit = () => {
    onUpdate({ summary: draft.trim() });
    setEditing(false);
  };

  const long = isLongSummary(summary);
  const bodyId = `summary-${book._id}`;

  return (
    <Section
      title="Summary"
      action={summary && !editing ? <Button variant="ghost" size="sm" onClick={startEdit}><Pencil size={13} /> Edit</Button> : null}
    >
      {editing ? (
        <div>
          <label htmlFor={`${bodyId}-edit`} className="sr-only">Summary</label>
          <textarea
            id={`${bodyId}-edit`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={6}
            maxLength={20000}
            placeholder="What's this book about? (Keep it spoiler-free.)"
            className="w-full bg-surface border border-stone-300 rounded-xl p-3 text-ink leading-relaxed focus:outline-none focus:ring-2 focus:ring-brand-400"
          />
          <div className="flex gap-2 mt-2">
            <Button size="sm" onClick={saveEdit}>Save summary</Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </div>
      ) : summary ? (
        <div>
          <div
            id={bodyId}
            className={`md-content text-[17px] text-ink leading-relaxed max-w-prose ${long && !expanded ? 'line-clamp-5' : ''}`}
            dangerouslySetInnerHTML={{ __html: renderMarkdown(summary) }}
          />
          {long && (
            <button
              onClick={() => setExpanded((x) => !x)}
              aria-expanded={expanded}
              aria-controls={bodyId}
              className="mt-1 py-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
            >
              {expanded ? 'Show less' : 'Read more'}
              <ChevronDown size={13} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      ) : (
        <div>
          <p className="text-stone-700">No summary yet.</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <Button size="sm" variant="soft" onClick={generate} disabled={generating}>
              {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {generating ? 'Writing' : 'Write one for me'}
            </Button>
            <Button size="sm" variant="ghost" onClick={startEdit} disabled={generating}>
              <Pencil size={14} /> I’ll write it
            </Button>
          </div>
        </div>
      )}

      {error && <p role="alert" className="text-sm text-status-dnf mt-2">{error}</p>}
    </Section>
  );
}
