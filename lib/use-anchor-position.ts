'use client';

import { useLayoutEffect, useState } from 'react';
import type React from 'react';

/** Viewport offsets for a popover that opens above its trigger button. */
export interface AnchorPosition {
  /** Distance from the viewport's left edge to the trigger's left edge. */
  left: number;
  /** Distance from the viewport's right edge to the trigger's right edge. */
  right: number;
  /** Distance from the viewport's bottom edge to just above the trigger. */
  bottom: number;
}

/**
 * Tracks where a popover should sit above `triggerRef` while it is open.
 * Popovers are portalled to <body> (the player bar's backdrop blur would
 * otherwise trap their `position: fixed`), so they need explicit coordinates.
 */
export function useAnchorPosition(
  triggerRef: React.RefObject<HTMLElement | null>,
  isOpen: boolean,
  gap = 12
): AnchorPosition | null {
  const [pos, setPos] = useState<AnchorPosition | null>(null);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const el = triggerRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      setPos({
        left: r.left,
        right: window.innerWidth - r.right,
        bottom: window.innerHeight - r.top + gap,
      });
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [isOpen, triggerRef, gap]);

  return isOpen ? pos : null;
}
