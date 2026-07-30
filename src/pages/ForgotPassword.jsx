import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase';
import { isCollegeEmail, normalizeEmail } from '../utils/authHelpers';
import CountdownTimer from '../components/CountdownTimer';
import Toast from '../components/Toast';
import { KeyRound, ArrowLeft, CheckCircle2, Mail, RefreshCw } from 'lucide-react';
import logoHorizontal from '../assets/logo-horizontal.png';

const STORAGE_KEY_EXPIRY = 'resetPasswordExpiry';
const STORAGE_KEY_EMAIL = 'resetPasswordEmail';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sentEmail, setSentEmail] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [timerActive, setTimerActive] = useState(false);
  const [expiryTimestamp, setExpiryTimestamp] = useState(null);
  const [toast, setToast] = useState({ type: '', message: '' });

  // Restore timer state from localStorage on initial render
  useEffect(() => {
    const storedExpiry = localStorage.getItem(STORAGE_KEY_EXPIRY);
    const storedEmail = localStorage.getItem(STORAGE_KEY_EMAIL);

    if (storedEmail) {
      setSentEmail(storedEmail);
      setEmail(storedEmail);
    }

    if (storedExpiry) {
      const expiry = parseInt(storedExpiry, 10);
      const remainingSeconds = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));

      if (remainingSeconds > 0) {
        setExpiryTimestamp(expiry);
        setIsSuccess(true);
        setTimerActive(true);
      } else {
        localStorage.removeItem(STORAGE_KEY_EXPIRY);
        setTimerActive(false);
        if (storedEmail) {
          setIsSuccess(true);
        }
      }
    }
  }, []);

  const handleSendResetEmail = async (targetEmail) => {
    // Prevent duplicate rapid requests
    if (loading) return false;

    // 1. Normalize the email before validation (trim + lowercase)
    const emailToUse = normalizeEmail(targetEmail);

    // 2. Validate empty email
    if (!emailToUse) {
      setError('Please enter your official college email.');
      return false;
    }

    // 3. Validate college email domain
    if (!isCollegeEmail(emailToUse)) {
      setError('Please enter your official college email.');
      return false;
    }

    if (!isFirebaseConfigured) {
      setError('Firebase is not configured properly.');
      return false;
    }

    setError('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, emailToUse);

      const newExpiry = Date.now() + 120 * 1000;
      localStorage.setItem(STORAGE_KEY_EXPIRY, newExpiry.toString());
      localStorage.setItem(STORAGE_KEY_EMAIL, emailToUse);

      setExpiryTimestamp(newExpiry);
      setSentEmail(emailToUse);
      setIsSuccess(true);
      setTimerActive(true);
      setToast({
        type: 'success',
        message: 'If an account exists, a reset link has been sent.',
      });
      return true;
    } catch (err) {
      // Log Firebase errors ONLY in developer console for security
      console.error('Firebase password reset error:', err);

      // Prevent Email Enumeration:
      // If user-not-found, treat response identically to success so attackers cannot probe emails
      if (err.code === 'auth/user-not-found') {
        const newExpiry = Date.now() + 120 * 1000;
        localStorage.setItem(STORAGE_KEY_EXPIRY, newExpiry.toString());
        localStorage.setItem(STORAGE_KEY_EMAIL, emailToUse);

        setExpiryTimestamp(newExpiry);
        setSentEmail(emailToUse);
        setIsSuccess(true);
        setTimerActive(true);
        return true;
      } else if (err.code === 'auth/invalid-email') {
        // Detailed error for invalid email format
        setError('Please enter a valid college email.');
      } else if (err.code === 'auth/too-many-requests') {
        // Detailed error for rate limiting
        setError('Too many attempts. Please wait before trying again.');
      } else if (err.code === 'auth/network-request-failed') {
        // Detailed error for network connection failure
        setError('Check your internet connection.');
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading || (isSuccess && timerActive)) return;
    handleSendResetEmail(email);
  };

  const handleResend = () => {
    if (loading || timerActive) return;
    handleSendResetEmail(sentEmail || email);
  };

  const handleTimerComplete = () => {
    localStorage.removeItem(STORAGE_KEY_EXPIRY);
    setTimerActive(false);
  };

  return (
    <div
      className="page-container flex-row-center"
      style={{ minHeight: '100vh', paddingBottom: '20px' }}
    >
      <div
        className="glass-card"
        style={{ padding: '30px', width: '100%', maxWidth: '420px' }}
      >
        {/* Navigation Link Back to Login */}
        <div style={{ marginBottom: '20px' }}>
          <Link
            to="/login"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: 'var(--text-muted)',
              fontSize: '0.9rem',
              fontWeight: '500',
              textDecoration: 'none',
              transition: 'color 0.2s ease',
            }}
            aria-label="Back to Login"
          >
            <ArrowLeft size={18} /> Back to Login
          </Link>
        </div>

        {/* Header Section */}
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
            <img
              src={logoHorizontal}
              alt="Revoxa Logo"
              style={{ height: '65px', width: 'auto', objectFit: 'contain' }}
            />
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: isSuccess
                ? 'rgba(56, 161, 105, 0.12)'
                : 'rgba(47, 138, 74, 0.12)',
              color: isSuccess ? 'var(--success)' : 'var(--primary-color)',
              borderRadius: '50%',
              width: '64px',
              height: '64px',
              marginBottom: '15px',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            {isSuccess ? (
              <CheckCircle2
                size={36}
                className="animated-success-icon"
                style={{
                  animation: 'pulseScale 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards',
                }}
              />
            ) : (
              <KeyRound size={32} />
            )}
          </div>

          <h2 style={{ fontSize: '1.5rem', marginBottom: '8px' }}>
            {isSuccess ? 'Reset Link Sent' : 'Forgot Password'}
          </h2>
          <p
            style={{
              color: 'var(--text-muted)',
              fontSize: '0.9rem',
              lineHeight: '1.4',
            }}
          >
            {isSuccess
              ? 'Check your inbox for instructions to reset your password.'
              : 'Enter your official college email address to receive a password reset link.'}
          </p>
        </div>

        {/* Success Card or Request Form */}
        {isSuccess ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div
              style={{
                backgroundColor: 'rgba(56, 161, 105, 0.08)',
                border: '1px solid rgba(56, 161, 105, 0.3)',
                borderRadius: 'var(--radius-md)',
                padding: '16px',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontWeight: '600',
                  color: 'var(--success)',
                  marginBottom: '8px',
                  fontSize: '0.95rem',
                  lineHeight: '1.4',
                }}
              >
                If an account exists for this email, a password reset link has been sent.
              </div>
              <p
                style={{
                  fontSize: '0.88rem',
                  color: 'var(--text-main)',
                  marginBottom: '8px',
                }}
              >
                Target email:
              </p>
              <div
                style={{
                  fontWeight: '700',
                  color: 'var(--primary-dark)',
                  wordBreak: 'break-all',
                  fontSize: '0.92rem',
                  padding: '6px 12px',
                  backgroundColor: 'var(--surface-color)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                  marginBottom: '10px',
                  display: 'inline-block',
                }}
              >
                <Mail size={14} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                {sentEmail}
              </div>
              <p
                style={{
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                  fontStyle: 'italic',
                }}
              >
                Please check your Inbox and Spam folder.
              </p>
            </div>

            {/* Resend & Countdown Section */}
            <div style={{ textAlign: 'center' }}>
              {timerActive ? (
                <div
                  style={{
                    color: 'var(--text-muted)',
                    fontSize: '0.9rem',
                    marginBottom: '15px',
                    fontWeight: '500',
                  }}
                >
                  You can resend the email in{' '}
                  <span
                    style={{
                      color: 'var(--primary-color)',
                      fontWeight: '700',
                      fontFamily: 'monospace',
                      fontSize: '1rem',
                    }}
                  >
                    <CountdownTimer
                      expiryTimestamp={expiryTimestamp}
                      onComplete={handleTimerComplete}
                      isActive={timerActive}
                    />
                  </span>
                </div>
              ) : (
                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                  Didn't receive the email?
                </div>
              )}

              <button
                type="button"
                className={timerActive ? 'btn-secondary' : 'btn-primary'}
                onClick={handleResend}
                disabled={loading || timerActive}
                style={{
                  opacity: timerActive || loading ? 0.65 : 1,
                  cursor: timerActive || loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  width: '100%',
                }}
                aria-label="Resend Reset Link"
              >
                {loading ? (
                  <>
                    <RefreshCw size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                    Sending...
                  </>
                ) : (
                  `Resend Reset Link`
                )}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}
          >
            <div>
              <label
                htmlFor="forgot-password-email"
                style={{
                  display: 'block',
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: 'var(--text-main)',
                  marginBottom: '6px',
                }}
              >
                Official College Email
              </label>
              <input
                id="forgot-password-email"
                type="email"
                autoFocus
                placeholder="Enter your official college email"
                className="input-field"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError('');
                }}
                disabled={loading}
                required
                aria-required="true"
                aria-describedby={error ? 'email-error' : undefined}
              />
              {error && (
                <div id="email-error" className="error-text" style={{ marginTop: '6px' }}>
                  {error}
                </div>
              )}
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{
                marginTop: '8px',
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
              }}
              disabled={loading}
              aria-label="Send Reset Link"
            >
              {loading ? (
                <>
                  <RefreshCw size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                  Sending...
                </>
              ) : (
                'Send Reset Link'
              )}
            </button>
          </form>
        )}

        <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>Remember your password? </span>
          <Link to="/login" style={{ fontWeight: '600', fontSize: '0.88rem' }}>
            Login
          </Link>
        </div>
      </div>

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />

      <style>{`
        @keyframes pulseScale {
          0% { transform: scale(0.5); opacity: 0; }
          60% { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default ForgotPassword;
