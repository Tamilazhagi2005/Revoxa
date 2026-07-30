import React from 'react';
import logoIcon from '../assets/logo-icon.png';

const LoadingScreen = ({ message = 'Loading...' }) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '200px',
        padding: '30px',
        gap: '15px',
      }}
    >
      <img
        src={logoIcon}
        alt="Revoxa Loading Icon"
        style={{
          height: '54px',
          width: 'auto',
          objectFit: 'contain',
          animation: 'slowRotate 4s linear infinite',
        }}
      />
      <span
        style={{
          fontSize: '0.95rem',
          fontWeight: '600',
          color: 'var(--text-muted)',
          letterSpacing: '0.5px',
        }}
      >
        {message}
      </span>

      <style>{`
        @keyframes slowRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LoadingScreen;
