import { useUrlShortener } from './hooks/useUrlShortener';
import { ShortenForm } from './components/ShortenForm';
import { ResultBanner } from './components/ResultBanner';
import { Header } from './components/Header';
import { UrlSection } from './components/UrlSection';

export default function App() {
  const { urls, loading, page, pageSize, totalCount, goToPage, error, lastCreated, shorten, deleteUrl, clearLastCreated } =
    useUrlShortener();

  return (
    <div className="app">
      <Header />

      <main className="app-main">
        <section className="card shorten-card" aria-labelledby="shorten-heading">
          <h2 id="shorten-heading" className="card__title">
            Shorten a URL
          </h2>
          <ShortenForm onSubmit={shorten} />
        </section>

        {lastCreated && (
          <ResultBanner result={lastCreated} onDismiss={clearLastCreated} />
        )}

        {error && (
          <div className="banner banner--error" role="alert">
            <strong>Error:</strong> {error}
          </div>
        )}

        <UrlSection urls={urls} loading={loading} page={page} pageSize={pageSize} totalCount={totalCount} onPageChange={goToPage} onDelete={deleteUrl} />
      </main>

      <footer className="app-footer">
        <p>Snip URL Shortener</p>
      </footer>
    </div>
  );
}
