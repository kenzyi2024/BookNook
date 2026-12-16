/** Save everything the reader has written as a Markdown file any notes app can open. */
import { questionFor } from './reflections';
import { formatReadingDate, toDateKey } from './readingDates';

const quoted = (text) => text.split('\n').map((line) => `> ${line}`);
const on = (date) => (Date.parse(date) > 0 ? formatReadingDate(toDateKey(date)) : 'No date');

/** Quotes, thoughts, reflections and running notes, book by book. */
export function journalToMarkdown(books) {
  const lines = ['# My reading journal', ''];
  for (const book of books) {
    const part = [];
    for (const q of (book.quotes || []).filter((x) => x?.text)) {
      part.push(...quoted(q.text));
      const meta = [q.page ? `p.${q.page}` : '', ...(q.tags || []).map((t) => `#${t}`)].filter(Boolean).join(' · ');
      if (meta) part.push(`> — *${meta}*`);
      if (q.note) part.push('', q.note);
      part.push('');
    }
    for (const e of (book.journalEntries || []).filter((x) => x?.text)) part.push(`### ${on(e.date)}`, '', e.text, '');
    for (const a of (book.reflection?.answers || []).filter((x) => x?.text)) {
      part.push(`### ${on(a.date)}`, '', ...questionFor(book, a).split('\n').map((l) => (l ? `*${l}*` : '')), '', a.text, '');
      for (const f of a.followUps || []) part.push(`*Later, ${on(f.date)}:* ${f.text}`, '');
    }
    if (book.notes?.trim()) part.push('### Running note', '', book.notes.trim(), '');
    if (part.length) lines.push(`## ${book.title}${book.author ? ` — ${book.author}` : ''}`, '', ...part);
  }
  if (lines.length === 2) lines.push('_Nothing written yet._', '');
  return lines.join('\n');
}

export function downloadMarkdown(md, filename) {
  const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
