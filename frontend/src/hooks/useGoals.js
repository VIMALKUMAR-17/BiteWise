import { useCallback, useEffect, useState } from "react";
import { fetchGoals } from "../services/goals";
import { parseApiError } from "../utils/apiErrors";

export function useGoals() {
  const [state, setState] = useState({ status: "loading", goals: null, error: null });

  const reload = useCallback(async () => {
    try {
      setState({ status: "ready", goals: await fetchGoals(), error: null });
    } catch (error) {
      setState({ status: "error", goals: null, error: parseApiError(error).message });
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...state, reload };
}
