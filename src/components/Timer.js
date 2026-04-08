import React from 'react';

export default function Timer({ timeLeft, total }) {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const percentage = (timeLeft / total) * 100;
  const isLow = timeLeft <= 30;

  return (
    <div className={`timer ${isLow ? 'timer-low' : ''}`}>
      <span className="timer-label">TRACE:</span>
      <div className="timer-bar">
        <div
          className="timer-fill"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="timer-text">
        {minutes}:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
}
