import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getRandomPuzzle } from '../puzzles';
import NumberCard from './NumberCard';
import OperationZone from './OperationZone';
import './Game.css';
import './SpeedChallenge.css';

const CRYPTO_REWARD = 50;

export default function SpeedChallenge({ onBack, addCoins }) {
  const [numbers, setNumbers] = useState([]);
  const [puzzleNumbers, setPuzzleNumbers] = useState([]);
  const [zones, setZones] = useState({ add: [], subtract: [], multiply: [], divide: [] });
  const [elapsed, setElapsed] = useState(0);
  const [gameState, setGameState] = useState('playing');
  const [dragItem, setDragItem] = useState(null);
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);
  const nextId = useRef(1);

  const generateId = () => nextId.current++;

  const startNewGame = useCallback(() => {
    const puzzle = getRandomPuzzle();
    nextId.current = 1;
    setNumbers(puzzle.map(n => ({ id: generateId(), value: n })));
    setPuzzleNumbers([...puzzle]);
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setElapsed(0);
    setGameState('playing');
    setDragItem(null);
    setShareLink('');
    setCopied(false);
  }, []);

  useEffect(() => { startNewGame(); }, [startNewGame]);

  // Stopwatch counting up
  useEffect(() => {
    if (gameState !== 'playing') return;
    const interval = setInterval(() => {
      setElapsed(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState]);

  // Check win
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
  }, [numbers, zones, gameState, addCoins]);

  const removeItemFromSource = (item) => {
    if (item.source === 'tray') {
      setNumbers(prev => prev.filter(n => n.id !== item.id));
    } else {
      setZones(prev => ({ ...prev, [item.source]: prev[item.source].filter(n => n.id !== item.id) }));
    }
  };

  const compute = (op, a, b) => {
    switch (op) {
      case 'add': return a + b;
      case 'subtract': return a - b;
      case 'multiply': return a * b;
      case 'divide':
        if (b === 0 || a % b !== 0) return null;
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
      setZones(prev => ({ ...prev, [zoneName]: [{ id: dragItem.id, value: dragItem.value }] }));
    } else if (zoneItems.length === 1) {
      const result = compute(zoneName, zoneItems[0].value, dragItem.value);
      if (result === null) { setDragItem(null); return; }
      removeItemFromSource(dragItem);
      setZones(prev => ({ ...prev, [zoneName]: [{ id: generateId(), value: result }] }));
    } else { setDragItem(null); return; }
    setDragItem(null);
  };

  const handleDropToTray = () => {
    if (!dragItem || gameState !== 'playing') return;
    if (dragItem.source === 'tray') { setDragItem(null); return; }
    removeItemFromSource(dragItem);
    setNumbers(prev => [...prev, { id: dragItem.id, value: dragItem.value }]);
    setDragItem(null);
  };

  const handleDragStart = (id, value, source) => { setDragItem({ id, value, source }); };

  const touchRef = useRef(null);
  const dropTargetsRef = useRef({});
  const registerDropTarget = (name, element) => { dropTargetsRef.current[name] = element; };

  const findDropTarget = (x, y) => {
    for (const [name, el] of Object.entries(dropTargetsRef.current)) {
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) return name;
    }
    return null;
  };

  const handleTouchStart = (e, id, value, source) => {
    const touch = e.touches[0];
    touchRef.current = { id, value, source };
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

  const generateShareLink = () => {
    const challengeData = {
      numbers: puzzleNumbers,
      bestTime: elapsed,
      challenger: 'anonymous',
    };
    const encoded = btoa(JSON.stringify(challengeData));
    const link = `${window.location.origin}${window.location.pathname}?challenge=${encoded}`;
    setShareLink(link);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const operations = [
    { key: 'add', label: '+', name: 'Inject' },
    { key: 'subtract', label: '−', name: 'Extract' },
    { key: 'multiply', label: '×', name: 'Amplify' },
    { key: 'divide', label: '÷', name: 'Split' },
  ];

  return (
    <div className="game speed-mode">
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className="round-tag speed-tag">SPEED HACK</span>
        </div>
        <h1 className="title speed-title">SPEED HACK</h1>
        <div className="story-text">
          <span className="prompt">$</span> Race mode engaged. Crack the cipher as fast as possible.
          <span className="cursor">_</span>
        </div>
      </div>

      {/* Stopwatch */}
      <div className="stopwatch">
        <span className="stopwatch-label">ELAPSED:</span>
        <span className="stopwatch-time">{formatTime(elapsed)}</span>
      </div>

      {/* WIN */}
      {gameState === 'won' && (
        <div className="overlay">
          <div className="modal win speed-win">
            <div className="modal-decoration">/// CRACKED ///</div>
            <h2>HACKED</h2>
            <p className="modal-sub">Cipher cracked!</p>
            <div className="speed-result">
              <span className="speed-result-label">YOUR TIME</span>
              <span className="speed-result-time">{formatTime(elapsed)}</span>
            </div>
            <div className="crypto-reward">
              <span className="reward-icon">&#9670;</span>
              <span className="reward-amount">+{CRYPTO_REWARD}</span>
              <span className="reward-label">COINS</span>
            </div>
            {!shareLink ? (
              <button onClick={generateShareLink}>
                <span className="btn-bracket">[</span> CHALLENGE A FRIEND <span className="btn-bracket">]</span>
              </button>
            ) : (
              <div className="speed-share">
                <div className="share-link-box">
                  <input type="text" readOnly value={shareLink} className="share-link-input" onClick={e => e.target.select()} />
                  <button className="copy-btn" onClick={handleCopy}>{copied ? 'COPIED!' : 'COPY'}</button>
                </div>
                <p className="share-hint">Send to a friend — can they beat {formatTime(elapsed)}?</p>
              </div>
            )}
            <button onClick={startNewGame} style={{ marginTop: 8 }}>
              <span className="btn-bracket">[</span> RACE AGAIN <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST */}
      {gameState === 'lost-no-moves' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">/// FAILED ///</div>
            <h2>REJECTED</h2>
            <p className="modal-sub">
              Result: {
                numbers.length === 1
                  ? numbers[0].value
                  : [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide][0]?.value
              } — Expected: 24
            </p>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> RETRY <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* Number Tray */}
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
              key={n.id} id={n.id} value={n.value} source="tray"
              onDragStart={handleDragStart} onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd} isDragging={dragItem && dragItem.id === n.id}
            />
          ))}
          {numbers.length === 0 && (
            <span className="empty-hint">{gameState === 'playing' ? '// drag decoded values here //' : ''}</span>
          )}
        </div>
      </div>

      {/* Zones */}
      <div className="zones-grid">
        {operations.map(op => (
          <OperationZone
            key={op.key} opKey={op.key} label={op.label} name={op.name}
            items={zones[op.key]} onDrop={() => handleDrop(op.key)}
            onDragStart={handleDragStart} onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd} dragItem={dragItem}
            registerDropTarget={registerDropTarget}
          />
        ))}
      </div>

      <button className="new-game-btn speed-new" onClick={startNewGame}>
        <span className="btn-bracket">[</span> NEW PUZZLE <span className="btn-bracket">]</span>
      </button>
    </div>
  );
}
