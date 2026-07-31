// src/components/PWAPrompt.jsx
import React, { useState, useEffect } from 'react';
import { Download, WifiOff, Wifi, X, Smartphone } from 'lucide-react';

const PWAPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showInstallBanner, setShowInstallBanner] = useState(false);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showOnlineToast, setShowOnlineToast] = useState(false);

  useEffect(() => {
    // 1. Listen for PWA Install Prompt
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // 2. Listen for Network Connectivity Status
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => {
      setIsOffline(false);
      setShowOnlineToast(true);
      setTimeout(() => setShowOnlineToast(false), 4000);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted PWA installation');
    }
    setDeferredPrompt(null);
    setShowInstallBanner(false);
  };

  return (
    <>
      {/* 🔴 Offline Banner */}
      {isOffline && (
        <div style={styles.offlineBanner}>
          <WifiOff size={18} />
          <span>You are offline. Showing cached campus listings.</span>
        </div>
      )}

      {/* 🟢 Online Restored Toast */}
      {showOnlineToast && !isOffline && (
        <div style={styles.onlineToast}>
          <Wifi size={18} />
          <span>You are back online! Synchronizing pending requests...</span>
        </div>
      )}

      {/* 📲 PWA Install Prompt Banner */}
      {showInstallBanner && deferredPrompt && (
        <div className="glass-card" style={styles.installCard}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={styles.appIconBadge}>
              <Smartphone size={20} color="white" />
            </div>
            <div>
              <strong style={{ fontSize: '0.92rem', color: 'var(--text-main)', display: 'block' }}>
                Install Revoxa App
              </strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Add to your Home Screen for faster offline access
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="btn-primary"
              onClick={handleInstallClick}
              style={{
                padding: '6px 14px',
                fontSize: '0.8rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                width: 'auto',
              }}
            >
              <Download size={14} /> Install
            </button>
            <button
              type="button"
              onClick={() => setShowInstallBanner(false)}
              style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

const styles = {
  offlineBanner: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#EF4444',
    color: '#ffffff',
    padding: '8px 16px',
    fontSize: '0.82rem',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    zIndex: 9999,
    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
  },
  onlineToast: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: '#16A34A',
    color: '#ffffff',
    padding: '8px 16px',
    fontSize: '0.82rem',
    fontWeight: '700',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    zIndex: 9999,
    animation: 'slideDown 0.3s ease-out',
  },
  installCard: {
    position: 'fixed',
    bottom: '75px',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'calc(100% - 32px)',
    maxWidth: '440px',
    padding: '12px 16px',
    backgroundColor: 'var(--surface-color)',
    border: '1.5px solid var(--primary-color)',
    borderRadius: '16px',
    boxShadow: 'var(--shadow-lg)',
    zIndex: 1050,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
  },
  appIconBadge: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    backgroundColor: 'var(--primary-color)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
};

export default PWAPrompt;
