import { useState } from 'react';
import { isImageReady, isImageFailed, markImageLoaded, markImageFailed } from '../../lib/imageCache';
import { savedCover, keepCover } from '../../lib/coverStore';

/**
 * A book cover that always looks intentional. A cloth binding, stamped
 * (with the title) holds the cover's exact box from the first paint, so nothing
 * shifts or collapses; the real cover appears over it once decoded; a failed or
 * missing image keeps the placeholder. A reader never sees a blank box, a
 * spinner, or a broken-image glyph.
 *
 * Covers saved on the device (see lib/coverStore) or already loaded in this
 * session (see lib/imageCache) paint at full opacity immediately — no fade — so
 * a cover never looks like it is loading again. A cover that loads from the
 * network is then saved, so next time it shows straight away.
 *
 * Size the cover via `className` (e.g. "w-16 h-24"). `titleClass` scales the
 * fallback title text; pass `showTitle={false}` for very small thumbnails.
 * `priority="high"` loads eagerly with high fetch priority — use it only for
 * covers in the initial viewport.
 */
export default function BookCover({
  book,
  className = '',
  rounded = 'rounded-md',
  showTitle = true,
  titleClass = 'text-[11px]',
  priority = 'auto',
  style,
}) {
  const url = book?.coverUrl || '';
  // Load state is tracked per URL, so a new cover (e.g. "Refresh cover") starts
  // clean instead of inheriting the previous image's loaded/failed flags.
  // `instant`: this URL already loaded somewhere this session, so skip the fade.
  // `loaded`: this <img> has fired load — only then is the placeholder hidden,
  // so even a cover the browser has to refetch never shows an empty box.
  // `src`: the saved picture if there is one, fixed per URL so it never swaps mid-view.
  const fresh = () => {
    const saved = savedCover(url);
    return { url, src: saved || url, loaded: false, instant: Boolean(saved) || isImageReady(url) };
  };
  const [state, setState] = useState(fresh);
  const current = state.url === url ? state : fresh();
  if (current !== state) setState(current);

  const failed = current.src === url && isImageFailed(url) && !current.loaded;
  const shade = book?.spineColor || '';
  const tintClass = shade ? '' : (book?.coverColor || 'bg-brand-400');
  const showImg = Boolean(url) && !failed;
  const imgVisible = showImg && (current.loaded || current.instant);
  const placeholderVisible = !(showImg && current.loaded);
  const fade = current.instant ? '' : 'transition-opacity duration-300';

  return (
    <div
      className={`bn-cover relative overflow-hidden ${rounded} ${tintClass} ${className}`}
      style={shade ? { ...style, backgroundColor: shade } : style}
    >
      {/* The binding: cloth with a ruled frame and the title. */}
      <div className={`absolute inset-0 ${fade} ${placeholderVisible ? 'opacity-100' : 'opacity-0'}`} aria-hidden={!placeholderVisible}>
        <span className="bn-binding" />
        {showTitle ? <span className={`bn-binding-title ${titleClass}`}><span className="line-clamp-5">{book?.title}</span></span> : null}
      </div>

      {showImg ? (
        <img
          src={current.src}
          alt={book?.title ? `Cover of ${book.title}` : 'Book cover'}
          loading={priority === 'high' || current.instant ? 'eager' : 'lazy'}
          fetchPriority={priority === 'high' ? 'high' : undefined}
          decoding="async"
          onLoad={() => {
            markImageLoaded(url);
            if (current.src === url) keepCover(url);
            setState((s) => (s.url === url ? { ...s, loaded: true } : s));
          }}
          onError={() => {
            // A saved picture that can't be read: load it from the network instead.
            if (current.src !== url) {
              setState((s) => (s.url === url ? { ...s, src: url, instant: false } : s));
              return;
            }
            markImageFailed(url);
            setState((s) => (s.url === url ? { ...s, loaded: false } : s));
          }}
          className={`absolute inset-0 w-full h-full object-cover ${fade} ${imgVisible ? 'opacity-100' : 'opacity-0'}`}
        />
      ) : null}
    </div>
  );
}
