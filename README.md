# Snip — URL shortener

Snip creates short links for URLs, redirects visitors to the original address, and lets users list and delete saved links. The application uses an ASP.NET Core 8 API, SQLite, and a React and TypeScript frontend.

## Run with Docker

Install and start Docker Desktop, then run this command from the repository root:

```powershell
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000). The frontend container serves the application and proxies API requests to the backend container.

To stop the application, press `Ctrl+C` and run:

```powershell
docker compose down
```

The `url-data` Docker volume retains the SQLite database between runs. The first run with a new volume starts with an empty database.

## Run locally

Install the .NET 8 SDK and Node.js 20. From the repository root, start the API:

```powershell
cd backend
dotnet run --project UrlShortener.Api --urls http://localhost:8080
```

In a second terminal, from the repository root, start the frontend:

```powershell
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Vite proxies API requests to `http://localhost:8080`. Stop each process with `Ctrl+C`. If the API code changes, restart it to run the updated version.

## Run tests

From the repository root, run the backend tests:

```powershell
dotnet test backend/UrlShortener.sln
```

Run the frontend tests after installing its dependencies:

```powershell
cd frontend
npm install
npm test
```

## API

The standalone [OpenAPI specification](open-api.yml) describes the request and response schemas. The API exposes:

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/shorten` | Create a short URL |
| `GET` | `/urls?page=1&pageSize=10` | List URLs in pages |
| `GET` | `/{alias}` | Redirect to the original URL |
| `DELETE` | `/{alias}` | Delete a short URL |

### Create a short URL

`POST /shorten` accepts:

```json
{
  "fullUrl": "https://example.com/a/long/path",
  "customAlias": "my-link"
}
```

`customAlias` is optional. A successful request returns HTTP 201, with the short URL in both the `Location` header and response body. For a request made through `localhost:3000`:

```http
HTTP/1.1 201 Created
Location: http://localhost:3000/my-link
Content-Type: application/json

{
  "alias": "my-link",
  "fullUrl": "https://example.com/a/long/path",
  "shortUrl": "http://localhost:3000/my-link"
}
```

Invalid requests and duplicate aliases return HTTP 400.

### List URLs

`GET /urls` defaults to page 1 and 10 items per page. `page` must be at least 1; `pageSize` must be between 1 and 100. A response looks like:

```json
{
  "items": [
    {
      "alias": "my-link",
      "fullUrl": "https://example.com/a/long/path",
      "shortUrl": "http://localhost:3000/my-link"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "totalCount": 1
}
```

URLs are sorted by creation time, newest first.

### Follow a short URL

Request:

```http
GET /my-link
```

Response:

```http
HTTP/1.1 302 Found
Location: https://example.com/a/long/path
```

An unknown alias returns HTTP 404 with a JSON error message.

### Delete a short URL

Request:

```http
DELETE /my-link
```

A successful deletion returns HTTP 204 with no response body. An unknown alias returns HTTP 404 with a JSON error message.

When the API runs in the Development environment, Swagger UI is also available at `http://localhost:8080/swagger`.

## Data and design notes

- SQLite stores URLs in a file. The local path defaults to `urlshortener.db` relative to the API process's working directory and can be changed using `DatabasePath` in configuration or an environment variable. Docker uses `/data/urlshortener.db` in the named volume. Local and Docker databases are separate.
- The database is created on startup if it does not exist; no seed data is inserted by the application. A local database file is ignored by Git, so it may contain data from an earlier run without being part of a fresh checkout.
- Generated aliases use six cryptographically random bytes, rendered as 12 lowercase hexadecimal characters. Custom aliases must be 2–64 ASCII letters, digits, or hyphens. `urls`, `shorten`, and `swagger` are reserved, regardless of case.
- Paging and sorting are performed by the database. The total count is queried separately, and page-number navigation uses an offset.
- Alias uniqueness is enforced by a database index. Concurrent requests can both pass the initial availability check; the index prevents duplicate records, but a conflict at save time may surface as a server error. Generated aliases are not retried on collision.
- The standalone OpenAPI file is maintained separately from the Swagger document generated at runtime; update both when the API contract changes.
