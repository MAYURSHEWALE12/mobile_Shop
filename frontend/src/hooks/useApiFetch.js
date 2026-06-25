import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';

export function useApiFetch(url, params = {}, immediate = true) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState('');
  const abortRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  const fetchData = useCallback(async (overrides = {}) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError('');
    try {
      const { data: res } = await api.get(url, {
        params: { ...params, ...overrides },
        signal: controller.signal,
      });
      if (mountedRef.current) {
        setData(res);
        return res;
      }
    } catch (err) {
      if (err.name !== 'CanceledError' && mountedRef.current) {
        setError(err.response?.data?.message || 'Failed to load data');
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [url, JSON.stringify(params)]);

  useEffect(() => {
    if (immediate) fetchData();
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, [immediate, fetchData]);

  return { data, loading, error, refetch: fetchData, setData };
}
