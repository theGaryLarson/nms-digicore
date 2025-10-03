"use client";
import { RefObject, useEffect } from "react";

export function useResizeObserverRef(
  ref: RefObject<HTMLElement | null>,
  onResize: (rect: DOMRectReadOnly) => void,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) onResize(e.contentRect);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, onResize]);
}
