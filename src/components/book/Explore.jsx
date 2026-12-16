import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { renderMarkdown } from '../../lib/markdown';
import Section from '../ui/Section';
import Button from '../ui/Button';
import MotifTracker from './MotifTracker';
import WhosWho from './WhosWho';

/** The Explore tab: a recap, themes and motifs to follow, and who's who. */
export default function Explore({ book, onUpdate }) {
  const page = book.currentPage || 0;
  const partway = book.status !== 'read' && page > 0;
  const stale = book.smartRecap && book.recapPage !== page;

  return (
    <div className="space-y-12 max-w-3xl">
      {(partway || book.smartRecap) && (
        <AiNote
          title="The story so far"
          lead={book.smartRecap ? `Written when you were on page ${book.recapPage || 0}.` : 'A reminder of what’s happened, with nothing past your page.'}
          text={book.smartRecap}
          label={!partway ? '' : !book.smartRecap ? `Catch me up to page ${page}` : stale ? `Update to page ${page}` : ''}
          prompt={`Give me a spoiler-safe recap of "${book.title}" by ${book.author}. I am currently on page ${page} of ${book.totalPages}. Summarize ONLY what has happened up to roughly my current page so I can jump back in. Do NOT reveal anything that happens after this point. Keep it to 2-3 short paragraphs.`}
          onText={(text) => onUpdate({ smartRecap: text, recapPage: page })}
        />
      )}
      <AiNote
        title="Themes to watch for"
        lead={book.aiAnalysis ? undefined : 'What this book keeps coming back to, without major spoilers.'}
        text={book.aiAnalysis}
        label={book.aiAnalysis ? '' : 'Show me the themes'}
        prompt={`Create a concise literary "analysis kit" for "${book.title}" by ${book.author}. Include: (1) 3-4 major themes, (2) key motifs and symbols to watch for, and (3) one thought-provoking question to keep in mind while reading. Use **bold** headers. Avoid major plot spoilers.`}
        onText={(text) => onUpdate({ aiAnalysis: text })}
      />
      <MotifTracker book={book} onUpdate={onUpdate} />
      <WhosWho book={book} onUpdate={onUpdate} />
      {book.seminarChat?.length > 0 && (
        <Section title="An earlier conversation" lead="New conversations happen in your Companion. This one is kept here.">
          <details>
            <summary className="cursor-pointer py-2 font-semibold text-brand-700">Read it again</summary>
            <ol className="space-y-4 mt-3">
              {book.seminarChat.map((m, i) => (
                <li key={i}>
                  <span className="text-sm text-stone-600">{m.role === 'user' ? 'You' : 'Companion'}</span>
                  <p className="text-ink whitespace-pre-wrap">{m.content}</p>
                </li>
              ))}
            </ol>
          </details>
        </Section>
      )}
    </div>
  );
}

/** A piece the AI writes on request and the book then keeps. */
function AiNote({ title, lead, text, label, prompt, onText }) {
  const api = useApi();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const keep = useRef(onText);
  useEffect(() => { keep.current = onText; }, [onText]);

  const write = async () => {
    const save = keep.current; // the page this was asked about, even if they log more meanwhile
    setBusy(true);
    setError('');
    try {
      await save(await api.generateAI(prompt));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section title={title} lead={lead}>
      {text && <div className="md-content text-ink text-[17px] leading-relaxed max-w-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(text) }} />}
      {label && (
        <Button variant="soft" onClick={write} disabled={busy} className={text ? 'mt-4' : ''}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} {busy ? 'Writing' : label}
        </Button>
      )}
      {error && <p role="alert" className="text-sm text-status-dnf mt-2">{error}</p>}
    </Section>
  );
}
