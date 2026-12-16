import { useEffect, useRef } from 'react';

let count = 0;

/**
 * While a window is open, the phone's back button or swipe closes it instead of
 * leaving the page behind it. The window gets its own history entry, which is
 * taken away again when it's closed some other way.
 */
export function useBackToClose(onClose) {
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; }, [onClose]);
  const id = useRef(0);
  const leaving = useRef(null);

  useEffect(() => {
    clearTimeout(leaving.current);
    if (!id.current) {
      id.current = ++count;
      window.history.pushState({ ...window.history.state, window: id.current }, '');
    }
    const onPop = (e) => { if (e.state?.window !== id.current) close.current(); };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      // Deferred, so React's development double-mount doesn't close the window.
      // If the reader has moved on to another screen, its entry is on top: leave it.
      leaving.current = setTimeout(() => { if (window.history.state?.window === id.current) window.history.back(); });
    };
  }, []);
}
