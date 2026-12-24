/** Cover images that can be drawn into a picture. */
import { lookupCoverUrl, resolveCover } from './covers';
import { savedCover } from './coverStore';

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
  // A saved picture is on the device already, and can always go in a picture.
  const saved = large ? '' : savedCover(url);
  if (saved) { const img = await loadImage(saved); if (img) return img; }
  return (await loadImage(large ? url.replace(/-M\.jpg$/, '-L.jpg') : url)) || (await loadImage(await lookupCoverUrl(title, author)));
}
