import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Touch drag-and-drop with a floating ghost element and live drop-zone hit-testing.
 *
 * The hook owns its own dragItem (touchDragItem) and target hover state. The parent
 * provides an `onDrop(targetName, item)` callback which is fired on touchend if the
 * finger is over a registered drop target.
 *
 * Why we need this: React's onTouchMove/onTouchStart are passive listeners in modern
 * React versions, so calling preventDefault inside them is silently ignored. We attach
 * native non-passive listeners on document only while a drag is active.
 */
export default function useTouchDrag({ onDrop }) {
  const [touchDragItem, setTouchDragItem] = useState(null);
  const [hoveredTarget, setHoveredTarget] = useState(null);

  const dropTargetsRef = useRef({});
  const ghostRef = useRef(null);
  const dragItemRef = useRef(null);
  const onDropRef = useRef(onDrop);

  // Keep onDrop reference fresh without re-attaching listeners
  useEffect(() => { onDropRef.current = onDrop; }, [onDrop]);

  const registerDropTarget = useCallback((name, el) => {
    if (el) dropTargetsRef.current[name] = el;
  }, []);

  const findTargetAt = useCallback((x, y) => {
    for (const [name, el] of Object.entries(dropTargetsRef.current)) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return name;
      }
    }
    return null;
  }, []);

  const positionGhost = (x, y) => {
    if (ghostRef.current) {
      ghostRef.current.style.left = `${x}px`;
      ghostRef.current.style.top = `${y}px`;
    }
  };

  const createGhost = (x, y, value) => {
    const ghost = document.createElement('div');
    ghost.className = 'touch-drag-ghost';
    ghost.textContent = String(value);
    document.body.appendChild(ghost);
    ghostRef.current = ghost;
    positionGhost(x, y);
  };

  const removeGhost = () => {
    if (ghostRef.current) {
      ghostRef.current.remove();
      ghostRef.current = null;
    }
  };

  // Called from a NumberCard's React onTouchStart handler.
  const handleTouchStart = useCallback((e, id, value, source) => {
    const touch = e.touches[0];
    if (!touch) return;
    const item = { id, value, source };
    dragItemRef.current = item;
    setTouchDragItem(item);
    createGhost(touch.clientX, touch.clientY, value);
    setHoveredTarget(findTargetAt(touch.clientX, touch.clientY));
  }, [findTargetAt]);

  // No-op — kept for API compatibility with cards that wire onTouchEnd
  const handleTouchEnd = useCallback(() => {}, []);

  // While a drag is active, listen on document with passive: false so we can
  // preventDefault and stop the page from scrolling under the finger.
  useEffect(() => {
    if (!touchDragItem) return;

    const onMove = (e) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      positionGhost(touch.clientX, touch.clientY);
      const target = findTargetAt(touch.clientX, touch.clientY);
      setHoveredTarget(target);
    };

    const onEnd = (e) => {
      const touch = e.changedTouches[0];
      let target = null;
      if (touch) target = findTargetAt(touch.clientX, touch.clientY);
      const item = dragItemRef.current;
      removeGhost();
      dragItemRef.current = null;
      setTouchDragItem(null);
      setHoveredTarget(null);
      if (target && item && onDropRef.current) {
        onDropRef.current(target, item);
      }
    };

    const onCancel = () => {
      removeGhost();
      dragItemRef.current = null;
      setTouchDragItem(null);
      setHoveredTarget(null);
    };

    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd);
    document.addEventListener('touchcancel', onCancel);

    return () => {
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);
      document.removeEventListener('touchcancel', onCancel);
    };
  }, [touchDragItem, findTargetAt]);

  return {
    touchDragItem,
    hoveredTarget,
    registerDropTarget,
    handleTouchStart,
    handleTouchEnd,
  };
}
