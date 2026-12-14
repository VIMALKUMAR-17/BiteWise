import axios from "axios";
import { parseApiError } from "../utils/apiErrors";
import { tokenStore } from "./tokenStore";

/**
 * One shared Axios instance for every backend call.
 * In development "/api" is proxied to Django (see vite.config.js).
 * In production set VITE_API_URL, e.g. https://api.example.com/api
 */
export const BASE_URL = import.meta.env.VITE_API_URL || "/api";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 20000,
  headers: { Accept: "application/json" },
});

export const errorMessage = (error) => parseApiError(error).message;

// ---- Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---- Trade the refresh token for a new access token. Several requests can fail at the
// same moment; they all share ONE refresh call (the refresh token can only be used once).
let refreshInFlight = null;
export function refreshAccess() {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return Promise.reject(new Error("No refresh token"));
  if (!refreshInFlight) {
    // Plain axios here, not `api`, so this call can never trigger the interceptor below.
    refreshInFlight = axios
      .post(`${BASE_URL}/auth/refresh/`, { refresh }, { timeout: 20000 })
      .then((res) => {
        tokenStore.setAccess(res.data.access);
        if (res.data.refresh) tokenStore.setRefresh(res.data.refresh); // rotation: store the new one
        return res.data.access;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

export const SESSION_EXPIRED_EVENT = "bitewise:session-expired";

// ---- If a request fails with 401, refresh once and replay it. If refreshing is rejected,
// the session is over: clear tokens and tell the app to show the login page.
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.includes("/auth/");
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall && tokenStore.getRefresh()) {
      original._retried = true;
      try {
        const token = await refreshAccess();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch (refreshError) {
        if (refreshError.response && [400, 401].includes(refreshError.response.status)) {
          tokenStore.clear();
          window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
        }
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);
