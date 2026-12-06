import type { UrlListItem } from '../types/api';
import { UrlTable } from './UrlTable';

interface UrlSectionProps {
  urls: UrlListItem[];
  loading: boolean;
  onDelete: (alias: string) => Promise<void>;
}

export function UrlSection({ urls, loading, onDelete }: UrlSectionProps) {
  return (
    <section className="card" aria-labelledby="list-heading">
      <h2 id="list-heading" className="card__title">
        All shortened URLs
        {urls.length > 0 && <span className="badge">{urls.length}</span>}
      </h2>
      {loading ? <p>Loading URLs…</p> : <UrlTable urls={urls} onDelete={onDelete} />}
    </section>
  );
}
