import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ResultBanner } from '../ResultBanner';

const result = { alias: 'abc', fullUrl: 'https://example.com', shortUrl: 'http://localhost:8080/abc' };

describe('ResultBanner', () => {
  it('copies the short URL and confirms it was copied', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<ResultBanner result={result} onDismiss={vi.fn()} />);
    await user.click(screen.getByRole('button', { name: /copy short url/i }));
    expect(writeText).toHaveBeenCalledWith(result.shortUrl);
    expect(screen.getByText('Copied!')).toBeInTheDocument();
  });

  it('calls onDismiss when dismissed', async () => {
    const onDismiss = vi.fn();
    const user = userEvent.setup();
    render(<ResultBanner result={result} onDismiss={onDismiss} />);
    await user.click(screen.getByRole('button', { name: /dismiss/i }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
