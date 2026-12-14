import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import { loginRequest, logoutRequest, registerRequest } from "../services/auth";
import { SESSION_EXPIRED_EVENT, refreshAccess } from "../services/api";
import { getProfile, saveProfile as saveProfileRequest } from "../services/profile";
import { tokenStore } from "../services/tokenStore";
import { parseApiError } from "../utils/apiErrors";

export const AuthContext = createContext(null);

/**
 * status: "loading"        checking for a saved session on page load
 *         "authenticated"  signed in; `profile` is loaded
 *         "anonymous"      signed out
 *         "error"          could not reach the server while restoring a session
 */
export function AuthProvider({ children }) {
  const [status, setStatus] = useState("loading");
  const [profile, setProfile] = useState(null);
  const [bootError, setBootError] = useState(null);

  const applySignedOut = useCallback(() => {
    tokenStore.clear();
    setProfile(null);
    setStatus("anonymous");
  }, []);

  const restoreSession = useCallback(async () => {
    setStatus("loading");
    setBootError(null);
    if (!tokenStore.getRefresh()) {
      setStatus("anonymous");
      return;
    }
    try {
      if (!tokenStore.getAccess()) await refreshAccess();
      setProfile(await getProfile());
      setStatus("authenticated");
    } catch (error) {
      if (error.response && [400, 401].includes(error.response.status)) {
        applySignedOut(); // saved session is no longer valid
      } else {
        setBootError(parseApiError(error).message); // server down: keep the session, offer retry
        setStatus("error");
      }
    }
  }, [applySignedOut]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, applySignedOut);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, applySignedOut);
  }, [applySignedOut]);

  const startSession = useCallback(async (tokens) => {
    tokenStore.setAccess(tokens.access);
    tokenStore.setRefresh(tokens.refresh);
    setProfile(await getProfile());
    setStatus("authenticated");
  }, []);

  const login = useCallback(async (email, password) => startSession(await loginRequest(email, password)), [startSession]);
  const register = useCallback(async (payload) => startSession(await registerRequest(payload)), [startSession]);

  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh();
    try {
      if (refresh) await logoutRequest(refresh); // cancels the refresh token on the server
    } catch {
      /* even if this fails we still sign out locally */
    }
    applySignedOut();
  }, [applySignedOut]);

  const saveProfile = useCallback(async (payload) => {
    const updated = await saveProfileRequest(payload);
    setProfile(updated);
    return updated;
  }, []);

  const value = useMemo(
    () => ({ status, profile, bootError, login, register, logout, saveProfile, retry: restoreSession }),
    [status, profile, bootError, login, register, logout, saveProfile, restoreSession]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
