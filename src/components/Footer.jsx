import React from 'react';
import { Link } from 'react-router-dom';
import logoHorizontal from '../assets/logo-horizontal.png';

const Footer = () => {
  return (
    <footer
      style={{
        marginTop: '40px',
        padding: '30px 20px',
        textAlign: 'center',
        borderTop: '1px solid var(--border-color)',
        backgroundColor: 'var(--surface-color)',
        borderRadius: 'var(--radius-md) var(--radius-md) 0 0',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        <Link to="/home" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none' }}>
          <img
            src={logoHorizontal}
            alt="Revoxa Logo"
            style={{ height: '36px', width: 'auto', objectFit: 'contain' }}
          />
        </Link>

        <div
          style={{
            fontSize: '0.82rem',
            fontWeight: '700',
            color: 'var(--primary-color)',
            letterSpacing: '1.5px',
            textTransform: 'uppercase',
          }}
        >
          Reuse • Reduce • Reimagine
        </div>

        <div style={{ marginTop: '5px', fontSize: '0.85rem' }}>
          <Link to="/about" style={{ color: 'var(--primary-color)', fontWeight: '600', textDecoration: 'none' }}>
            About Revoxa Mission
          </Link>
        </div>

        <div
          style={{
            marginTop: '8px',
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          © 2026 Revoxa. All Rights Reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
