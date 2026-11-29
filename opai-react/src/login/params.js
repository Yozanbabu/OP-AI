const query = new URLSearchParams(window.location.search);

/* /signup and ?mode=signup open on the "Sign up" tab; everything else opens on "Log in". */
export function getInitialMode() {
  return query.get('mode') === 'signup' || /signup/i.test(window.location.pathname) ? 'up' : 'in';
}

/* Where to go after signing in. Only plain "name.html" pages are accepted (no open redirects),
   and never the auth pages themselves. */
export function getNext() {
  const n = query.get('next') || '';
  return /^[a-z0-9-]+\.html$/i.test(n) && !/^(login|signup|landing)\.html$/i.test(n) ? n : 'today.html';
}

/* ?out=1 is set after an explicit logout, so we don't auto-sign the visitor straight back in. */
export function isLogout() {
  return Boolean(query.get('out'));
}
