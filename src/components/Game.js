import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getRandomPuzzle } from '../puzzles';
import NumberCard from './NumberCard';
import OperationZone from './OperationZone';
import Timer from './Timer';
import './Game.css';

const TIMER_SECONDS = 120;

const STORY_INTROS = [
  "Intercepted encrypted data stream. Crack the cipher to proceed...",
  "Firewall detected. Bypass security using code sequence 24...",
  "New encryption layer found. Decode the numbers to break through...",
  "Security node located. Combine the keys to unlock access...",
  "Encrypted payload incoming. Solve to extract the data...",
  "Proxy server blocking access. Crack the 24-code to slip past...",
  "Authentication required. Forge the passkey from these numbers...",
  "Intrusion detection active. Move fast — solve for 24...",
];

function getRandomIntro() {
  return STORY_INTROS[Math.floor(Math.random() * STORY_INTROS.length)];
}

const CRYPTO_REWARD = 100;

export default function Game({ onBack, addCoins }) {
  const [numbers, setNumbers] = useState([]);
  const [zones, setZones] = useState({
    add: [],
    subtract: [],
    multiply: [],
    divide: [],
  });
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [gameState, setGameState] = useState('playing');
  const [round, setRound] = useState(1);
  const [storyText, setStoryText] = useState('');
  const [dragItem, setDragItem] = useState(null);
  const nextId = useRef(1);

  const generateId = () => nextId.current++;

  const startNewGame = useCallback(() => {
    const puzzle = getRandomPuzzle();
    nextId.current = 1;
    setNumbers(puzzle.map(n => ({ id: generateId(), value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setTimeLeft(TIMER_SECONDS);
    setGameState('playing');
    setRound(1);
    setStoryText(getRandomIntro());
    setDragItem(null);
  }, []);

  const nextGame = () => {
    const puzzle = getRandomPuzzle();
    nextId.current = 1;
    setNumbers(puzzle.map(n => ({ id: generateId(), value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setTimeLeft(TIMER_SECONDS);
    setGameState('playing');
    setRound(r => r + 1);
    setStoryText(getRandomIntro());
    setDragItem(null);
  };

  useEffect(() => {
    startNewGame();
  }, [startNewGame]);

  // Timer countdown
  useEffect(() => {
    if (gameState !== 'playing') return;
    if (timeLeft <= 0) {
      setGameState('lost');
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, gameState]);

  // Check win/lose condition
  useEffect(() => {
    if (gameState !== 'playing') return;

    const allZoneItems = [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide];
    const totalItems = numbers.length + allZoneItems.length;

    if (totalItems === 1) {
      const lastValue = numbers.length === 1 ? numbers[0].value : allZoneItems[0].value;
      if (lastValue === 24) {
        setGameState('won');
        addCoins(CRYPTO_REWARD);
      } else {
        setGameState('lost-no-moves');
      }
    }
  }, [numbers, zones, gameState]);

  const removeItemFromSource = (item) => {
    if (item.source === 'tray') {
      setNumbers(prev => prev.filter(n => n.id !== item.id));
    } else {
      setZones(prev => ({
        ...prev,
        [item.source]: prev[item.source].filter(n => n.id !== item.id),
      }));
    }
  };

  const compute = (op, a, b) => {
    switch (op) {
      case 'add': return a + b;
      case 'subtract': return a - b;
      case 'multiply': return a * b;
      case 'divide':
        if (b === 0) return null;
        if (a % b !== 0) return null;
        return a / b;
      default: return null;
    }
  };

  const handleDrop = (zoneName) => {
    if (!dragItem || gameState !== 'playing') return;

    if (dragItem.source === zoneName) {
      setDragItem(null);
      return;
    }

    const zoneItems = zones[zoneName];

    if (zoneItems.length === 0) {
      removeItemFromSource(dragItem);
      setZones(prev => ({
        ...prev,
        [zoneName]: [{ id: dragItem.id, value: dragItem.value }],
      }));
    } else if (zoneItems.length === 1) {
      const existing = zoneItems[0];
      const result = compute(zoneName, existing.value, dragItem.value);

      if (result === null) {
        setDragItem(null);
        return;
      }

      removeItemFromSource(dragItem);
      setZones(prev => ({
        ...prev,
        [zoneName]: [{ id: generateId(), value: result }],
      }));
    } else {
      setDragItem(null);
      return;
    }

    setDragItem(null);
  };

  const handleDropToTray = () => {
    if (!dragItem || gameState !== 'playing') return;
    if (dragItem.source === 'tray') {
      setDragItem(null);
      return;
    }

    removeItemFromSource(dragItem);
    setNumbers(prev => [...prev, { id: dragItem.id, value: dragItem.value }]);
    setDragItem(null);
  };

  const handleDragStart = (id, value, source) => {
    setDragItem({ id, value, source });
  };

  // Touch handling
  const touchRef = useRef(null);
  const dropTargetsRef = useRef({});

  const registerDropTarget = (name, element) => {
    dropTargetsRef.current[name] = element;
  };

  const findDropTarget = (x, y) => {
    for (const [name, el] of Object.entries(dropTargetsRef.current)) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return name;
      }
    }
    return null;
  };

  const handleTouchStart = (e, id, value, source) => {
    const touch = e.touches[0];
    touchRef.current = { id, value, source, startX: touch.clientX, startY: touch.clientY };
    setDragItem({ id, value, source });
  };

  const handleTouchEnd = (e) => {
    if (!touchRef.current) return;
    const touch = e.changedTouches[0];
    const target = findDropTarget(touch.clientX, touch.clientY);

    if (target === 'tray') {
      handleDropToTray();
    } else if (target) {
      handleDrop(target);
    }

    touchRef.current = null;
    setDragItem(null);
  };

  const operations = [
    { key: 'add', label: '+', name: 'Inject' },
    { key: 'subtract', label: '−', name: 'Extract' },
    { key: 'multiply', label: '×', name: 'Amplify' },
    { key: 'divide', label: '÷', name: 'Split' },
  ];

  const isUrgent = timeLeft <= 30;

  return (
    <div className={`game ${isUrgent ? 'urgent' : ''}`}>
      {/* Header */}
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className="round-tag">NODE {round}</span>
        </div>
        <h1 className="title glitch" data-text="MAKE 24">MAKE 24</h1>
        <div className="story-text">
          <span className="prompt">$</span> {storyText}
          <span className="cursor">_</span>
        </div>
      </div>

      <Timer timeLeft={timeLeft} total={TIMER_SECONDS} />

      {/* WIN MODAL */}
      {gameState === 'won' && (
        <div className="overlay">
          <div className="modal win">
            <div className="modal-decoration">/// ACCESS GRANTED ///</div>
            <h2>DECRYPTED</h2>
            <p className="modal-sub">Security node {round} breached successfully.</p>
            <div className="crypto-reward">
              <span className="reward-icon">&#9670;</span>
              <span className="reward-amount">+{CRYPTO_REWARD}</span>
              <span className="reward-label">COINS STOLEN</span>
            </div>
            <p className="time-info">Trace evasion: {timeLeft}s remaining</p>
            <div className="modal-ascii">{`[========= 100% =========]`}</div>
            <button onClick={nextGame}>
              <span className="btn-bracket">[</span> NEXT NODE <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* TIME LOST MODAL */}
      {gameState === 'lost' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">!!! ALERT !!!</div>
            <h2>TRACED</h2>
            <p className="modal-sub">Security traced your location. Connection terminated.</p>
            <div className="modal-ascii">{`[!!! CONNECTION LOST !!!]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RECONNECT <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* NO MOVES LOST MODAL */}
      {gameState === 'lost-no-moves' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">/// ACCESS DENIED ///</div>
            <h2>REJECTED</h2>
            <p className="modal-sub">
              Cipher result: {
                numbers.length === 1
                  ? numbers[0].value
                  : [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide][0]?.value
              } — Expected: 24
            </p>
            <p className="modal-sub">Wrong decryption key. Firewall held.</p>
            <div className="modal-ascii">{`[XXXX ACCESS DENIED XXXX]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RETRY HACK <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* Encryption Keys (Number Tray) */}
      <div
        className={`number-tray ${dragItem ? 'drop-active' : ''}`}
        ref={el => registerDropTarget('tray', el)}
        onDragOver={e => e.preventDefault()}
        onDrop={handleDropToTray}
      >
        <p className="tray-label">{'>'} ENCRYPTION KEYS</p>
        <div className="tray-numbers">
          {numbers.map(n => (
            <NumberCard
              key={n.id}
              id={n.id}
              value={n.value}
              source="tray"
              onDragStart={handleDragStart}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              isDragging={dragItem && dragItem.id === n.id}
            />
          ))}
          {numbers.length === 0 && (
            <span className="empty-hint">
              {gameState === 'playing' ? '// drag decoded values here //' : ''}
            </span>
          )}
        </div>
      </div>

      {/* Operation Zones */}
      <div className="zones-grid">
        {operations.map(op => (
          <OperationZone
            key={op.key}
            opKey={op.key}
            label={op.label}
            name={op.name}
            items={zones[op.key]}
            onDrop={() => handleDrop(op.key)}
            onDragStart={handleDragStart}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            dragItem={dragItem}
            registerDropTarget={registerDropTarget}
          />
        ))}
      </div>

      <button className="new-game-btn" onClick={startNewGame}>
        <span className="btn-bracket">[</span> NEW TARGET <span className="btn-bracket">]</span>
      </button>

      <div className="instructions">
        <p className="inst-header">{'>'} PROTOCOL:</p>
        <p>Drag encryption keys into operation terminals. Combine two keys per terminal to decode. Move results between terminals. Crack the cipher to output <span className="highlight-24">24</span> before the trace completes.</p>
      </div>

      {/* Background matrix rain characters */}
      <div className="matrix-bg" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="matrix-column" style={{
            left: `${(i / 12) * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
            animationDuration: `${3 + Math.random() * 4}s`,
          }}>
            {Array.from({ length: 20 }).map((_, j) => (
              <span key={j} style={{ opacity: Math.random() * 0.3 }}>
                {String.fromCharCode(0x30A0 + Math.floor(Math.random() * 96))}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
