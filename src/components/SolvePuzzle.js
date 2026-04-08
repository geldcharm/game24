import React, { useState, useEffect, useCallback, useRef } from 'react';
import NumberCard from './NumberCard';
import OperationZone from './OperationZone';
import Timer from './Timer';
import './Game.css';
import './SolvePuzzle.css';

export default function SolvePuzzle({ puzzle, onBack, addCoins, mode }) {
  const isTimed = mode === 'timed';
  const timerSeconds = isTimed ? (puzzle.timer || 120) : 0;

  const [numbers, setNumbers] = useState([]);
  const [zones, setZones] = useState({ add: [], subtract: [], multiply: [], divide: [] });
  const [timeLeft, setTimeLeft] = useState(timerSeconds);
  const [elapsed, setElapsed] = useState(0);
  const [gameState, setGameState] = useState('playing');
  const [dragItem, setDragItem] = useState(null);
  const nextId = useRef(1);

  const generateId = () => nextId.current++;

  const initGame = useCallback(() => {
    nextId.current = 1;
    const nums = [...puzzle.numbers].sort(() => Math.random() - 0.5);
    setNumbers(nums.map(n => ({ id: generateId(), value: n })));
    setZones({ add: [], subtract: [], multiply: [], divide: [] });
    setTimeLeft(timerSeconds);
    setElapsed(0);
    setGameState('playing');
    setDragItem(null);
  }, [puzzle, timerSeconds]);

  useEffect(() => { initGame(); }, [initGame]);

  // Timer (countdown for timed, count up for speed)
  useEffect(() => {
    if (gameState !== 'playing') return;
    if (isTimed && timeLeft <= 0) { setGameState('lost'); return; }
    const interval = setInterval(() => {
      if (isTimed) setTimeLeft(t => t - 1);
      else setElapsed(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [gameState, timeLeft, isTimed]);

  // Win/lose check
  useEffect(() => {
    if (gameState !== 'playing') return;
    const allZoneItems = [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide];
    const totalItems = numbers.length + allZoneItems.length;
    if (totalItems === 1) {
      const lastValue = numbers.length === 1 ? numbers[0].value : allZoneItems[0].value;
      if (lastValue === 24) {
        setGameState('won');
        addCoins(puzzle.reward || 50);
      } else {
        setGameState('lost-no-moves');
      }
    }
  }, [numbers, zones, gameState, addCoins, puzzle.reward]);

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

  const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const operations = [
    { key: 'add', label: '+', name: 'Inject' },
    { key: 'subtract', label: '−', name: 'Extract' },
    { key: 'multiply', label: '×', name: 'Amplify' },
    { key: 'divide', label: '÷', name: 'Split' },
  ];

  const reward = puzzle.reward || 50;
  const beatTime = puzzle.bestTime;

  return (
    <div className={`game solve-mode ${isTimed && timeLeft <= 30 ? 'urgent' : ''}`}>
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className={`round-tag ${isTimed ? '' : 'speed-tag'}`}>
            {isTimed ? 'VAULT CRACK' : 'SPEED CHALLENGE'}
          </span>
        </div>
        <h1 className={`title ${isTimed ? 'solve-title' : 'speed-title'}`}>
          {isTimed ? 'CRACK THE VAULT' : 'BEAT THE TIME'}
        </h1>
        <div className="story-text">
          <span className="prompt">$</span>
          {isTimed
            ? <> Someone hid <span className="coin-inline">&#9670;{reward}</span> coins in this vault. Crack it to steal them.</>
            : <> Challenge received! Beat {formatTime(beatTime)} to prove you're faster.</>
          }
          <span className="cursor">_</span>
        </div>
      </div>

      {/* Timer or Stopwatch */}
      {isTimed ? (
        <Timer timeLeft={timeLeft} total={timerSeconds} />
      ) : (
        <div className="stopwatch">
          <span className="stopwatch-label">ELAPSED:</span>
          <span className="stopwatch-time">{formatTime(elapsed)}</span>
          {beatTime && <span className="beat-target">BEAT: {formatTime(beatTime)}</span>}
        </div>
      )}

      {/* WIN */}
      {gameState === 'won' && (
        <div className="overlay">
          <div className={`modal win ${!isTimed ? 'speed-win' : ''}`}>
            <div className="modal-decoration">/// VAULT CRACKED ///</div>
            <h2>{isTimed ? 'STOLEN' : 'FASTER'}</h2>
            {isTimed ? (
              <>
                <p className="modal-sub">Vault breached! The coins are yours.</p>
                <div className="crypto-reward">
                  <span className="reward-icon">&#9670;</span>
                  <span className="reward-amount">+{reward}</span>
                  <span className="reward-label">COINS STOLEN</span>
                </div>
              </>
            ) : (
              <>
                <p className="modal-sub">
                  {elapsed < beatTime
                    ? "You beat their time!"
                    : elapsed === beatTime
                      ? "Tied! Just as fast."
                      : "Solved it, but they were faster."}
                </p>
                <div className="speed-result">
                  <span className="speed-result-label">YOUR TIME</span>
                  <span className="speed-result-time">{formatTime(elapsed)}</span>
                </div>
                {beatTime && (
                  <p className="modal-sub">Their time: {formatTime(beatTime)}</p>
                )}
                <div className="crypto-reward">
                  <span className="reward-icon">&#9670;</span>
                  <span className="reward-amount">+{reward}</span>
                  <span className="reward-label">COINS</span>
                </div>
              </>
            )}
            <button onClick={onBack}>
              <span className="btn-bracket">[</span> BACK TO MENU <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST - timed */}
      {gameState === 'lost' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">!!! TRACED !!!</div>
            <h2>TRACED</h2>
            <p className="modal-sub">Security traced your location. The coins remain locked.</p>
            <button onClick={initGame}>
              <span className="btn-bracket">[</span> RETRY <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* LOST - no moves */}
      {gameState === 'lost-no-moves' && (
        <div className="overlay">
          <div className="modal lose">
            <div className="modal-decoration">/// ACCESS DENIED ///</div>
            <h2>REJECTED</h2>
            <p className="modal-sub">
              Result: {
                numbers.length === 1
                  ? numbers[0].value
                  : [...zones.add, ...zones.subtract, ...zones.multiply, ...zones.divide][0]?.value
              } — Expected: 24
            </p>
            <button onClick={initGame}>
              <span className="btn-bracket">[</span> RETRY <span className="btn-bracket">]</span>
            </button>
          </div>
        </div>
      )}

      {/* Number Tray */}
      <div
        className={`number-tray ${dragItem ? 'drop-active' : ''}`}
        ref={el => registerDropTarget('tray', el)}
        onDragOver={e => e.preventDefault()} onDrop={handleDropToTray}
      >
        <p className="tray-label">{'>'} ENCRYPTION KEYS</p>
        <div className="tray-numbers">
          {numbers.map(n => (
            <NumberCard key={n.id} id={n.id} value={n.value} source="tray"
              onDragStart={handleDragStart} onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd} isDragging={dragItem && dragItem.id === n.id} />
          ))}
          {numbers.length === 0 && (
            <span className="empty-hint">{gameState === 'playing' ? '// drag decoded values here //' : ''}</span>
          )}
        </div>
      </div>

      {/* Zones */}
      <div className="zones-grid">
        {operations.map(op => (
          <OperationZone key={op.key} opKey={op.key} label={op.label} name={op.name}
            items={zones[op.key]} onDrop={() => handleDrop(op.key)}
            onDragStart={handleDragStart} onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd} dragItem={dragItem}
            registerDropTarget={registerDropTarget} />
        ))}
      </div>

      <button className="new-game-btn" onClick={initGame}>
        <span className="btn-bracket">[</span> RESTART <span className="btn-bracket">]</span>
      </button>
    </div>
  );
}
