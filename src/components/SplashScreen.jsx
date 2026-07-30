import React, { useState, useEffect } from 'react';
import logoIcon from '../assets/logo-icon.png';

const SplashScreen = ({ onFinish }) => {
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFading(true);
    }, 1200);

    const finishTimer = setTimeout(() => {
      if (onFinish) onFinish();
    }, 1500);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 9999,
        background: 'linear-gradient(135deg, #166534 0%, #16A34A 50%, #22C55E 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#ffffff',
        opacity: fading ? 0 : 1,
        transition: 'opacity 0.3s ease-out',
        pointerEvents: fading ? 'none' : 'auto',
      }}
    >
      <div style={{ textAlign: 'center', padding: '20px' }}>
        <img
          src={logoIcon}
          alt="Revoxa Icon"
          style={{
            height: '120px',
            width: 'auto',
            objectFit: 'contain',
            marginBottom: '20px',
            filter: 'drop-shadow(0 8px 16px rgba(0,0,0,0.2))',
            animation: 'pulseGlow 2s ease-in-out infinite alternate',
          }}
        />
        <h1
          style={{
            fontSize: '2.8rem',
            fontWeight: '900',
            letterSpacing: '2px',
            margin: '0 0 10px 0',
            color: '#ffffff',
            textShadow: '0 2px 8px rgba(0,0,0,0.2)',
          }}
        >
          REVOXA
        </h1>
        <p
          style={{
            fontSize: '1rem',
            fontWeight: '600',
            letterSpacing: '3px',
            color: '#DCFCE7',
            textTransform: 'uppercase',
            margin: 0,
            opacity: 0.9,
          }}
        >
          Reuse • Reduce • Reimagine
        </p>
      </div>

      <style>{`
        @keyframes pulseGlow {
          from { transform: scale(1); filter: drop-shadow(0 6px 12px rgba(0,0,0,0.2)); }
          to { transform: scale(1.06); filter: drop-shadow(0 12px 24px rgba(132,204,22,0.4)); }
        }
      `}</style>
    </div>
  );
};

export default SplashScreen;
