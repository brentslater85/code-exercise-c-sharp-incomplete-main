import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: { listAll: vi.fn(), shorten: vi.fn(), delete: vi.fn() },
}));

const item = { alias: 'abc', fullUrl: 'https://example.com', shortUrl: 'http://localhost:8080/abc' };
const page = (items: typeof item[], page = 1, totalCount = items.length) => ({ items, page, pageSize: 10, totalCount });

describe('App URL flows', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(api.listAll).mockResolvedValue(page([]));
  });

  it('shows loading until URLs have loaded', async () => {
    let resolve!: (urls: ReturnType<typeof page>) => void;
    vi.mocked(api.listAll).mockReturnValue(new Promise((done) => { resolve = done; }));
    render(<App />);
    expect(screen.getByText(/loading urls/i)).toBeInTheDocument();
    resolve(page([item]));
    expect(await screen.findByRole('link', { name: item.shortUrl })).toHaveAttribute('href', item.shortUrl);
  });

  it('shows an error when loading fails', async () => {
    vi.mocked(api.listAll).mockRejectedValue(new Error('Could not load URLs'));
    render(<App />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load URLs');
  });

  it('shows the result and refreshes the list after creating a URL', async () => {
    vi.mocked(api.shorten).mockResolvedValue(item);
    vi.mocked(api.listAll).mockResolvedValueOnce(page([])).mockResolvedValueOnce(page([item]));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/no shortened urls yet/i);
    await user.type(screen.getByLabelText(/long url/i), item.fullUrl);
    await user.click(screen.getByRole('button', { name: /shorten url/i }));
    expect(await screen.findByRole('status')).toHaveTextContent(item.shortUrl);
    expect(await screen.findByRole('listitem')).toHaveTextContent(item.fullUrl);
    expect(api.listAll).toHaveBeenCalledTimes(2);
  });

  it('shows a creation error', async () => {
    vi.mocked(api.shorten).mockRejectedValue(new Error('Alias already taken'));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByText(/no shortened urls yet/i);
    await user.type(screen.getByLabelText(/long url/i), item.fullUrl);
    await user.type(screen.getByLabelText(/custom alias/i), 'my-alias');
    await user.click(screen.getByRole('button', { name: /shorten url/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Alias already taken');
    expect(screen.getByLabelText(/long url/i)).toHaveValue(item.fullUrl);
    expect(screen.getByLabelText(/custom alias/i)).toHaveValue('my-alias');
  });

  it('removes only the deleted URL after a successful delete', async () => {
    const other = { alias: 'def', fullUrl: 'https://other.com', shortUrl: 'http://localhost:8080/def' };
    vi.mocked(api.listAll).mockResolvedValueOnce(page([item, other])).mockResolvedValueOnce(page([other]));
    vi.mocked(api.delete).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<App />);
    const row = (await screen.findByText(item.fullUrl, { exact: false })).closest('li')!;
    await user.click(within(row).getByRole('button', { name: /delete/i }));
    await waitFor(() => expect(screen.queryByText(item.fullUrl, { exact: false })).not.toBeInTheDocument());
    expect(api.delete).toHaveBeenCalledWith('abc');
    expect(screen.getByText(other.fullUrl, { exact: false })).toBeInTheDocument();
  });

  it('keeps the URL and shows an error when deletion fails', async () => {
    vi.mocked(api.listAll).mockResolvedValue(page([item]));
    vi.mocked(api.delete).mockRejectedValue(new Error('Delete failed'));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('link', { name: item.shortUrl });
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Delete failed');
    expect(screen.getByRole('link', { name: item.shortUrl })).toBeInTheDocument();
  });

  it('navigates between pages and disables controls at the boundaries', async () => {
    const other = { alias: 'def', fullUrl: 'https://other.com', shortUrl: 'http://localhost:8080/def' };
    vi.mocked(api.listAll).mockImplementation(async (requestedPage = 1) =>
      requestedPage === 1 ? page([item], 1, 11) : page([other], 2, 11));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('link', { name: item.shortUrl });
    expect(screen.getByRole('button', { name: /previous/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /next/i }));
    await screen.findByRole('link', { name: other.shortUrl });
    expect(api.listAll).toHaveBeenCalledWith(2, 10);
    expect(screen.getByRole('button', { name: /next/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /previous/i }));
    expect(await screen.findByRole('link', { name: item.shortUrl })).toBeInTheDocument();
  });

  it('returns to the previous page after deleting the last item on a page', async () => {
    const other = { alias: 'def', fullUrl: 'https://other.com', shortUrl: 'http://localhost:8080/def' };
    vi.mocked(api.listAll)
      .mockResolvedValueOnce(page([item], 1, 11))
      .mockResolvedValueOnce(page([other], 2, 11))
      .mockResolvedValueOnce(page([], 2, 10))
      .mockResolvedValueOnce(page([item], 1, 10));
    vi.mocked(api.delete).mockResolvedValue(undefined);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('link', { name: item.shortUrl });
    await user.click(screen.getByRole('button', { name: /next/i }));
    await screen.findByRole('link', { name: other.shortUrl });
    await user.click(screen.getByRole('button', { name: /delete/i }));
    expect(await screen.findByRole('link', { name: item.shortUrl })).toBeInTheDocument();
    expect(api.listAll).toHaveBeenLastCalledWith(1, 10);
  });
});
