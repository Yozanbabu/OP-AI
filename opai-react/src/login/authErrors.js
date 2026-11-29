const MESSAGES = {
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Sign-in was cancelled.',
  'auth/popup-blocked': 'The popup was blocked. Allow popups and try again.',
  'auth/unauthorized-domain': 'This domain is not authorized in Firebase (Authentication \u2192 Settings \u2192 Authorized domains).',
  'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase yet (Authentication \u2192 Sign-in method).',
  'auth/email-already-in-use': 'An account with that email already exists. Log in instead.',
  'auth/invalid-email': 'That email address looks invalid.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/user-not-found': 'No account with that email. Sign up instead.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': 'Network problem. Check your connection.',
};

/** Turns a Firebase error into text a person can act on. */
export function authErrorText(e) {
  const code = (e && e.code) || '';
  return MESSAGES[code] || (e && e.message) || 'Something went wrong.';
}
