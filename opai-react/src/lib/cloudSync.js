import { BASE, api } from './api.js';
import { supabase } from './supabase.js';

/* Makes every page's saved state follow the ACCOUNT instead of the browser.
   Pages keep using localStorage exactly as before; this layer
     1. on start, loads the signed-in user's documents from the backend into localStorage (server wins),
        and uploads any local-only keys once (first-time migration of this browser's data);
     2. afterwards mirrors every localStorage.setItem('opai-*') to PUT /data/<key> (debounced).
   If the backend can't be reached at start, sync stays OFF for this visit so stale local data can never
   overwrite the account's data. Logout wipes the local copy (see session.js). */
const SYNCED = /^opai-[a-z0-9-]+$/;
const SKIP = new Set(['opai-theme', 'opai-karna-v1']);
const isSynced = (k) => typeof k === 'string' && SYNCED.test(k) && !SKIP.has(k);

let token = null;
let owner = null;
const pending = new Map(); // key -> raw JSON string
let timer = null;
const rawSet = Storage.prototype.setItem;

async function put(key, raw, keepalive = false) {
  if (!token || localStorage.getItem('opai_uid') !== owner) return false;
  let value;
  try { value = JSON.parse(raw); } catch { return true; } // not JSON: nothing to store
  try {
    const res = await fetch(`${BASE}/data/${key}`, {
      method: 'PUT',
      keepalive,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    return res.ok || res.status === 413 || res.status === 422; // 413/422 will never succeed: drop
  } catch { return false; }
}

async function flush(keepalive = false) {
  clearTimeout(timer);
  if (!token) return;
  for (const [key, raw] of [...pending]) {
    if (await put(key, raw, keepalive)) { if (pending.get(key) === raw) pending.delete(key); }
  }
}

function queue(key, raw) {
  pending.set(key, raw);
  clearTimeout(timer);
  timer = setTimeout(() => flush(), 800);
}

export async function startCloudSync() {
  const { data } = await supabase.auth.getSession();
  token = data?.session?.access_token || null;
  owner = data?.session?.user?.id || null;
  if (!token || !owner || localStorage.getItem('opai_uid') !== owner) return false;
  supabase.auth.onAuthStateChange((_e, session) => {
    if (session?.user?.id !== owner) {
      token = null; pending.clear(); clearTimeout(timer);
      window.location.replace('/login');
    } else token = session.access_token;
  });
  window.addEventListener('storage', e => {
    if (e.key === 'opai_uid' && e.newValue !== owner) {
      token = null; pending.clear(); clearTimeout(timer); window.location.replace('/login');
    }
  });

  let remote;
  try { remote = await api('/data', { timeout: 6000 }); } catch { return false; } // offline/unconfigured: stay local

  if (!token || localStorage.getItem('opai_uid') !== owner) return false;
  const uploads = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const k = localStorage.key(i);
    if (isSynced(k) && !(k in remote)) uploads.push([k, localStorage.getItem(k)]);
  }
  for (const [k, v] of Object.entries(remote)) {
    if (isSynced(k)) rawSet.call(localStorage, k, JSON.stringify(v));
  }
  uploads.forEach(([k, v]) => queue(k, v));

  Storage.prototype.setItem = function setItem(k, v) {
    if (this === localStorage && isSynced(k) && (!token || localStorage.getItem('opai_uid') !== owner)) return;
    rawSet.call(this, k, v);
    if (this === localStorage && isSynced(k)) queue(k, String(v));
  };
  window.addEventListener('pagehide', () => flush(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(true); });
  return true;
}
