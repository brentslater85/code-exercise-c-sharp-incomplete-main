import { useState, useCallback, useEffect, useRef } from 'react';
import { api } from '../services/api';
import type { ShortenUrlResponse, UrlListItem } from '../types/api';

interface UseUrlShortenerReturn {
  urls: UrlListItem[];
  loading: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  goToPage: (page: number) => Promise<void>;
  error: string | null;
  lastCreated: ShortenUrlResponse | null;
  shorten: (fullUrl: string, customAlias?: string) => Promise<void>;
  deleteUrl: (alias: string) => Promise<void>;
  clearLastCreated: () => void;
}

export function useUrlShortener(): UseUrlShortenerReturn {
  const [urls, setUrls] = useState<UrlListItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const pageSize = 10;
  const requestId = useRef(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastCreated, setLastCreated] = useState<ShortenUrlResponse | null>(null);

  const fetchAll = useCallback(async (requestedPage: number) => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      let data = await api.listAll(requestedPage, pageSize);
      const lastPage = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
      if (requestedPage > lastPage) data = await api.listAll(lastPage, pageSize);
      if (id !== requestId.current) return;
      setUrls(data.items);
      setPage(data.page);
      setTotalCount(data.totalCount);
    } catch (e) {
      if (id === requestId.current) setError(e instanceof Error ? e.message : 'Failed to load URLs.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchAll(1);
    return () => { requestId.current++; };
  }, [fetchAll]);

  const shorten = useCallback(async (fullUrl: string, customAlias?: string) => {
    setError(null);
    setLastCreated(null);
    try {
      const result = await api.shorten({ fullUrl, customAlias: customAlias || undefined });
      setLastCreated(result);
      // Refresh the list
      await fetchAll(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to shorten URL.');
      throw e;
    }
  }, [fetchAll]);

  const deleteUrl = useCallback(async (alias: string) => {
    setError(null);
    try {
      await api.delete(alias);
      await fetchAll(page);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to delete URL.');
    }
  }, [fetchAll, page]);

  const clearLastCreated = useCallback(() => setLastCreated(null), []);

  return { urls, loading, page, pageSize, totalCount, goToPage: fetchAll, error, lastCreated, shorten, deleteUrl, clearLastCreated };
}
