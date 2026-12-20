/**
 * Every kind of book has a flower. The pictures are botanical plates from the
 * Cleveland Museum of Art's open access collection (CC0, no rights reserved).
 *
 * plate:  the museum's number for the picture
 * name:   what the flower is called
 * ground: how much of the plate is under the stem, in percent
 * stem:   where the stem stands, as a share of the plate's width
 * bloom:  [size, how high up the plate its middle is, percent of stem to hide],
 *         for a bouquet, where only the flower shows
 */
import { normalizeGenre } from './genres';

const ROSE = { plate: '1959.14', name: 'cabbage rose', ground: 14, stem: 0.52, bloom: [1.5, 0.64, 49] };
const PASTURE = { plate: '1959.15', name: 'pasture rose', ground: 17, stem: 0.57, bloom: [1.25, 0.72, 50] };
const BRIAR = { plate: '1959.17', name: 'white briar rose', ground: 10, stem: 0.45, bloom: [1.35, 0.76, 55] };
const ALPINE = { plate: '1955.469', name: 'alpine rose', ground: 14, stem: 0.6, bloom: [1.35, 0.7, 55] };
const VELVET = { plate: '1965.293', name: 'velvet rose', ground: 14, stem: 0.5, bloom: [1.15, 0.74, 50] };
const AURICULA = { plate: '1964.407', name: 'auricula', ground: 14, stem: 0.48, bloom: [1.05, 0.62, 38] };
const GLORY = { plate: '1939.292', name: 'morning glory', ground: 12, stem: 0.4, bloom: [1.1, 0.55, 22] };
// Tall ones stand at the back of a bouquet.
const IMPERIAL = { plate: '1939.287', name: 'crown imperial', ground: 10, stem: 0.58, bloom: [1.05, 0.62, 10], tall: true };
const TULIP = { plate: '2019.5', name: 'striped tulip', ground: 7, stem: 0.5, bloom: [1, 0.84, 7], tall: true };
const LILY = { plate: '2020.164', name: 'turban lily', ground: 16, stem: 0.55, bloom: [1, 0.84, 7], tall: true };

const BY_GENRE = {
  Fiction: ROSE,
  Nonfiction: BRIAR,
  'Science Fiction': IMPERIAL,
  'Mystery & Thriller': ALPINE,
  Romance: VELVET,
  Historical: TULIP,
  Horror: VELVET,
  'Biography & Memoir': PASTURE,
  History: LILY,
  Science: IMPERIAL,
  Philosophy: AURICULA,
  Poetry: PASTURE,
  'Young Adult': GLORY,
  "Children's": GLORY,
  'Self-Help': BRIAR,
  Business: ALPINE,
  'Religion & Spirituality': LILY,
  'Comics & Graphic Novels': AURICULA,
  Cooking: BRIAR,
};
const FANTASY = [GLORY, AURICULA];

/** A number that's always the same for a book, to vary things by. */
export const bookNumber = (book) => [...String(book.title)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export function flowerFor(book) {
  const genre = normalizeGenre(book.genre);
  return genre === 'Fantasy' ? FANTASY[bookNumber(book) % 2] : BY_GENRE[genre] || ROSE;
}

/** The tulip that opens as a book is read. */
const GROWING = ['2019.5', '2020.131', '2020.132', '2019.4'];
export const growingPlate = (book) => GROWING[bookNumber(book) % GROWING.length];

/** Flowers pressed onto the days of the calendar. */
export const DAY_PLATES = ['1959.14', '1965.293', '1959.15'];

export const plateUrl = (plate) => `https://openaccess-cdn.clevelandart.org/${plate}/${plate}_web.jpg`;

/** The most a bouquet can hold and still show every flower. */
export const BOUQUET_MAX = 24;

/** Take one of each kind in turn, so the same flowers aren't side by side. */
function mixed(list) {
  const kinds = new Map();
  list.forEach((f) => kinds.set(f.flower.plate, [...(kinds.get(f.flower.plate) || []), f]));
  const out = [];
  while ([...kinds.values()].some((k) => k.length)) kinds.forEach((k) => k.length && out.push(k.shift()));
  return out;
}

/**
 * Arrange books as a bouquet: tall flowers behind, round ones in front, every
 * bloom on a dome around the point where they're tied. Sizes are in pixels for a
 * bouquet `k` times the phone's. `angle` is in degrees, `reach` how far the
 * bloom is from the tie.
 */
export function arrangeBouquet(books, k = 1) {
  const all = books.slice(0, BOUQUET_MAX).map((book) => ({ book, flower: flowerFor(book) }));
  const tall = mixed(all.filter((f) => f.flower.tall));
  const round = mixed(all.filter((f) => !f.flower.tall));
  const half = Math.ceil(round.length * 0.56);
  const ring = (list, radius, spread, size, layer, wait) =>
    list.map(({ book, flower }, i) => {
      const [scale, middle, hide] = flower.bloom;
      const angle = list.length > 1 ? -spread + (2 * spread * i) / (list.length - 1) : 0;
      const height = size * k * scale;
      const reach = (radius - Math.abs(angle) * 0.5 + (i % 2 ? 14 : -6)) * k;
      return {
        book, flower, angle, height, hide,
        reach,
        left: -height * 0.69 * flower.stem,
        bottom: reach - height * middle,
        layer: layer + (i % 2 ? 2 : 0),
        delay: wait + Math.abs(i - (list.length - 1) / 2) * 0.1,
        sway: 5 + ((i * 13) % 4),
      };
    });
  return [
    ...ring(tall, 292, 31, 285, 1, 0.1),
    ...ring(round.slice(0, half), 208, 54, 205, 12, 0.45),
    ...ring(round.slice(half), 112, 46, 190, 24, 0.85),
  ];
}

/** The flower nearest to a tap at (x, y) from the tie, y upward, or null. */
export function flowerAt(arranged, x, y) {
  const angle = (Math.atan2(x, y) * 180) / Math.PI;
  const distance = Math.hypot(x, y);
  let best = null;
  let closest = 4.5; // further than this is a tap on nothing
  arranged.forEach((f) => {
    const off = Math.abs(f.angle - angle) / 7 + Math.abs(f.reach - distance) / 34;
    if (off < closest) { closest = off; best = f; }
  });
  return best;
}
