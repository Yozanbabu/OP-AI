import { supabase } from './supabase.js';

/* Browser-side copies of a user's data (the pages cache in localStorage under "opai-*") must never survive
   a logout or an account switch, or the next person on this browser would see them. */
const KEEP = new Set(['opai-theme']);

export function clearUserCache() {
  try {
    Object.keys(localStorage)
      .filter((k) => (k.startsWith('opai-') || k.startsWith('opai_') || k === 'opa_session') && !KEEP.has(k))
      .forEach((k) => localStorage.removeItem(k));
    sessionStorage.clear();
  } catch (e) {
    /* storage blocked */
  }
}

/* Call right after sign-in. If a different account was last used on this browser, wipe the old cache first. */
export function adoptUser(user) {
  try {
    const prev = localStorage.getItem('opai_uid');
    if (prev && prev !== user.id) clearUserCache();
    localStorage.setItem('opai_uid', user.id);
    localStorage.setItem('opai_sc_email', (user.email || '').toLowerCase());
    localStorage.setItem('opai_sc_photo', user.user_metadata?.avatar_url || '');
  } catch (e) {
    /* storage blocked: pages will just fetch the profile themselves */
  }
}

export async function logout() {
  try {
    if (supabase) await supabase.auth.signOut(); // scope "global" would log out every device; see README
  } catch (e) {
    /* we still leave the app */
  }
  clearUserCache();
  window.location.replace('/login?out=1');
}
