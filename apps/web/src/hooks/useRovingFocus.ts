import {
  useCallback,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from 'react';

export interface RovingFocusOptions {
  /** Number of items in the list. */
  count: number;
  /** Orientation for arrow keys. Default vertical. */
  orientation?: 'vertical' | 'horizontal';
  /** Also bind j/k (vertical) or h/l (horizontal). */
  vimKeys?: boolean;
  loop?: boolean;
  onActivate?: (index: number) => void;
  /** Optional: expand (ArrowRight) / collapse (ArrowLeft) for trees. */
  onExpand?: (index: number) => void;
  onCollapse?: (index: number) => void;
}

export interface RovingFocusResult {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  getItemProps: (index: number) => {
    ref: (node: HTMLElement | null) => void;
    tabIndex: number;
    onKeyDown: (event: ReactKeyboardEvent) => void;
    onFocus: () => void;
  };
  containerProps: {
    ref: RefObject<HTMLElement | null>;
    onKeyDown: (event: ReactKeyboardEvent) => void;
  };
}

export function useRovingFocus({
  count,
  orientation = 'vertical',
  vimKeys = true,
  loop = true,
  onActivate,
  onExpand,
  onCollapse,
}: RovingFocusOptions): RovingFocusResult {
  const [activeIndex, setActiveIndex] = useState(0);
  const itemsRef = useRef<(HTMLElement | null)[]>([]);
  const containerRef = useRef<HTMLElement | null>(null);

  const moveTo = useCallback(
    (next: number) => {
      if (count <= 0) return;
      let index = next;
      if (loop) {
        index = ((next % count) + count) % count;
      } else {
        index = Math.max(0, Math.min(count - 1, next));
      }
      setActiveIndex(index);
      itemsRef.current[index]?.focus();
    },
    [count, loop],
  );

  const onKeyDown = useCallback(
    (event: ReactKeyboardEvent) => {
      if (count <= 0) return;
      const prevKey = orientation === 'vertical' ? 'ArrowUp' : 'ArrowLeft';
      const nextKey = orientation === 'vertical' ? 'ArrowDown' : 'ArrowRight';
      const vimPrev = orientation === 'vertical' ? 'k' : 'h';
      const vimNext = orientation === 'vertical' ? 'j' : 'l';

      if (event.key === prevKey || (vimKeys && event.key === vimPrev)) {
        event.preventDefault();
        moveTo(activeIndex - 1);
        return;
      }
      if (event.key === nextKey || (vimKeys && event.key === vimNext)) {
        event.preventDefault();
        moveTo(activeIndex + 1);
        return;
      }
      if (event.key === 'Home') {
        event.preventDefault();
        moveTo(0);
        return;
      }
      if (event.key === 'End') {
        event.preventDefault();
        moveTo(count - 1);
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onActivate?.(activeIndex);
        return;
      }
      if (event.key === 'ArrowRight' && orientation === 'vertical') {
        onExpand?.(activeIndex);
        return;
      }
      if (event.key === 'ArrowLeft' && orientation === 'vertical') {
        onCollapse?.(activeIndex);
      }
    },
    [
      activeIndex,
      count,
      moveTo,
      onActivate,
      onCollapse,
      onExpand,
      orientation,
      vimKeys,
    ],
  );

  const getItemProps = useCallback(
    (index: number) => ({
      ref: (node: HTMLElement | null) => {
        itemsRef.current[index] = node;
      },
      tabIndex: index === activeIndex ? 0 : -1,
      onKeyDown,
      onFocus: () => setActiveIndex(index),
    }),
    [activeIndex, onKeyDown],
  );

  return {
    activeIndex,
    setActiveIndex,
    getItemProps,
    containerProps: {
      ref: containerRef,
      onKeyDown,
    },
  };
}
