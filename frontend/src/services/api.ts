import type { ShortenUrlRequest, ShortenUrlResponse, PagedUrlsResponse } from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // ignore parse errors
    }
    throw new Error(message);
  }
  // 204 No Content has no body
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  shorten(request: ShortenUrlRequest): Promise<ShortenUrlResponse> {
    return fetch(`${API_BASE}/shorten`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    }).then((r) => handleResponse<ShortenUrlResponse>(r));
  },

  async listAll(page = 1, pageSize = 10): Promise<PagedUrlsResponse> {
    const response = await fetch(`${API_BASE}/urls?page=${page}&pageSize=${pageSize}`);
    const data = await handleResponse<PagedUrlsResponse>(response);
    if (!data || !Array.isArray(data.items) || !Number.isInteger(data.page) ||
        !Number.isInteger(data.pageSize) || data.pageSize < 1 || !Number.isInteger(data.totalCount)) {
      throw new Error('The API returned an incompatible URL list. Restart the API to use the latest version.');
    }
    return data;
  },

  delete(alias: string): Promise<void> {
    return fetch(`${API_BASE}/${encodeURIComponent(alias)}`, {
      method: 'DELETE',
    }).then((r) => handleResponse<void>(r));
  },
};
