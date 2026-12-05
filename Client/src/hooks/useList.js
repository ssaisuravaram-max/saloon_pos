import { useCallback, useEffect, useState } from 'react';
import api, { errMsg } from '../api';

export default function useList(endpoint, params = {}) {
  const [state, setState] = useState({ items: [], total: 0, pages: 1 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const key = JSON.stringify(params);

  // Return to page 1 whenever filters change.
  useEffect(() => setPage(1), [key]);

  const load = useCallback(
    async (signal) => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(endpoint, { params: { ...JSON.parse(key), page, limit: 10 }, signal });
        setState({ items: res.data.items, total: res.data.total, pages: res.data.pages });
      } catch (err) {
        if (err.code !== 'ERR_CANCELED') setError(errMsg(err));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [endpoint, key, page]
  );

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  return { ...state, page, setPage, loading, error, reload: () => load() };
}
