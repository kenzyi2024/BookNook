/**
 * The shape of a saved book. `cleanBook` is applied to books read from a file,
 * so a damaged or hand-edited file can't put something on the shelf that the
 * app then fails to display. Unknown fields are dropped.
 */
const text = (def = '') => (v) => (typeof v === 'string' ? v : def);
const number = (def = 0, min = -Infinity, max = Infinity) => (v) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def;
const flag = (v) => v === true;
const oneOf = (values, def) => (v) => (values.includes(v) ? v : def);
const isDate = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const date = (v) => (isDate(v) ? v : null);
const list = (item) => (v) => (Array.isArray(v) ? v.map(item).filter((x) => x !== null) : []);
const object = (shape) => (v) => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  return Object.fromEntries(Object.entries(shape).map(([k, field]) => [k, field(v[k])]));
};
const image = (v) => (typeof v === 'string' && /^(https:\/\/|data:image\/)/.test(v) ? v : '');

const entryDate = (v) => (isDate(v) ? v : new Date(0).toISOString());

/** How something was written: by hand in the notebook, or on the typewriter. */
const how = oneOf(['hand', 'typed'], '');

const shape = {
  title: text(),
  author: text('Unknown Author'),
  genre: text('Fiction'),
  moods: list(text()),
  contentWarnings: list(object({ name: text(), level: oneOf(['minor', 'moderate', 'graphic'], 'moderate') })),
  totalPages: number(300, 1),
  coverColor: text('bg-amber-700'),
  coverUrl: image,
  spineColor: text(),
  status: oneOf(['want_to_read', 'reading', 'read', 'dnf'], 'want_to_read'),
  currentPage: number(0, 0),
  rating: number(null, 0, 5),
  notes: text(),
  series: text(),
  seriesIndex: number(null),
  tbrRank: number(null),
  tbrMonth: text(),
  startedAt: date,
  finishedAt: date,
  isAudio: flag,
  audioDurationSec: number(0, 0),
  sessions: list(
    object({ date: entryDate, endPage: number(), pagesRead: number(), percent: number(), minutes: number(), format: text('page') })
  ),
  journalEntries: list(object({ date: entryDate, text: text(), how })),
  quotes: list(object({ date, page: number(), text: text(), note: text(), tags: list(text()), color: text(), how })),
  seminarChat: list(object({ role: oneOf(['user', 'ai'], 'user'), content: text() })),
  reflection: object({
    stage: number(),
    dueAt: date,
    answers: list(
      object({ stage: number(), prompt: text(), text: text(), date: entryDate, followUps: list(object({ text: text(), date: entryDate })) })
    ),
  }),
  characters: list(object({ id: text(), name: text(), role: text(), note: text(), x: number(null), y: number(null) })),
  relationships: list(object({ id: text(), from: text(), to: text(), label: text() })),
  motifs: list(
    object({ id: text(), name: text(), sightings: list(object({ id: text(), page: number(null), note: text(), date: entryDate })) })
  ),
  motifSynthesis: text(),
  summary: text(),
  aiAnalysis: text(),
  smartRecap: text(),
  recapPage: number(),
  demo: flag,
};

const clean = object(shape);

/** A safe copy of `raw` with defaults filled in, or null if it isn't a book. */
export function cleanBook(raw) {
  const book = clean(raw);
  if (!book?.title.trim()) return null;
  const now = new Date().toISOString();
  return {
    ...book,
    _id: typeof raw._id === 'string' && raw._id ? raw._id : newId(),
    createdAt: date(raw.createdAt) || now,
    updatedAt: date(raw.updatedAt) || now,
  };
}

/** Random id. (crypto.randomUUID needs HTTPS; this works everywhere.) */
export function newId() {
  return [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
