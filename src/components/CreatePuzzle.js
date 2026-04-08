import React, { useState } from 'react';
import { canMake24 } from '../solver';
import './CreatePuzzle.css';

const TIMER_OPTIONS = [60, 90, 120, 180];

export default function CreatePuzzle({ onBack, balance, removeCoins }) {
  const [numbers, setNumbers] = useState([1, 1, 1, 1]);
  const [reward, setReward] = useState(50);
  const [timer, setTimer] = useState(120);
  const [error, setError] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);

  const updateNumber = (index, value) => {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 1 || num > 99) return;
    const next = [...numbers];
    next[index] = num;
    setNumbers(next);
    setError('');
    setShareLink('');
  };

  const handleGenerate = () => {
    // Validate numbers can make 24
    if (!canMake24(numbers)) {
      setError('These numbers cannot make 24! Try different numbers.');
      return;
    }

    // Validate reward
    if (reward < 10) {
      setError('Minimum reward is 10 coins.');
      return;
    }

    if (reward > balance) {
      setError(`Not enough coins! You have ${balance} coins.`);
      return;
    }

    // Deduct coins and generate link
    removeCoins(reward);

    const puzzleData = {
      numbers: numbers,
      reward: reward,
      timer: timer,
      creator: 'anonymous',
      created: Date.now(),
    };

    const encoded = btoa(JSON.stringify(puzzleData));
    const link = `${window.location.origin}${window.location.pathname}?puzzle=${encoded}`;
    setShareLink(link);
    setError('');
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="create-puzzle">
      <div className="header">
        <div className="header-top">
          <button className="back-btn" onClick={onBack}>{'<'} EXIT</button>
          <span className="round-tag">PLANT A TRAP</span>
        </div>
        <h1 className="title create-title">TRAP BUILDER</h1>
        <div className="story-text">
          <span className="prompt">$</span> Create an encrypted vault.
          Hide your coins inside. Share the link — if they crack it, they get the coins.
          <span className="cursor">_</span>
        </div>
      </div>

      {/* Number picker */}
      <div className="create-section">
        <p className="section-label">{'>'} ENCRYPTION KEYS</p>
        <p className="section-hint">Pick 4 numbers that can make 24</p>
        <div className="number-inputs">
          {numbers.map((n, i) => (
            <div key={i} className="number-input-wrap">
              <input
                type="number"
                min="1"
                max="99"
                value={n}
                onChange={e => updateNumber(i, e.target.value)}
                className="number-input"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Reward */}
      <div className="create-section">
        <p className="section-label">{'>'} HIDDEN COINS</p>
        <p className="section-hint">How many coins to hide (deducted from your balance)</p>
        <div className="reward-picker">
          {[10, 25, 50, 100, 250].map(amt => (
            <button
              key={amt}
              className={`reward-btn ${reward === amt ? 'active' : ''} ${amt > balance ? 'disabled' : ''}`}
              onClick={() => { if (amt <= balance) { setReward(amt); setError(''); setShareLink(''); } }}
            >
              <span className="reward-diamond">&#9670;</span>{amt}
            </button>
          ))}
        </div>
      </div>

      {/* Timer */}
      <div className="create-section">
        <p className="section-label">{'>'} TRACE TIMER</p>
        <p className="section-hint">How long they have to crack it</p>
        <div className="timer-picker">
          {TIMER_OPTIONS.map(t => (
            <button
              key={t}
              className={`timer-btn ${timer === t ? 'active' : ''}`}
              onClick={() => { setTimer(t); setShareLink(''); }}
            >
              {t}s
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="create-error">
          <span>!</span> {error}
        </div>
      )}

      {!shareLink ? (
        <button className="generate-btn" onClick={handleGenerate}>
          <span className="btn-bracket">[</span> ENCRYPT & GENERATE LINK <span className="btn-bracket">]</span>
        </button>
      ) : (
        <div className="share-section">
          <div className="share-success">
            <span>&#9670;</span> {reward} coins locked in vault!
          </div>
          <div className="share-link-box">
            <input
              type="text"
              readOnly
              value={shareLink}
              className="share-link-input"
              onClick={e => e.target.select()}
            />
            <button className="copy-btn" onClick={handleCopy}>
              {copied ? 'COPIED!' : 'COPY'}
            </button>
          </div>
          <p className="share-hint">Send this link to your friends. If they solve it, they get the coins!</p>
          <button className="generate-btn" onClick={() => { setShareLink(''); setError(''); }}>
            <span className="btn-bracket">[</span> CREATE ANOTHER <span className="btn-bracket">]</span>
          </button>
        </div>
      )}
    </div>
  );
}
