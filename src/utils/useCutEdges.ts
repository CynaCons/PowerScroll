import { useEffect, useState, type RefObject } from 'react';

export type CutEdges = 'none' | 'start' | 'end' | 'both';

/** On which sides a scrolling strip hides some of its controls, so its CSS can fade there. */
export function useCutEdges(ref: RefObject<HTMLElement | null>, axis: 'x' | 'y', content?: unknown): CutEdges {
  const [cut, setCut] = useState<CutEdges>('none');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const [offset, visible, total] = axis === 'x'
        ? [el.scrollLeft, el.clientWidth, el.scrollWidth]
        : [el.scrollTop, el.clientHeight, el.scrollHeight];
      const start = offset > 2;
      const end = offset + visible < total - 2;
      setCut(start && end ? 'both' : start ? 'start' : end ? 'end' : 'none');
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => {
      el.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [ref, axis, content]);

  return cut;
}
