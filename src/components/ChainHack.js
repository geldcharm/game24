import React, { useState, useEffect, useCallback, useRef } from 'react';
import NumberCard from './NumberCard';
import OperationZone from './OperationZone';
import Timer from './Timer';
import './Game.css';
import './ChainHack.css';

// Fixed 5-puzzle chain — solved in this exact order
const CHAIN_PUZZLES = [
  [1, 2, 3, 4],
  [8, 3, 1, 1],
  [10, 10, 2, 2],
  [7, 7, 7, 3],
  [12, 2, 1, 1],
];

const TOTAL_PUZZLES = CHAIN_PUZZLES.length;
const TIMER_SECONDS = 60;
const CRYPTO_REWARD = 1000;

export default function ChainHack({ onBack, addCoins }) {
  const [numbers, setNumbers] = useState([]);
  const [zones, setZones] = useState({ add: [], subtract: [], multiply: [], divide: [] });
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [gameState, setGameState] = useState('playing');
  const [currentPuzzle, setCurrentPuzzle] = useState(1);
  const [solvedCount, setSolvedCount] = useState(0);
  const [dragItem, setDragItem] = useState(null);
  const [flash, setFlash] = useState(false);
  const nextId = useRef(1);
  const rewardedRef = useRef(false);

  const generateId = () => nextId.current++;

  const loadPuzzle = useCallback((index) => {
    const puzzle = CHAIN_PUZZLES[index];
    setNumbers(puzzle.map(n => ({ id: nextId.current++, value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setDragItem(null);
  }, []);

  const startNewGame = useCallback(() => {
    nextId.current = 1;
    rewardedRef.current = false;
    setTimeLeft(TIMER_SECONDS);
    setGameState('playing');
    setCurrentPuzzle(1);
    setSolvedCount(0);
    loadPuzzle(0);
  }, [loadPuzzle]);

  useEffect(() => { startNewGame(); }, [startNewGame]);

  // Timer countdown — single timer for the whole chain
  useEffect(() => {
    if (gameState !== 'playing') return;
    if (timeLeft <= 0) {
      setGameState('lost-time');
      return;
    }
    const interval = setInterval(() => {
      setTimeLeft(t => t - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft, gameState]);

  // Check solve/fail for the current puzzle
  useEffect(() => {
    if (gameState !== 'playing') return;
    const allZoneItems = [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide];
    const totalItems = numbers.length + allZoneItems.length;
    if (totalItems === 1) {
      const lastValue = numbers.length === 1 ? numbers[0].value : allZoneItems[0].value;
      if (lastValue === 24) {
        // Correct — advance through the chain
        const newSolved = solvedCount + 1;
        setSolvedCount(newSolved);
        setFlash(true);
        setTimeout(() => setFlash(false), 500);
        if (newSolved >= TOTAL_PUZZLES) {
          setGameState('won');
          if (!rewardedRef.current) {
            rewardedRef.current = true;
            addCoins(CRYPTO_REWARD);
          }
        } else {
          setCurrentPuzzle(p => p + 1);
          loadPuzzle(newSolved);
        }
      } else {
        // One wrong = instant loss
        setGameState('lost-wrong');
      }
    }
  }, [numbers, zones, gameState, solvedCount, loadPuzzle, addCoins]);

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
    if (dragItem.source === zoneName) { setDragItem(null); return; }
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
      if (result === null) { setDragItem(null); return; }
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
    if (dragItem.source === 'tray') { setDragItem(null); return; }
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
    if (target === 'tray') handleDropToTray();
    else if (target) handleDrop(target);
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
    <div className={`game chain-hack-mode ${isUrgent ? 'urgent' : ''} ${flash ? 'chain-flash' : ''}`}>
      {/* Header */}
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className="round-tag chain-tag">NODE {currentPuzzle}/{TOTAL_PUZZLES}</span>
        </div>
        <h1 className="title chain-title">CHAIN HACK</h1>
        <div className="story-text">
          <span className="prompt">$</span> Crack 5 nodes back-to-back. One mistake severs the chain...
          <span className="cursor">_</span>
        </div>
      </div>

      {/* Chain progress bar */}
      <div className="chain-progress">
        <span className="chain-label">CHAIN:</span>
        <div className="chain-nodes">
          {Array.from({ length: TOTAL_PUZZLES }).map((_, i) => {
            const idx = i + 1;
            let status = 'pending';
            if (idx <= solvedCount) status = 'solved';
            else if (idx === currentPuzzle && gameState === 'playing') status = 'active';
            return (
              <div key={i} className={`chain-node ${status}`}>
                {status === 'solved' ? '\u2713' : idx}
              </div>
            );
          })}
        </div>
        <span className="chain-counter">{solvedCount}/{TOTAL_PUZZLES}</span>
      </div>

      <Timer timeLeft={timeLeft} total={TIMER_SECONDS} />

      {/* WIN MODAL — only if all 10 are solved */}
      {gameState === 'won' && (
        <div className="overlay">
          <div className="modal win chain-win">
            <div className="modal-decoration">/// FULL CHAIN BREACHED ///</div>
            <h2>CONGRATULATIONS</h2>
            <p className="modal-sub">
              All {TOTAL_PUZZLES} encryption nodes cracked. The vault is yours.
            </p>
            <div className="crypto-reward">
              <span className="reward-icon">&#9670;</span>
              <span className="reward-amount">+{CRYPTO_REWARD}</span>
              <span className="reward-label">COINS STOLEN</span>
            </div>
            <p className="time-info">Trace evasion: {timeLeft}s remaining</p>
            <div className="modal-ascii">{`[========= 100% =========]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RUN AGAIN <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST — wrong answer */}
      {gameState === 'lost-wrong' && (
        <div className="overlay">
          <div className="modal lose chain-lose">
            <div className="modal-decoration">/// CHAIN SEVERED ///</div>
            <h2>REJECTED</h2>
            <p className="modal-sub">
              Wrong key on node {currentPuzzle}. The chain is broken.
            </p>
            <p className="modal-sub destroy-stat">
              Nodes cracked: {solvedCount}/{TOTAL_PUZZLES}
            </p>
            <div className="modal-ascii">{`[XXXX CHAIN BROKEN XXXX]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RETRY HACK <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST — time ran out */}
      {gameState === 'lost-time' && (
        <div className="overlay">
          <div className="modal lose chain-lose">
            <div className="modal-decoration">!!! ALERT !!!</div>
            <h2>TRACED</h2>
            <p className="modal-sub">
              Time expired before the chain was complete.
            </p>
            <p className="modal-sub destroy-stat">
              Nodes cracked: {solvedCount}/{TOTAL_PUZZLES}
            </p>
            <div className="modal-ascii">{`[!!! CONNECTION LOST !!!]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RECONNECT <span className="btn-bracket">]</span>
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

      <button className="new-game-btn chain-new" onClick={startNewGame}>
        <span className="btn-bracket">[</span> RESTART CHAIN <span className="btn-bracket">]</span>
      </button>

      <div className="instructions">
        <p className="inst-header">{'>'} PROTOCOL:</p>
        <p>Solve <span className="highlight-24">5</span> puzzles in a row before the trace finishes. One wrong answer severs the chain. Win only by clearing every node.</p>
      </div>
    </div>
  );
}
