import { useCallback, useEffect, useRef, useState } from "react";
import { get } from "../api/client";

// small fetch hook: loading / error / data + reload, cancels the old request when params change
export default function useApi(path, params, { enabled = true, refreshKey = 0 } = {}) {
  const [state, setState] = useState({ data: null, meta: null, loading: enabled, error: null });
  const [tick, setTick] = useState(0);
  const lastKey = useRef("");

  const key = path + JSON.stringify(params) + refreshKey + tick;

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    lastKey.current = key;
    setState((s) => ({ ...s, loading: true, error: null }));

    get(path, params, ctrl.signal)
      .then((body) => {
        if (lastKey.current === key) setState({ data: body.data, meta: body.meta || {}, loading: false, error: null });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setState((s) => ({ ...s, loading: false, error: err.message }));
      });

    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
