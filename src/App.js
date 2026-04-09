import React, { useState, useEffect } from 'react';
import MainMenu from './components/MainMenu';
import Game from './components/Game';
import CreatePuzzle from './components/CreatePuzzle';
import SpeedChallenge from './components/SpeedChallenge';
import MatrixHack from './components/MatrixHack';
import ChainHack from './components/ChainHack';
import SolvePuzzle from './components/SolvePuzzle';
import useCryptoBalance from './useCryptoBalance';
import './App.css';

export default function App() {
  const { balance, addCoins, removeCoins } = useCryptoBalance();
  const [screen, setScreen] = useState('menu');
  const [sharedPuzzle, setSharedPuzzle] = useState(null);

  // Check URL for shared puzzle or speed challenge on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const puzzleData = params.get('puzzle');
    const challengeData = params.get('challenge');

    if (puzzleData) {
      try {
        const decoded = JSON.parse(atob(puzzleData));
        setSharedPuzzle(decoded);
        setScreen('solve');
      } catch (e) {
        // Invalid puzzle link, go to menu
      }
    } else if (challengeData) {
      try {
        const decoded = JSON.parse(atob(challengeData));
        setSharedPuzzle(decoded);
        setScreen('speed-solve');
      } catch (e) {
        // Invalid challenge link, go to menu
      }
    }
  }, []);

  const goToMenu = () => {
    setScreen('menu');
    setSharedPuzzle(null);
    // Clean URL
    window.history.replaceState({}, '', window.location.pathname);
  };

  return (
    <div className="app">
      {/* Crypto Balance - always visible */}
      <div className="crypto-bar">
        <span className="crypto-icon">&#9670;</span>
        <span className="crypto-amount">{balance.toLocaleString()}</span>
        <span className="crypto-label">COINS</span>
      </div>

      {screen === 'menu' && (
        <MainMenu
          onPlay={() => setScreen('campaign')}
          onCreate={() => setScreen('create')}
          onSpeed={() => setScreen('speed')}
          onMatrix={() => setScreen('matrix')}
          onChain={() => setScreen('chain')}
        />
      )}

      {screen === 'campaign' && (
        <Game
          onBack={goToMenu}
          addCoins={addCoins}
        />
      )}

      {screen === 'create' && (
        <CreatePuzzle
          onBack={goToMenu}
          balance={balance}
          removeCoins={removeCoins}
        />
      )}

      {screen === 'matrix' && (
        <MatrixHack
          onBack={goToMenu}
          addCoins={addCoins}
        />
      )}

      {screen === 'chain' && (
        <ChainHack
          onBack={goToMenu}
          addCoins={addCoins}
        />
      )}

      {screen === 'speed' && (
        <SpeedChallenge
          onBack={goToMenu}
          addCoins={addCoins}
        />
      )}

      {screen === 'solve' && sharedPuzzle && (
        <SolvePuzzle
          puzzle={sharedPuzzle}
          onBack={goToMenu}
          addCoins={addCoins}
          mode="timed"
        />
      )}

      {screen === 'speed-solve' && sharedPuzzle && (
        <SolvePuzzle
          puzzle={sharedPuzzle}
          onBack={goToMenu}
          addCoins={addCoins}
          mode="speed"
        />
      )}
    </div>
  );
}
