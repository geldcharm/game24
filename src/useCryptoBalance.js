import { useState, useEffect } from 'react';

const STORAGE_KEY = 'cipher_crack_crypto';

export default function useCryptoBalance() {
  const [balance, setBalance] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? parseInt(saved, 10) : 0;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, balance.toString());
  }, [balance]);

  const addCoins = (amount) => setBalance(b => b + amount);
  const removeCoins = (amount) => setBalance(b => Math.max(0, b - amount));

  return { balance, addCoins, removeCoins };
}
