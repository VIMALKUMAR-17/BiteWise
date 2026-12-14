import { api } from "./api";

/** Returns the backend health report. A 503 still carries a useful body, so we keep it. */
export async function fetchHealth() {
  const res = await api.get("/health/", { validateStatus: (s) => s === 200 || s === 503 });
  return res.data;
}
