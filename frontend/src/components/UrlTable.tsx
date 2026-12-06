import type { UrlListItem } from '../types/api';

interface UrlTableProps {
  urls: UrlListItem[];
  onDelete: (alias: string) => Promise<void>;
}

export function UrlTable({ urls, onDelete }: UrlTableProps) {
  if (urls.length === 0) {
    return <p>No shortened URLs yet.</p>;
  }

  return (
    <ul>
      {urls.map((url) => (
        <li key={url.alias}>
          <a href={url.shortUrl}>{url.shortUrl}</a>
          {' → '}
          {url.fullUrl}
          {' '}
          <button type="button" className="delete-url" aria-label={`Delete ${url.alias}`} title={`Delete ${url.alias}`} onClick={() => void onDelete(url.alias)}>
            <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
