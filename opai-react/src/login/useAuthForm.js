import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth } from '../lib/firebase.js';
import { authErrorText } from './authErrors.js';
import { getInitialMode, getNext, isLogout } from './params.js';

const NEXT = getNext();
const LOADING = 'Sign-in service is still loading. Try again in a moment.';
const INIT_FAILED = 'Could not load the sign-in service. Check your connection and reload.';

/* Remember who signed in so the rest of the app can show their avatar/email straight away. */
function rememberUser(user) {
  try {
    localStorage.setItem('opai_sc_email', (user.email || '').toLowerCase());
    localStorage.setItem('opai_sc_photo', user.photoURL || '');
    localStorage.setItem('opa_session', 'google');
  } catch (e) {
    /* storage blocked: the app will just fetch the profile itself */
  }
}

/* New accounts go through onboarding first, then on to the page they asked for. */
function goToApp(fresh) {
  window.location.replace(fresh ? `onboarding.html?next=${encodeURIComponent(NEXT)}` : NEXT);
}

/**
 * All state and behaviour for the login / sign-up card.
 * The component that renders it stays purely presentational.
 */
export default function useAuthForm() {
  const [mode, setMode] = useState(getInitialMode); // 'in' | 'up'
  const [fields, setFields] = useState({ name: '', email: '', pw: '', pw2: '' });
  const [msg, setMsg] = useState(() => ({ text: auth ? '' : INIT_FAILED, ok: false }));
  const [busy, setBusy] = useState(false);

  /* The auth-state listener below outlives any single render, so it reads `busy` through a ref. */
  const busyRef = useRef(false);
  const lock = useCallback((on) => {
    busyRef.current = on;
    setBusy(on);
  }, []);

  const say = useCallback((text, ok = false) => setMsg({ text: text || '', ok }), []);

  const changeMode = useCallback(
    (m) => {
      setMode(m);
      say('');
    },
    [say]
  );

  const setField = (name) => (e) => {
    const { value } = e.target;
    setFields((f) => ({ ...f, [name]: value }));
  };

  const finish = useCallback(
    (user, fresh) => {
      rememberUser(user);
      say('Signed in. Opening your workspace\u2026', true);
      goToApp(fresh);
    },
    [say]
  );

  /* The API only accepts verified emails (Google sign-in always is). An unverified password account used to be
     sent straight into the app, where every call answered 401 and the page bounced back here in a loop. */
  const needVerify = useCallback(
    async (user) => {
      const to = user.email;
      try {
        await sendEmailVerification(user);
      } catch (e) {
        /* ignore: logging in again sends a fresh link */
      }
      await signOut(auth);
      lock(false);
      changeMode('in');
      setFields((f) => ({ ...f, email: to || '' }));
      say(`Almost there: we sent a verification link to ${to}. Open it, then log in here. (Check spam if you do not see it.)`, true);
    },
    [lock, changeMode, say]
  );

  /* Already signed in? Skip the form. (Not after an explicit logout: that clears the Firebase session first.) */
  useEffect(() => {
    if (!auth) return undefined;
    return onAuthStateChanged(auth, (user) => {
      if (!user || busyRef.current || isLogout()) return;
      if (!user.emailVerified) return; // password account not verified yet: stay on the form

      const now = Date.now();
      let recent = [];
      try {
        recent = JSON.parse(sessionStorage.getItem('opai_skip') || '[]').filter((t) => now - t < 30000);
      } catch (e) {
        recent = [];
      }
      if (recent.length >= 2) {
        /* the app keeps sending us back: the session is not accepted, so stop looping */
        try {
          sessionStorage.removeItem('opai_skip');
        } catch (e) {
          /* ignore */
        }
        signOut(auth).then(() => say('Your session could not be confirmed. Please log in again.'));
        return;
      }
      recent.push(now);
      try {
        sessionStorage.setItem('opai_skip', JSON.stringify(recent));
      } catch (e) {
        /* ignore */
      }
      finish(user, false);
    });
  }, [finish, say]);

  const onGoogle = async () => {
    if (busyRef.current || !auth) {
      say(auth ? '' : LOADING);
      return;
    }
    lock(true);
    say('');
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const result = await signInWithPopup(auth, provider);
      finish(result.user, Boolean(getAdditionalUserInfo(result)?.isNewUser));
    } catch (e) {
      lock(false);
      say(authErrorText(e));
    }
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    if (busyRef.current) return;
    if (!auth) {
      say(LOADING);
      return;
    }
    const email = fields.email.trim();
    const pw = fields.pw;
    if (!email || !pw) {
      say('Enter your email and password.');
      return;
    }

    if (mode === 'up') {
      if (pw.length < 6) {
        say('Password must be at least 6 characters.');
        return;
      }
      if (pw !== fields.pw2) {
        say('Passwords do not match.');
        return;
      }
      lock(true);
      say('');
      try {
        const { user } = await createUserWithEmailAndPassword(auth, email, pw);
        const name = fields.name.trim();
        if (name) await updateProfile(user, { displayName: name });
        await needVerify(user);
      } catch (e) {
        lock(false);
        say(authErrorText(e));
      }
    } else {
      lock(true);
      say('');
      try {
        const { user } = await signInWithEmailAndPassword(auth, email, pw);
        if (!user.emailVerified) await needVerify(user);
        else finish(user, false);
      } catch (e) {
        lock(false);
        say(authErrorText(e));
      }
    }
  };

  const onForgot = async () => {
    const email = fields.email.trim();
    if (!email) {
      say('Type your email above first, then press "Forgot password?".');
      return;
    }
    if (!auth) {
      say('Sign-in service is still loading.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      say('Password reset email sent. Check your inbox.', true);
    } catch (e) {
      say(authErrorText(e));
    }
  };

  return { mode, fields, msg, busy, changeMode, setField, onGoogle, onSubmit, onForgot };
}
