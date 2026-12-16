import { useEffect, useMemo, useRef, useState } from 'react';
import Button from '../ui/Button';
import BookLoader from '../ui/BookLoader';
import { Source } from './Entries';
import { useApi } from '../../hooks/useApi';
import { useProfile } from '../../context/ProfileContext';
import { fmtDate } from '../../lib/format';
import { renderMarkdown } from '../../lib/markdown';
import { enoughForThreads, liveThreads, parseThreads, threadMaterial, threadsPrompt } from '../../lib/threads';

/** Ideas the reader keeps coming back to, found by the AI and shown in the reader's own words. */
export default function Threads({ books, onSelect, onAsk }) {
  const api = useApi();
  const { profile, updateProfile } = useProfile();
  const [state, setState] = useState({ busy: false, message: '' });
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const material = useMemo(() => threadMaterial(books), [books]);
  const threads = useMemo(() => liveThreads(profile.threads?.list, books), [profile.threads, books]);

  const look = async () => {
    setState({ busy: true, message: '' });
    try {
      const list = parseThreads(await api.generateAI(threadsPrompt(material)), material);
      if (list.length) await updateProfile({ threads: { at: new Date().toISOString(), list } });
      if (alive.current) setState({ busy: false, message: list.length ? '' : 'No clear thread this time. A few more entries may bring one out.' });
    } catch (err) {
      if (alive.current) setState({ busy: false, message: err.message });
    }
  };

  if (!enoughForThreads(material)) {
    return <p className="text-stone-600 max-w-prose">Once you’ve written a handful of thoughts or quotes about two or more books, you can look for the ideas that run through them here.</p>;
  }

  return (
    <div>
      {threads.length === 0 && !state.busy && (
        <p className="text-stone-600 max-w-prose mb-4">
          What do you keep coming back to, from one book to the next? The AI reads your thoughts and quotes and points out what they share. The words it shows you are always your own.
        </p>
      )}
      {state.busy ? (
        <div role="status" className="py-10"><BookLoader size="sm" label="Reading back through your journal" /></div>
      ) : (
        <div className="space-y-12">
          {threads.map((t) => (
            <section key={t.name}>
              <h2 className="font-display font-semibold text-2xl leading-tight text-ink text-balance">{t.name}</h2>
              {t.about && <p className="mt-2 text-ink max-w-prose">{t.about}</p>}
              <ol className="bn-thread mt-5 space-y-6">
                {t.entries.map((e) => (
                  <li key={`${e.book._id}-${e.kind}-${e.item.text}`}>
                    <div
                      className="md-content font-display text-lg leading-relaxed text-ink break-words line-clamp-5 max-w-prose"
                      dangerouslySetInnerHTML={{ __html: renderMarkdown(e.kind === 'quote' ? `“${e.item.text}”` : e.item.text) }}
                    />
                    <Source book={e.book} onOpen={onSelect} />
                  </li>
                ))}
              </ol>
              <button
                type="button"
                onClick={() => onAsk(null, 'talk', `In my journal I keep coming back to “${t.name}”, in ${[...new Set(t.entries.map((e) => e.book.title))].join(' and ')}. Can we talk about that?`)}
                className="mt-3 py-2.5 font-semibold text-brand-700 hover:underline underline-offset-4"
              >
                Talk about this
              </button>
            </section>
          ))}
        </div>
      )}
      {state.message && <p role="alert" className="mt-4 text-ink">{state.message}</p>}
      {!state.busy && (
        <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${threads.length ? 'mt-12 pt-6 border-t border-stone-300/70' : 'mt-4'}`}>
          <Button variant={threads.length ? 'soft' : 'primary'} className="py-2.5" onClick={look}>{threads.length ? 'Look again' : 'Find my threads'}</Button>
          {threads.length > 0 && <span className="text-sm text-stone-600">Found on {fmtDate(profile.threads.at)}</span>}
        </div>
      )}
    </div>
  );
}
