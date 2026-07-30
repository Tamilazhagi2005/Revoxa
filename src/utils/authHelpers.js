export const COLLEGE_EMAIL_DOMAINS = ['@sonatech.ac.in'];

export const normalizeEmail = (value) => {
  if (!value || typeof value !== 'string') return '';
  return value.trim().toLowerCase();
};

export const isCollegeEmail = (email) => {
  const normalized = normalizeEmail(email);
  return COLLEGE_EMAIL_DOMAINS.some((domain) => normalized.endsWith(domain));
};

export const createActionCodeSettings = () => {
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://campuscycle-83a06.firebaseapp.com';
  return {
    url: `${origin}/verify-email`,
    handleCodeInApp: false,
  };
};

export const getAuthErrorMessage = (error) => {
  if (!error || !error.code) {
    return error?.message || 'An unexpected error occurred. Please try again.';
  }

  switch (error.code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Try logging in instead.';
    case 'auth/invalid-email':
      return 'The email address format is invalid. Please check your email.';
    case 'auth/weak-password':
      return 'Your password is too weak. Use at least 8 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/user-not-found':
      return 'No account found with that email. Please sign up first.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support if this is an error.';
    case 'auth/invalid-continue-uri':
    case 'auth/unauthorized-continue-uri':
      return 'Email verification link configuration issue. Account created successfully.';
    default:
      return error.message || 'Authentication failed. Please try again later.';
  }
};

