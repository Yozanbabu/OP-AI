import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { adoptUser } from '../lib/session.js';
import { authErrorText } from './authErrors.js';
import { getInitialMode, getNext, isLogout } from './params.js';

const NEXT = getNext();
const MIN_PW = 8;
const INIT_FAILED = 'Sign-in is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then reload.';
/* A password-recovery email opens this page with #...type=recovery: show the "new password" form, not the app. */
/* If Google/Supabase sent us back with an error (?error_description=... or #error_description=...), show it
   instead of silently drawing the empty form again. Read once, at load, before supabase-js cleans the URL. */
const URL_ERROR = (() => {
  try {
    const q = new URLSearchParams(window.location.search);
    const h = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    return (q.get('error_description') || h.get('error_description') || '').replace(/\+/g, ' ');
  } catch (e) {
    return '';
  }
})();
const IS_RECOVERY = typeof window !== 'undefined' && /type=recovery/.test(window.location.hash);

function goToApp() {
  window.location.replace(`/${NEXT}`);
}

/**
 * All state and behaviour for the login / sign-up / reset card. The component that renders it stays presentational.
 * Modes: 'in' | 'up' | 'reset' (choose a new password after the emailed link).
 */
export default function useAuthForm() {
  const [mode, setMode] = useState(() => (IS_RECOVERY ? 'reset' : getInitialMode()));
  const [fields, setFields] = useState({ name: '', email: '', pw: '', pw2: '' });
  const [msg, setMsg] = useState(() => ({ text: supabase ? (IS_RECOVERY ? 'Choose a new password.' : URL_ERROR) : INIT_FAILED, ok: IS_RECOVERY }));
  const [busy, setBusy] = useState(false);

  const busyRef = useRef(false);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const lock = useCallback((on) => {
    busyRef.current = on;
    setBusy(on);
  }, []);
  const say = useCallback((text, ok = false) => setMsg({ text: text || '', ok }), []);
  const changeMode = useCallback((m) => { setMode(m); say(''); }, [say]);
  const setField = (name) => (e) => {
    const { value } = e.target;
    setFields((f) => ({ ...f, [name]: value }));
  };

  const finish = useCallback((user) => {
    adoptUser(user);
    say('Signed in. Opening your workspace\u2026', true);
    goToApp();
  }, [say]);

  /* Already signed in (or just back from Google)? Skip the form. Not after an explicit logout, not while resetting. */
  useEffect(() => {
    if (!supabase) return undefined;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        changeMode('reset');
        say('Choose a new password.', true);
        return;
      }
      if (!session || busyRef.current || isLogout() || modeRef.current === 'reset') return;
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') finish(session.user);
    });
    return () => data.subscription.unsubscribe();
  }, [finish, say, changeMode]);

  const onGoogle = async () => {
    if (busyRef.current || !supabase) return say(supabase ? '' : INIT_FAILED);
    lock(true);
    say('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/login`, queryParams: { prompt: 'select_account' } },
    });
    if (error) { lock(false); say(authErrorText(error)); } // on success the browser leaves for Google
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (busyRef.current) return;
    if (!supabase) return say(INIT_FAILED);
    const email = fields.email.trim();
    const pw = fields.pw;

    if (mode === 'reset') {
      if (pw.length < MIN_PW) return say(`Password must be at least ${MIN_PW} characters.`);
      if (pw !== fields.pw2) return say('Passwords do not match.');
      lock(true);
      const { error } = await supabase.auth.updateUser({ password: pw });
      lock(false);
      if (error) return say(authErrorText(error));
      await supabase.auth.signOut();
      setFields((f) => ({ ...f, pw: '', pw2: '' }));
      window.history.replaceState(null, '', '/login');
      changeMode('in');
      return say('Password updated. Log in with your new password.', true);
    }

    if (!email || !pw) return say('Enter your email and password.');

    if (mode === 'up') {
      if (pw.length < MIN_PW) return say(`Password must be at least ${MIN_PW} characters.`);
      if (pw !== fields.pw2) return say('Passwords do not match.');
      lock(true);
      say('');
      const { data, error } = await supabase.auth.signUp({
        email,
        password: pw,
        options: { data: { full_name: fields.name.trim() }, emailRedirectTo: `${window.location.origin}/login` },
      });
      lock(false);
      if (error) return say(authErrorText(error));
      if (data.session) {
        /* Supabase "Confirm email" is OFF: refuse to run unverified accounts. Turn it ON in the dashboard. */
        await supabase.auth.signOut();
        return say('This project allows unverified sign-ups. Enable "Confirm email" in Supabase > Authentication.');
      }
      changeMode('in');
      setFields((f) => ({ ...f, pw: '', pw2: '' }));
      return say(`We sent a verification link to ${email}. Open it, then log in here. (Check spam.)`, true);
    }

    lock(true);
    say('');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password: pw });
    if (error) {
      lock(false);
      if (error.code === 'email_not_confirmed') {
        await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${window.location.origin}/login` } });
      }
      return say(authErrorText(error));
    }
    finish(data.user);
  };

  const onForgot = async () => {
    const email = fields.email.trim();
    if (!email) return say('Type your email above first, then press "Forgot password?".');
    if (!supabase) return say(INIT_FAILED);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
    /* Same message whether or not the account exists, so nobody can probe which emails are registered. */
    say(error && error.code === 'over_email_send_rate_limit' ? authErrorText(error) : 'If that account exists, a reset link is on its way.', !error);
  };

  return { mode, fields, msg, busy, changeMode, setField, onGoogle, onSubmit, onForgot };
}
