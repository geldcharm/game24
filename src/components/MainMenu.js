import React from 'react';
import './MainMenu.css';

export default function MainMenu({ onPlay, onCreate, onSpeed, onMatrix, onChain }) {
  return (
    <div className="menu">
      <div className="menu-header">
        <p className="menu-tag">{'>'} CIPHER_CRACK v2.4</p>
        <h1 className="menu-title glitch" data-text="MAKE 24">MAKE 24</h1>
        <p className="menu-story">
          <span className="prompt">$</span> Underground crypto vault detected.
          Crack the encryption to steal the coins...<span className="cursor">_</span>
        </p>
      </div>

      <div className="menu-modes">
        <button className="mode-btn campaign-btn" onClick={onPlay}>
          <div className="mode-icon">&#9760;</div>
          <div className="mode-info">
            <h3>HACK THE VAULT</h3>
            <p>Crack encryption nodes. Steal 100 coins per node. Beat the trace timer.</p>
          </div>
          <span className="mode-arrow">{'>'}</span>
        </button>

        <button className="mode-btn create-btn" onClick={onCreate}>
          <div className="mode-icon">&#9878;</div>
          <div className="mode-info">
            <h3>PLANT A TRAP</h3>
            <p>Create a puzzle. Hide your coins inside. Share with friends to challenge them.</p>
          </div>
          <span className="mode-arrow">{'>'}</span>
        </button>

        <button className="mode-btn matrix-btn" onClick={onMatrix}>
          <div className="mode-icon">&#9608;</div>
          <div className="mode-info">
            <h3>MATRIX HACK</h3>
            <p>Binary rain incoming. Click the 1s and 0s before they hit the ground. Solve 24 to survive. 3 lives.</p>
          </div>
          <span className="mode-arrow">{'>'}</span>
        </button>

        <button className="mode-btn chain-btn" onClick={onChain}>
          <div className="mode-icon">&#9783;</div>
          <div className="mode-info">
            <h3>CHAIN HACK</h3>
            <p>Crack 5 nodes back-to-back in 1 minute. One wrong answer breaks the chain. Perfect run only.</p>
          </div>
          <span className="mode-arrow">{'>'}</span>
        </button>

        <button className="mode-btn speed-btn" onClick={onSpeed}>
          <div className="mode-icon">&#9889;</div>
          <div className="mode-info">
            <h3>SPEED HACK</h3>
            <p>Race the clock. Crack as fast as you can. Challenge friends to beat your time.</p>
          </div>
          <span className="mode-arrow">{'>'}</span>
        </button>
      </div>

      <div className="menu-footer">
        <p>// use +, -, x, / to make 24 from 4 numbers //</p>
      </div>
    </div>
  );
}
