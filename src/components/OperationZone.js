import React from 'react';
import NumberCard from './NumberCard';

export default function OperationZone({
  opKey,
  label,
  name,
  items,
  onDrop,
  onDragStart,
  onTouchStart,
  onTouchEnd,
  dragItem,
  touchDragItem,
  hoveredTarget,
  registerDropTarget,
}) {
  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const activeDrag = dragItem || touchDragItem;
  const isHighlighted = activeDrag && activeDrag.source !== opKey;
  const isTouchHover = hoveredTarget === opKey && touchDragItem && touchDragItem.source !== opKey;

  return (
    <div
      className={`operation-zone zone-${opKey} ${isHighlighted ? 'highlight' : ''} ${isTouchHover ? 'touch-hover' : ''}`}
      ref={el => registerDropTarget(opKey, el)}
      onDragOver={handleDragOver}
      onDrop={onDrop}
    >
      <div className="zone-header">
        <span className="zone-symbol">{label}</span>
        <span className="zone-name">{name}</span>
      </div>
      <div className="zone-content">
        {items.length === 0 && (
          <span className="zone-placeholder">Drop number here</span>
        )}
        {items.map((item, idx) => (
          <React.Fragment key={item.id}>
            {idx === 1 && <span className="zone-operator">{label}</span>}
            <NumberCard
              id={item.id}
              value={item.value}
              source={opKey}
              onDragStart={onDragStart}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
              isDragging={dragItem && dragItem.id === item.id}
              isTouchSource={touchDragItem && touchDragItem.id === item.id}
              isResult={items.length === 1 && item.value !== undefined}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
