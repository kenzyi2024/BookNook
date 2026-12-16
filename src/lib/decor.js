/** Decorations among the books. `position` is how many books stand before one. */
import { newId } from './bookShape';

export const placeOf = (item, bookCount) => Math.max(0, Math.min(bookCount, item.position ?? bookCount));

/** A new decoration goes near the start, where the reader will see it. */
export const addDecor = (list, item, bookCount) => [...list, { ...item, _id: newId(), position: Math.min(2, bookCount) }];

export const moveDecor = (list, id, position, bookCount) =>
  list.map((g) => (g._id === id ? { ...g, position: Math.max(0, Math.min(bookCount, position)) } : g));
