import React, { useState, useEffect, useRef, useCallback } from 'react';
import './BinaryRain.css';

const INITIAL_INTERVAL = 5000;  // 5s between digits at start
const MIN_INTERVAL = 1500;      // fastest spawn rate
const RAMP_STEP = 300;          // ms faster every ramp tick
const RAMP_EVERY = 8000;        // speed up every 8s
const TICK = 50;

let nextDigitId = 1;

export default function BinaryRain({ active, onMiss, onDestroy }) {
  const [digits, setDigits] = useState([]);
  const spawnInterval = useRef(INITIAL_INTERVAL);
  const spawnTimer = useRef(null);
  const rampTimer = useRef(null);
  const activeRef = useRef(active);

  activeRef.current = active;

  // Gradually increase spawn rate
  useEffect(() => {
    if (!active) {
      setDigits([]);
      spawnInterval.current = INITIAL_INTERVAL;
      return;
    }

    const scheduleSpawn = () => {
      if (!activeRef.current) return;

      const id = nextDigitId++;
      const digit = {
        id,
        value: Math.random() > 0.5 ? '1' : '0',
        // Only spawn on left or right side — avoid center game area
        // Left zone: 2-18%, Right zone: 82-98%
        x: Math.random() > 0.5 ? (2 + Math.random() * 16) : (82 + Math.random() * 16),
        y: -8,
        speed: 0.35 + Math.random() * 0.25, // slower, more consistent
        alive: true,
      };
      setDigits(prev => [...prev, digit]);

      // Schedule next spawn at current interval
      spawnTimer.current = setTimeout(scheduleSpawn, spawnInterval.current);
    };

    // First digit after a short delay
    spawnTimer.current = setTimeout(scheduleSpawn, 2000);

    // Ramp up difficulty over time
    rampTimer.current = setInterval(() => {
      spawnInterval.current = Math.max(MIN_INTERVAL, spawnInterval.current - RAMP_STEP);
    }, RAMP_EVERY);

    return () => {
      clearTimeout(spawnTimer.current);
      clearInterval(rampTimer.current);
    };
  }, [active]);

  // Animate falling
  useEffect(() => {
    if (!active) return;

    const interval = setInterval(() => {
      setDigits(prev => {
        const updated = [];
        let missed = 0;

        for (const d of prev) {
          if (!d.alive) continue;
          const newY = d.y + d.speed;
          if (newY >= 95) {
            missed++;
          } else {
            updated.push({ ...d, y: newY });
          }
        }

        if (missed > 0) {
          for (let i = 0; i < missed; i++) {
            onMiss();
          }
        }

        return updated;
      });
    }, TICK);

    return () => clearInterval(interval);
  }, [active, onMiss]);

  // Use pointerDown for reliable click/tap handling
  const handlePointerDown = useCallback((e, id) => {
    e.stopPropagation();
    e.preventDefault();
    setDigits(prev => prev.filter(d => d.id !== id));
    if (onDestroy) onDestroy();
  }, [onDestroy]);

  if (!active) return null;

  return (
    <div className="binary-rain-container">
      {digits.map(d => (
        <div
          key={d.id}
          className="falling-digit"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
          }}
          onPointerDown={(e) => handlePointerDown(e, d.id)}
        >
          {d.value}
        </div>
      ))}
    </div>
  );
}
