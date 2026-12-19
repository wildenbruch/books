// Google sign-in via the OAuth 2.0 redirect flow (no backend, no Google JS library).
// The access token lives ~1 hour; renewing it is a quick redirect that usually needs no input.

export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const K = {
  token: 'books.google.token',
  state: 'books.google.state',
  silent: 'books.google.silent',
  email: 'books.google.email',
  connected: 'books.google.connected',
};
const SILENT_RETRY_ERRORS = ['interaction_required', 'login_required', 'consent_required', 'account_selection_required'];

export function redirectUri() {
  return location.origin + location.pathname.replace(/index\.html$/, '');
}

/** Leaves the page to sign in at Google; it comes back with a token in the URL fragment. */
export function signIn({ silent = false } = {}) {
  const state = crypto.randomUUID();
  localStorage.setItem(K.state, state);
  localStorage.setItem(K.silent, silent ? '1' : '0');
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'token',
    scope: SCOPE,
    include_granted_scopes: 'true',
    state,
  });
  const email = localStorage.getItem(K.email);
  if (email) params.set('login_hint', email);
  if (silent) params.set('prompt', 'none');
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}

/** Renew access: try without any Google UI first, fall back to the normal screen. */
export const reconnect = () => signIn({ silent: isConnected() });

/**
 * Call once on startup. Returns 'ok', 'redirecting', an error string, or null if the
 * page was not opened by an OAuth redirect.
 */
export function handleRedirect() {
  const hash = location.hash;
  if (!/[#&](access_token|error)=/.test(hash)) return null;
  const params = new URLSearchParams(hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search);

  const expected = localStorage.getItem(K.state);
  const wasSilent = localStorage.getItem(K.silent) === '1';
  localStorage.removeItem(K.state);
  localStorage.removeItem(K.silent);
  if (!expected || params.get('state') !== expected) return 'state_mismatch';

  const error = params.get('error');
  if (error) {
    if (wasSilent && SILENT_RETRY_ERRORS.includes(error)) {
      signIn({ silent: false });
      return 'redirecting';
    }
    return error;
  }

  const expiresIn = Number(params.get('expires_in')) || 3600;
  localStorage.setItem(
    K.token,
    JSON.stringify({ token: params.get('access_token'), exp: Date.now() + (expiresIn - 120) * 1000 })
  );
  localStorage.setItem(K.connected, '1');
  return 'ok';
}

export function getToken() {
  try {
    const t = JSON.parse(localStorage.getItem(K.token));
    if (t && t.exp > Date.now()) return t.token;
  } catch {}
  return null;
}

export const clearToken = () => localStorage.removeItem(K.token);
export const isConnected = () => localStorage.getItem(K.connected) === '1';
export const getEmail = () => localStorage.getItem(K.email);
export const setEmail = (email) => email && localStorage.setItem(K.email, email);

export async function disconnect() {
  const token = getToken();
  if (token) {
    fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    }).catch(() => {});
  }
  Object.values(K).forEach((k) => localStorage.removeItem(k));
}
