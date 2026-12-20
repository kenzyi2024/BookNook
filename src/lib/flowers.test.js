import { describe, it, expect } from 'vitest';
import { GENRE_OPTIONS } from './genres';
import { arrangeBouquet, BOUQUET_MAX, flowerAt, flowerFor } from './flowers';

const shelf = (n) => Array.from({ length: n }, (_, i) => ({ _id: String(i), title: `Book ${i}`, genre: GENRE_OPTIONS[i % GENRE_OPTIONS.length] }));

describe('flowers', () => {
  it('has one for every kind of book, and always the same one for a book', () => {
    GENRE_OPTIONS.concat('', undefined, 'Something odd').forEach((genre) => expect(flowerFor({ title: 'A', genre }).plate).toBeTruthy());
    const book = { title: 'Circe', genre: 'Fantasy' };
    expect(flowerFor(book)).toBe(flowerFor({ ...book }));
  });
  it('arranges every book once, up to what a bouquet can hold', () => {
    expect(arrangeBouquet([])).toEqual([]);
    expect(arrangeBouquet(shelf(1))[0].angle).toBe(0);
    expect(new Set(arrangeBouquet(shelf(19)).map((f) => f.book._id)).size).toBe(19);
    expect(arrangeBouquet(shelf(300))).toHaveLength(BOUQUET_MAX);
  });
  it('finds the flower that was tapped, and nothing far from all of them', () => {
    const all = arrangeBouquet(shelf(12));
    const f = all[4];
    const a = (f.angle * Math.PI) / 180;
    expect(flowerAt(all, Math.sin(a) * f.reach, Math.cos(a) * f.reach)).toBe(f);
    expect(flowerAt(all, 900, 900)).toBeNull();
  });
});
