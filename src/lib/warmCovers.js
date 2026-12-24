/**
 * Gets every book's cover ready as soon as the library opens, so a cover is
 * already there when its shelf, page or card appears. Covers that can be saved
 * on the device are saved (see coverStore); the rest load into memory.
 */
import { resolveCover, knownCoverUrls } from './covers';
import { keepCover, canKeep, savedCover, forgetCoversExcept } from './coverStore';
import { preloadImage } from './imageCache';

const warmed = new Set(); // book ids handled this session
let tidied = false;

export async function warmCovers(books) {
  const fresh = books.filter((b) => b?._id && !warmed.has(b._id));
  if (!fresh.length) return;
  for (const b of fresh) warmed.add(b._id);

  if (!tidied) {
    tidied = true;
    forgetCoversExcept([...books.map((b) => b.coverUrl), ...knownCoverUrls()]);
  }

  await Promise.all(fresh.map(async (b) => {
    const { coverUrl } = await resolveCover(b.title, b.author, b.coverUrl || '');
    if (!coverUrl || savedCover(coverUrl)) return;
    if (canKeep(coverUrl)) keepCover(coverUrl);
    else preloadImage(coverUrl);
  }));
}

/** Test hook. */
export function _resetWarmCovers() {
  warmed.clear();
  tidied = false;
}
