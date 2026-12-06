import { useState, type FormEvent } from 'react';

interface ShortenFormProps {
  onSubmit: (fullUrl: string, customAlias?: string) => Promise<void>;
  disabled?: boolean;
}

export function ShortenForm({ onSubmit, disabled }: ShortenFormProps) {
  const [fullUrl, setFullUrl] = useState('');
  const [customAlias, setCustomAlias] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);


  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);
    const trimmedUrl = fullUrl.trim();
    const trimmedAlias = customAlias.trim();

    if (!trimmedUrl) {
      setValidationError('URL is required.');
      return;
    }

    try {
      const parsedUrl = new URL(trimmedUrl);
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
        throw new Error('Unsupported protocol');
      }
    } catch {
      setValidationError('Please enter a valid URL beginning with http:// or https://.');
      return;
    }

    if (trimmedAlias && !/^[a-zA-Z0-9-]{2,64}$/.test(trimmedAlias)) {
      setValidationError('Alias must be 2–64 characters and contain only ASCII letters, numbers, and hyphens.');
      return;
    }
    if (['urls', 'shorten', 'swagger'].includes(trimmedAlias.toLowerCase())) {
      setValidationError('This alias is reserved. Please choose another.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(trimmedUrl, trimmedAlias || undefined);
      setFullUrl('');
      setCustomAlias('');
    } catch {
      // The caller displays the error; retain the inputs for a retry.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="shorten-form" onSubmit={handleSubmit} noValidate>
      <div className="field">
        <label htmlFor="fullUrl">Long URL</label>
        <input
          id="fullUrl"
          type="url"
          placeholder="https://example.com/very/long/path"
          value={fullUrl}
          onChange={(e) => setFullUrl(e.target.value)}
          disabled={disabled || submitting}
          aria-required="true"
          aria-describedby={validationError ? 'form-error' : undefined}
        />
      </div>

      <div className="field">
        <label htmlFor="customAlias">
          Custom alias <span className="optional">(optional)</span>
        </label>
        <input
          id="customAlias"
          type="text"
          placeholder="my-custom-alias"
          value={customAlias}
          onChange={(e) => setCustomAlias(e.target.value)}
          disabled={disabled || submitting}
        />
      </div>

      {validationError && (
        <p id="form-error" className="error" role="alert">
          {validationError}
        </p>
      )}

      <button type="submit" className="btn-primary" disabled={disabled || submitting}>
        {submitting ? 'Shortening…' : 'Shorten URL'}
      </button>
    </form>
  );
}
