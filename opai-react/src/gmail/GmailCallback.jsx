import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

/* Google sends the user here after consent. We hand code+state to the backend WITH the user's session, which is
   what proves the connection request belongs to the person who is signed in. */
export default function GmailCallback() {
  const [msg, setMsg] = useState('Connecting your Gmail\u2026');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const code = q.get('code');
    const state = q.get('state');
    if (q.get('error') || !code || !state) {
      setFailed(true);
      setMsg('Gmail connection was cancelled.');
      return;
    }
    api('/gmail/callback', { method: 'POST', body: { code, state } })
      .then(() => window.location.replace('/iit-mail?gmail=connected'))
      .catch((e) => { setFailed(true); setMsg(e.message || 'Could not connect Gmail.'); });
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui, sans-serif', textAlign: 'center', padding: 24 }}>
      <div>
        <p role="status">{msg}</p>
        {failed && <a href="/iit-mail">Back to IIT Mail</a>}
      </div>
    </div>
  );
}
