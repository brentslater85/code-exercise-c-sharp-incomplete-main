import type { UrlListItem } from '../types/api';
import { UrlTable } from './UrlTable';

interface UrlSectionProps {
  urls: UrlListItem[];
  loading: boolean;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (page: number) => Promise<void>;
  onDelete: (alias: string) => Promise<void>;
}

export function UrlSection({ urls, loading, page, pageSize, totalCount, onPageChange, onDelete }: UrlSectionProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return (
    <section className="card" aria-labelledby="list-heading">
      <h2 id="list-heading" className="card__title">
        All shortened URLs
        {totalCount > 0 && <span className="badge">{totalCount}</span>}
      </h2>
      {loading ? <p>Loading URLs…</p> : <UrlTable urls={urls} onDelete={onDelete} />}
      {totalCount > pageSize && (
        <nav className="pagination" aria-label="URL pages">
          <button className="btn-secondary" type="button" disabled={loading || page <= 1} onClick={() => void onPageChange(page - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="btn-secondary" type="button" disabled={loading || page >= totalPages} onClick={() => void onPageChange(page + 1)}>Next</button>
        </nav>
      )}
    </section>
  );
}
