import React, { useState, useEffect } from 'react';

const formatTime = (totalSeconds) => {
  const minutes = Math.floor(Math.max(0, totalSeconds) / 60);
  const seconds = Math.max(0, totalSeconds) % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}`;
};

const CountdownTimer = ({ expiryTimestamp, onComplete, isActive = true }) => {
  const calculateRemaining = () => {
    if (!expiryTimestamp) return 0;
    return Math.max(0, Math.ceil((expiryTimestamp - Date.now()) / 1000));
  };

  const [secondsLeft, setSecondsLeft] = useState(calculateRemaining);

  useEffect(() => {
    setSecondsLeft(calculateRemaining());
  }, [expiryTimestamp, isActive]);

  useEffect(() => {
    if (!isActive || !expiryTimestamp) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((expiryTimestamp - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        if (onComplete) onComplete();
      }
    };

    tick();
    const timerId = setInterval(tick, 1000);
    return () => clearInterval(timerId);
  }, [expiryTimestamp, isActive, onComplete]);

  return <span>{formatTime(secondsLeft)}</span>;
};

export default CountdownTimer;
