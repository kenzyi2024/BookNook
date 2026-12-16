import { useEffect, useRef, useState } from 'react';

/** How many face-out books fit on one shelf. Attach the ref to the shelves' container. */
export function useShelfFit() {
  const ref = useRef(null);
  const [perRow, setPerRow] = useState(3);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      if (el.clientWidth) setPerRow(Math.max(3, Math.floor(el.clientWidth / (el.clientWidth < 560 ? 108 : 132))));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, perRow];
}
