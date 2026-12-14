import { useCallback, useEffect, useState } from "react";
import { fetchHealth } from "../services/health";
import { errorMessage } from "../services/api";

/** Loads /api/health/ and exposes { data, error, loading, refresh }. */
export function useHealth() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchHealth());
    } catch (e) {
      setData(null);
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { data, error, loading, refresh };
}
