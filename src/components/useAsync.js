import { useCallback, useEffect, useState } from 'react';

/**
 * Runs fn() when deps change. Returns { data, error, loading, reload }.
 * While a result for the *current* deps hasn't arrived, loading is true and
 * data is null, so callers never render stale or half-ready data.
 */
export default function useAsync(fn, deps) {
  const [tick, setTick] = useState(0);
  const key = JSON.stringify([...deps, tick]);
  const [s, setS] = useState({ key: null, data: null, error: null });
  useEffect(() => {
    let live = true;
    Promise.resolve()
      .then(fn)
      .then((data) => live && setS({ key, data, error: null }))
      .catch((error) => live && setS({ key, data: null, error }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const current = s.key === key;
  return { data: current ? s.data : null, error: current ? s.error : null, loading: !current, reload };
}
