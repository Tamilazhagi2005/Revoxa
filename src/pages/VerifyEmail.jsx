import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { auth, getActionCodeSettings } from '../firebase';
import { sendEmailVerification } from 'firebase/auth';
import { CheckCircle2, RefreshCw, ArrowLeft } from 'lucide-react';
import Toast from '../components/Toast';

const VerifyEmail = () => {
  const { currentUser } = useAppContext();
  const location = useLocation();
  const navigate = useNavigate();

  const [sending, setSending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [toast, setToast] = useState({ type: '', message: '' });

  const emailToDisplay =
    location.state?.email ||
    auth.currentUser?.email ||
    currentUser?.Email ||
    'your official college email';

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => setCooldown((prev) => Math.max(prev - 1, 0)), 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (!auth.currentUser) {
      setToast({
        type: 'warning',
        message: 'Session expired. Please log in to resend the verification email.',
      });
      return;
    }

    try {
      setSending(true);
      try {
        const dynamicSettings = getActionCodeSettings();
        await sendEmailVerification(auth.currentUser, dynamicSettings);
      } catch (vErr) {
        console.warn('Resend with dynamic settings failed, retrying default:', vErr);
        await sendEmailVerification(auth.currentUser);
      }
      setToast({
        type: 'success',
        message: 'Verification email resent! Please check your inbox and spam folder.',
      });
      setCooldown(60);
    } catch (err) {
      console.error('Resend verification failed:', err);
      if (err.code === 'auth/too-many-requests') {
        setToast({
          type: 'error',
          message: 'Too many requests. Please wait a moment before trying again.',
        });
      } else {
        setToast({
          type: 'error',
          message: 'Unable to resend verification email. Please try logging in again.',
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-container flex-row-center" style={{ minHeight: '100vh', paddingBottom: '20px' }}>
      <div
        className="glass-card"
        style={{
          padding: '36px 28px',
          width: '100%',
          maxWidth: '480px',
          textAlign: 'center',
        }}
      >
        {/* Success Animated Icon */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            backgroundColor: 'rgba(22, 163, 74, 0.12)',
            color: 'var(--primary-color)',
            marginBottom: '20px',
            boxShadow: '0 4px 12px rgba(22, 163, 74, 0.15)',
          }}
        >
          <CheckCircle2
            size={48}
            className="animated-success-icon"
            style={{
              animation: 'pulseScale 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
            }}
          />
        </div>

        {/* Title */}
        <h2 style={{ fontSize: '1.6rem', marginBottom: '12px' }}>Verification email sent</h2>

        {/* Email Address & Message */}
        <p style={{ color: 'var(--text-main)', lineHeight: '1.6', fontSize: '0.98rem', marginBottom: '8px' }}>
          We have sent a verification link to:
        </p>

        <div
          style={{
            backgroundColor: 'var(--light-green)',
            color: 'var(--primary-dark)',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            fontWeight: '700',
            fontSize: '1rem',
            wordBreak: 'break-all',
            marginBottom: '16px',
            border: '1px solid rgba(22, 163, 74, 0.25)',
          }}
        >
          {emailToDisplay}
        </div>

        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: '1.5', marginBottom: '28px' }}>
          Please check your inbox (or spam folder) and click the link to verify your email before logging in.
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <button
            className="btn-primary"
            onClick={handleResend}
            disabled={sending || cooldown > 0}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            {sending ? (
              <>
                <RefreshCw size={18} className="spin" /> Sending...
              </>
            ) : cooldown > 0 ? (
              `Resend available in ${cooldown}s`
            ) : (
              'Resend Email'
            )}
          </button>

          <button
            className="btn-secondary"
            onClick={() => navigate('/login')}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
          >
            <ArrowLeft size={18} /> Back to Login
          </button>
        </div>
      </div>

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />

      <style>{`
        .spin {
          animation: spinRotate 1s linear infinite;
        }
        @keyframes spinRotate {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes pulseScale {
          0% { transform: scale(0.6); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
};

export default VerifyEmail;
