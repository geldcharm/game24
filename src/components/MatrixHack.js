import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getRandomPuzzle } from '../puzzles';
import NumberCard from './NumberCard';
import OperationZone from './OperationZone';
import BinaryRain from './BinaryRain';
import Timer from './Timer';
import './Game.css';
import './MatrixHack.css';

const MAX_LIVES = 3;
const TIMER_SECONDS = 40;
const CRYPTO_REWARD = 200;

const STORY_INTROS = [
  "Active firewall detected. Destroy incoming packets while cracking the cipher...",
  "Intrusion countermeasures online. Intercept the binary and decode the keys...",
  "Defense grid active. Neutralize threats while you hack the encryption...",
  "Anti-breach protocol engaged. Destroy the data packets before they lock you out...",
  "Security bots incoming. Click to destroy while cracking code 24...",
  "Binary countermeasures deployed. Stay alive long enough to crack the vault...",
];

function getRandomIntro() {
  return STORY_INTROS[Math.floor(Math.random() * STORY_INTROS.length)];
}

export default function MatrixHack({ onBack, addCoins }) {
  const [numbers, setNumbers] = useState([]);
  const [zones, setZones] = useState({ add: [], subtract: [], multiply: [], divide: [] });
  const [timeLeft, setTimeLeft] = useState(TIMER_SECONDS);
  const [lives, setLives] = useState(MAX_LIVES);
  const [gameState, setGameState] = useState('playing');
  const [round, setRound] = useState(1);
  const [storyText, setStoryText] = useState('');
  const [dragItem, setDragItem] = useState(null);
  const [destroyed, setDestroyed] = useState(0);
  const [screenShake, setScreenShake] = useState(false);
  const nextId = useRef(1);
  const livesRef = useRef(MAX_LIVES);

  const generateId = () => nextId.current++;

  const startNewGame = useCallback(() => {
    const puzzle = getRandomPuzzle();
    nextId.current = 1;
    setNumbers(puzzle.map(n => ({ id: generateId(), value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setTimeLeft(TIMER_SECONDS);
    setLives(MAX_LIVES);
    livesRef.current = MAX_LIVES;
    setGameState('playing');
    setRound(1);
    setStoryText(getRandomIntro());
    setDragItem(null);
    setDestroyed(0);
  }, []);

  const nextGame = () => {
    const puzzle = getRandomPuzzle();
    nextId.current = 1;
    setNumbers(puzzle.map(n => ({ id: generateId(), value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setTimeLeft(TIMER_SECONDS);
    setLives(MAX_LIVES);
    livesRef.current = MAX_LIVES;
    setGameState('playing');
    setRound(r => r + 1);
    setStoryText(getRandomIntro());
    setDragItem(null);
    setDestroyed(0);
  };

  useEffect(() => { startNewGame(); }, [startNewGame]);

  // Timer countdown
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

  // Handle binary rain miss — lose a life
  const handleMiss = useCallback(() => {
    if (livesRef.current <= 0) return;
    livesRef.current -= 1;
    setLives(livesRef.current);
    setScreenShake(true);
    setTimeout(() => setScreenShake(false), 400);
    if (livesRef.current <= 0) {
      setGameState('lost');
    }
  }, []);

  // Handle destroying a digit
  const handleDestroy = useCallback(() => {
    setDestroyed(d => d + 1);
  }, []);

  // Check win/lose for puzzle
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
    if (item.source === 'tray') setNumbers(prev => prev.filter(n => n.id !== item.id));
    else setZones(prev => ({ ...prev, [item.source]: prev[item.source].filter(n => n.id !== item.id) }));
  };

  const compute = (op, a, b) => {
    switch (op) {
      case 'add': return a + b;
      case 'subtract': return a - b;
      case 'multiply': return a * b;
      case 'divide': return (b === 0 || a % b !== 0) ? null : a / b;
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
  const registerDropTarget = (name, el) => { dropTargetsRef.current[name] = el; };

  const findDropTarget = (x, y) => {
    for (const [name, el] of Object.entries(dropTargetsRef.current)) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return name;
    }
    return null;
  };

  const handleTouchStart = (e, id, value, source) => {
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

  const operations = [
    { key: 'add', label: '+', name: 'Inject' },
    { key: 'subtract', label: '−', name: 'Extract' },
    { key: 'multiply', label: '×', name: 'Amplify' },
    { key: 'divide', label: '÷', name: 'Split' },
  ];

  const isUrgent = timeLeft <= 10;

  return (
    <div className={`game matrix-hack-mode ${screenShake ? 'screen-shake' : ''} ${isUrgent ? 'urgent' : ''}`}>
      {/* Binary Rain */}
      <BinaryRain
        active={gameState === 'playing'}
        onMiss={handleMiss}
        onDestroy={handleDestroy}
      />

      {/* Header */}
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className="round-tag matrix-tag">NODE {round}</span>
        </div>
        <h1 className="title matrix-title">MATRIX HACK</h1>
        <div className="story-text">
          <span className="prompt">$</span> {storyText}
          <span className="cursor">_</span>
        </div>
      </div>

      {/* Lives & Stats bar */}
      <div className="lives-bar">
        <div className="lives-display">
          <span className="lives-label">INTEGRITY:</span>
          <div className="lives-hearts">
            {Array.from({ length: MAX_LIVES }).map((_, i) => (
              <span
                key={i}
                className={`life-pip ${i < lives ? 'alive' : 'dead'}`}
              >
                {i < lives ? '█' : '░'}
              </span>
            ))}
          </div>
        </div>
        <div className="destroy-counter">
          <span className="destroy-label">DESTROYED:</span>
          <span className="destroy-count">{destroyed}</span>
        </div>
      </div>

      {/* Timer */}
      <Timer timeLeft={timeLeft} total={TIMER_SECONDS} />

      {/* WIN MODAL */}
      {gameState === 'won' && (
        <div className="overlay">
          <div className="modal win matrix-win">
            <div className="modal-decoration">/// FIREWALL BYPASSED ///</div>
            <h2>BREACHED</h2>
            <p className="modal-sub">
              Node {round} cracked with {lives} {lives === 1 ? 'life' : 'lives'} and {timeLeft}s remaining.
              {destroyed > 0 && ` ${destroyed} threats neutralized.`}
            </p>
            <div className="crypto-reward">
              <span className="reward-icon">&#9670;</span>
              <span className="reward-amount">+{CRYPTO_REWARD}</span>
              <span className="reward-label">COINS STOLEN</span>
            </div>
            <button onClick={nextGame}>
              <span className="btn-bracket">[</span> NEXT NODE <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST — lives ran out */}
      {gameState === 'lost' && (
        <div className="overlay">
          <div className="modal lose matrix-lose">
            <div className="modal-decoration">!!! SYSTEM BREACH !!!</div>
            <h2>FLATLINED</h2>
            <p className="modal-sub">
              Firewall overwhelmed your connection. System integrity: 0%.
            </p>
            <p className="modal-sub destroy-stat">
              Threats neutralized: {destroyed} | Nodes cracked: {round - 1}
            </p>
            <div className="modal-ascii">{`[!!! CONNECTION TERMINATED !!!]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> REBOOT & RECONNECT <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST — time ran out */}
      {gameState === 'lost-time' && (
        <div className="overlay">
          <div className="modal lose matrix-lose">
            <div className="modal-decoration">!!! ALERT !!!</div>
            <h2>TRACED</h2>
            <p className="modal-sub">
              Time expired. Security traced your location.
            </p>
            <p className="modal-sub destroy-stat">
              Threats neutralized: {destroyed} | Nodes cracked: {round - 1}
            </p>
            <div className="modal-ascii">{`[!!! CONNECTION TERMINATED !!!]`}</div>
            <button onClick={startNewGame}>
              <span className="btn-bracket">[</span> REBOOT & RECONNECT <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST — no moves */}
      {gameState === 'lost-no-moves' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">/// DECRYPTION FAILED ///</div>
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
            <span className="empty-hint">
              {gameState === 'playing' ? '// drag decoded values here //' : ''}
            </span>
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

      <button className="new-game-btn matrix-new" onClick={startNewGame}>
        <span className="btn-bracket">[</span> NEW TARGET <span className="btn-bracket">]</span>
      </button>

      <div className="instructions">
        <p className="inst-header">{'>'} PROTOCOL:</p>
        <p>Solve for <span className="highlight-24">24</span> while clicking the falling 1s and 0s before they reach the bottom. You have 3 lives — each missed digit costs one. Survive and crack the code!</p>
      </div>
    </div>
  );
}
