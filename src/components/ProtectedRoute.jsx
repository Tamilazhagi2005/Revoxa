import React, { useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { auth } from '../firebase';
import { signOut } from 'firebase/auth';

const ProtectedRoute = ({ children }) => {
  const { currentUser, authInitializing, setCurrentUser } = useAppContext();

  const isEmailVerified = Boolean(
    currentUser?.VerifiedCollegeEmail && auth.currentUser?.emailVerified
  );

  useEffect(() => {
    if (!authInitializing && currentUser && !isEmailVerified) {
      signOut(auth).catch((err) => console.warn('Sign out on protected route redirect failed:', err));
      setCurrentUser(null);
    }
  }, [authInitializing, currentUser, isEmailVerified, setCurrentUser]);

  if (authInitializing) {
    return (
      <div className="page-container flex-row-center" style={{ minHeight: '100vh' }}>
        <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Checking authentication...</div>
      </div>
    );
  }

  if (!currentUser || !isEmailVerified) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ error: 'Please verify your college email before logging in.' }}
      />
    );
  }

  return children;
};

export default ProtectedRoute;
