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
          <button type="button" onClick={() => void onDelete(url.alias)}>
            Delete
          </button>
        </li>
      ))}
    </ul>
  );
}
