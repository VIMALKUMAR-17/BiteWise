// Where the login tokens live.
//  - access token (30 min): kept only in memory, so it disappears on page reload.
//  - refresh token (7 days): kept in localStorage so the user stays signed in.
// Trade-off: localStorage can be read by injected scripts (XSS). React escapes output by
// default and we load no third-party scripts; production hardening (CSP headers, or moving
// the refresh token to an httpOnly cookie) is covered in Phase 11.
const REFRESH_KEY = "bitewise.refresh";
let accessToken = null;

const safe = (fn, fallback = null) => {
  try {
    return fn();
  } catch {
    return fallback; // storage can be blocked (private mode); the app still works until reload
  }
};

export const tokenStore = {
  getAccess: () => accessToken,
  setAccess: (token) => {
    accessToken = token;
  },
  getRefresh: () => safe(() => localStorage.getItem(REFRESH_KEY)),
  setRefresh: (token) => safe(() => localStorage.setItem(REFRESH_KEY, token)),
  clear: () => {
    accessToken = null;
    safe(() => localStorage.removeItem(REFRESH_KEY));
  },
};
