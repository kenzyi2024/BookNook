import { useEffect, useRef, useState } from 'react';

/** Is the element the ref is on at least `px` wide? */
export function useWide(px) {
  const ref = useRef(null);
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(() => setWide(el.clientWidth >= px));
    ro.observe(el);
    return () => ro.disconnect();
  }, [px]);
  return [ref, wide];
}
