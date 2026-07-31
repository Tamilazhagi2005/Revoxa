import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { auth, db, isFirebaseConfigured } from '../firebase';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import Toast from '../components/Toast';
import { getAuthErrorMessage, normalizeEmail } from '../utils/authHelpers';
import logoHorizontal from '../assets/logo-horizontal.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ type: '', message: '' });

  const { setCurrentUser } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.state?.error) {
      setError(location.state.error);
    }
  }, [location.state]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setToast({ type: '', message: '' });

    if (!isFirebaseConfigured) {
      setError('Firebase is not configured. Contact the administrator.');
      return;
    }

    setLoading(true);

    try {
      const normalizedEmail = normalizeEmail(email);
      const userCredential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const { user } = userCredential;

      // Reload user from Firebase auth servers to ensure emailVerified status is up to date
      await user.reload();

      // STRICT VERIFICATION CHECK:
      // If email is NOT verified, immediately sign out and block access.
      if (!user.emailVerified) {
        await signOut(auth);
        setCurrentUser(null);
        setError('Please verify your college email before logging in.');
        return;
      }

      // Sync with Firestore profile
      const userDocRef = doc(db, 'Users', user.uid);
      const userDocSnap = await getDoc(userDocRef);
      let userData = userDocSnap.exists() ? userDocSnap.data() : null;

      // Auto-heal missing profile
      if (!userData) {
        userData = {
          UserID: user.uid,
          Name: user.displayName || normalizedEmail.split('@')[0] || 'User',
          Email: normalizedEmail,
          VerifiedCollegeEmail: true,
          SellerRating: 5.0,
          ItemsReused: 0,
          PointsEarned: 0,
          ItemsSold: 0,
          CreatedAt: new Date().toISOString(),
        };
        try {
          await setDoc(userDocRef, userData);
        } catch (createErr) {
          console.warn('Failed to auto-create missing user doc:', createErr);
        }
      } else if (!userData.VerifiedCollegeEmail) {
        try {
          await updateDoc(userDocRef, { VerifiedCollegeEmail: true });
          userData.VerifiedCollegeEmail = true;
        } catch (updateError) {
          console.warn('Failed to update VerifiedCollegeEmail state in Firestore:', updateError);
        }
      }

      const sessionUser = {
        UserID: user.uid,
        Email: user.email || normalizedEmail,
        Name: userData?.Name || user.displayName || normalizedEmail,
        VerifiedCollegeEmail: true,
        SellerRating: userData?.SellerRating || 5.0,
        Department: userData?.Department || '',
        GraduatingYear: userData?.GraduatingYear || '',
        ...userData,
      };

      setCurrentUser(sessionUser);
      navigate('/home');
    } catch (err) {
      console.error('Login error:', err);
      setError(getAuthErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container flex-row-center" style={{ minHeight: '100vh', paddingBottom: '20px' }}>
      <div className="glass-card" style={{ padding: '30px', width: '100%', maxWidth: '400px' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '15px' }}>
            <img
              src={logoHorizontal}
              alt="Revoxa Logo"
              style={{ height: '90px', width: 'auto', objectFit: 'contain' }}
            />
          </div>
          <h2 style={{ margin: '0 0 6px 0', fontSize: '1.4rem' }}>Welcome to Revoxa</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
            Continue your sustainable journey.
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div>
            <input
              type="email"
              placeholder="College Email"
              className="input-field"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <input
              type="password"
              placeholder="Password"
              className="input-field"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div style={{ textAlign: 'right', marginTop: '6px' }}>
              <Link
                to="/forgot-password"
                style={{ fontSize: '0.85rem', color: 'var(--primary-color)', fontWeight: '500' }}
              >
                Forgot Password?
              </Link>
            </div>
          </div>

          {error && (
            <div
              className="error-text"
              style={{
                textAlign: 'center',
                padding: '10px 12px',
                backgroundColor: 'rgba(229, 62, 62, 0.1)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid rgba(229, 62, 62, 0.3)',
                fontWeight: '500',
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary" style={{ marginTop: '10px' }} disabled={loading}>
            {loading ? 'Checking credentials...' : 'Login'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Don't have an account? </span>
          <Link to="/signup" style={{ fontWeight: '600' }}>Sign up</Link>
        </div>
      </div>

      <Toast
        type={toast.type}
        message={toast.message}
        onClose={() => setToast({ type: '', message: '' })}
      />
    </div>
  );
};

export default Login;
