import useAuthForm from './useAuthForm.js';

function GoogleLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function AuthCard() {
  const { mode, fields, msg, busy, changeMode, setField, onGoogle, onSubmit, onForgot } = useAuthForm();
  const up = mode === 'up';
  const reset = mode === 'reset';

  return (
    <div className="card">
      <h1 id="title">{reset ? 'Set a new password' : up ? 'Create your account' : 'Welcome back'}</h1>
      <p id="sub" className="sub">
        {reset ? 'Pick a new password for your OPAI account.' : up ? 'Start planning exams, projects and applications in one place.' : 'Log in to open your workspace.'}
      </p>

      {!reset && (<>
      <div className="tabs" role="tablist">
        <button id="tab-in" role="tab" className={`tab${up ? '' : ' on'}`} aria-selected={!up} type="button" onClick={() => changeMode('in')}>
          Log in
        </button>
        <button id="tab-up" role="tab" className={`tab${up ? ' on' : ''}`} aria-selected={up} type="button" onClick={() => changeMode('up')}>
          Sign up
        </button>
      </div>

      <button id="google" type="button" className="g" disabled={busy} onClick={onGoogle}>
        <GoogleLogo /> Continue with Google
      </button>

      <div className="or"><span />or with email<span /></div>
      </>)}

      <form id="form" noValidate onSubmit={onSubmit}>
        {up && (
          <label>
            <span>Full name</span>{' '}
            <input id="name" type="text" autoComplete="name" placeholder="Your name" value={fields.name} onChange={setField('name')} />
          </label>
        )}

        {!reset && (<label>
          <span>Email</span>{' '}
          <input id="email" type="email" autoComplete="email" required placeholder="you@college.edu" value={fields.email} onChange={setField('email')} />
        </label>)}

        <label>
          <span>{reset ? 'New password' : 'Password'}</span>{' '}
          <input
            id="pw"
            type="password"
            autoComplete={up || reset ? 'new-password' : 'current-password'}
            required
            minLength={8}
            placeholder="At least 8 characters"
            value={fields.pw}
            onChange={setField('pw')}
          />
        </label>

        {(up || reset) && (
          <label>
            <span>Confirm password</span>{' '}
            <input id="pw2" type="password" autoComplete="new-password" placeholder="Repeat your password" value={fields.pw2} onChange={setField('pw2')} />
          </label>
        )}

        {!up && !reset && (
          <div className="frow">
            <button type="button" id="forgot" onClick={onForgot}>Forgot password?</button>
          </div>
        )}

        <p id="msg" role="alert" className={`msg ${msg.ok ? 'ok' : 'err'}`}>{msg.text}</p>
        <button id="submit" type="submit" disabled={busy}>{reset ? 'Update password' : up ? 'Create account' : 'Log in'}</button>
      </form>

      <p className="legal">
        By continuing you agree to the <a href="/terms.html">Terms</a> and <a href="/privacy.html">Privacy Policy</a>.
      </p>
    </div>
  );
}
