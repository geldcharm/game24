import React from 'react';

export default function NumberCard({
  id,
  value,
  source,
  onDragStart,
  onTouchStart,
  onTouchEnd,
  isDragging,
  isTouchSource,
  isResult,
}) {
  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(id, value, source);
  };

  const handleTouch = (e) => {
    // Note: don't bother calling e.preventDefault() here — React's onTouchStart
    // is passive in modern React, so it's a no-op. The useTouchDrag hook attaches
    // a non-passive document touchmove listener that handles preventDefault for us.
    onTouchStart(e, id, value, source);
  };

  return (
    <div
      className={`number-card ${isDragging ? 'dragging' : ''} ${isTouchSource ? 'touch-source' : ''} ${isResult ? 'result' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onTouchStart={handleTouch}
      onTouchEnd={onTouchEnd}
    >
      {value}
    </div>
  );
}
