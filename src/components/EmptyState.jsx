import React from 'react';
import logoIcon from '../assets/logo-icon.png';

const EmptyState = ({ title = 'No items found', subtitle, actionButton }) => {
  return (
    <div
      className="glass-card"
      style={{
        padding: '40px 20px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        margin: '15px 0',
      }}
    >
      <img
        src={logoIcon}
        alt="Revoxa Icon"
        style={{
          height: '60px',
          width: 'auto',
          objectFit: 'contain',
          opacity: 0.75,
          marginBottom: '5px',
        }}
      />
      <h3 style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.15rem' }}>{title}</h3>
      {subtitle && (
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '320px' }}>
          {subtitle}
        </p>
      )}
      {actionButton && <div style={{ marginTop: '10px' }}>{actionButton}</div>}
    </div>
  );
};

export default EmptyState;
