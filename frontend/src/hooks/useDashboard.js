import { useCallback, useEffect, useState } from "react";
import { fetchToday, fetchWeekly } from "../services/dashboard";
import { parseApiError } from "../utils/apiErrors";
import { toISODate } from "../utils/dates";

/** Loads today's summary and the last 7 days together. */
export function useDashboard() {
  const [state, setState] = useState({ status: "loading", today: null, weekly: null, error: null });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: "loading", error: null }));
    try {
      const date = toISODate(); // the browser's own "today"
      const [today, weekly] = await Promise.all([fetchToday(date), fetchWeekly(date)]);
      setState({ status: "ready", today, weekly, error: null });
    } catch (error) {
      setState({ status: "error", today: null, weekly: null, error: parseApiError(error).message });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
