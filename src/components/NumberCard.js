import React from 'react';

export default function NumberCard({
  id,
  value,
  source,
  onDragStart,
  onTouchStart,
  onTouchEnd,
  isDragging,
  isResult,
}) {
  const handleDragStart = (e) => {
    e.dataTransfer.effectAllowed = 'move';
    onDragStart(id, value, source);
  };

  const handleTouch = (e) => {
    e.preventDefault();
    onTouchStart(e, id, value, source);
  };

  return (
    <div
      className={`number-card ${isDragging ? 'dragging' : ''} ${isResult ? 'result' : ''}`}
      draggable
      onDragStart={handleDragStart}
      onTouchStart={handleTouch}
      onTouchEnd={onTouchEnd}
    >
      {value}
    </div>
  );
}
