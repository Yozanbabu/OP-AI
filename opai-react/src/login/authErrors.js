/* Supabase auth error `code` -> friendly text. Unknown codes fall back to Supabase's own message. */
const MESSAGES = {
  invalid_credentials: 'Wrong email or password.',
  email_not_confirmed: 'Please verify your email first. We just sent you a new link.',
  user_already_exists: 'An account with that email already exists. Log in instead.',
  email_exists: 'An account with that email already exists. Log in instead.',
  weak_password: 'Choose a stronger password (at least 8 characters).',
  validation_failed: 'That email address looks invalid.',
  over_request_rate_limit: 'Too many attempts. Wait a minute and try again.',
  over_email_send_rate_limit: 'Too many emails sent. Wait a few minutes and try again.',
  provider_disabled: 'That sign-in method is not enabled yet (Supabase > Authentication > Providers).',
  signup_disabled: 'Sign-ups are turned off.',
  same_password: 'Choose a password different from your old one.',
};

export function authErrorText(e) {
  const code = (e && e.code) || '';
  if (MESSAGES[code]) return MESSAGES[code];
  if (e && /fetch|network/i.test(e.message || '')) return 'Network problem. Check your connection.';
  return (e && e.message) || 'Something went wrong.';
}
