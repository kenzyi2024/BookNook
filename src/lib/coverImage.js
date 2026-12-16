/** Cover images that can be drawn into a picture. */
import { lookupCoverUrl, resolveCover } from './covers';

export function loadImage(url) {
  return new Promise((resolve) => {
    if (!url) { resolve(null); return; }
    const img = new Image();
    img.crossOrigin = 'anonymous'; // needed to save a picture with it in
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * A book's cover, or null. Some sites don't let their covers be put in a
 * picture, so those fall back to Open Library's.
 */
export async function loadCover({ coverUrl, title, author }, { large = false } = {}) {
  const url = coverUrl || (await resolveCover(title, author)).coverUrl || '';
  return (await loadImage(large ? url.replace(/-M\.jpg$/, '-L.jpg') : url)) || (await loadImage(await lookupCoverUrl(title, author)));
}
