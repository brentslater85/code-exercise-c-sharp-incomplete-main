using Microsoft.EntityFrameworkCore;
using UrlShortener.Api.Data;
using UrlShortener.Api.Models;

namespace UrlShortener.Api.Services;

public class UrlShortenerService : IUrlShortenerService
{
    private readonly AppDbContext _db;

    public UrlShortenerService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<ShortenUrlResponse> ShortenAsync(ShortenUrlRequest request, string baseUrl)
    {
        var alias = string.IsNullOrWhiteSpace(request.CustomAlias)
            ? GenerateAlias()
            : request.CustomAlias.Trim();

        if (!IsThisThingValidOrNot(alias))
            throw new InvalidAliasException("Alias must be 2–64 ASCII letters, numbers, or hyphens and must not be a reserved route.");

        var exists = await _db.ShortenedUrls.AnyAsync(u => u.Alias == alias);
        if (exists)
            throw new DuplicateAliasException(alias);

        var entry = new ShortenedUrl
        {
            Alias = alias,
            FullUrl = request.FullUrl
        };

        _db.ShortenedUrls.Add(entry);
        await _db.SaveChangesAsync();

        return new ShortenUrlResponse
        {
            Alias = alias,
            FullUrl = request.FullUrl,
            ShortUrl = $"{baseUrl}/{alias}"
        };
    }

    public async Task<string?> GetFullUrlAsync(string alias)
    {
        var entry = await _db.ShortenedUrls
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Alias == alias);

        return entry?.FullUrl;
    }

    public async Task<PagedUrlsResponse> GetAllAsync(string baseUrl, int page = 1, int pageSize = 10)
    {
        if (page < 1 || pageSize < 1 || pageSize > 100 || (long)(page - 1) * pageSize > int.MaxValue)
            throw new ArgumentOutOfRangeException(nameof(page), "Invalid paging parameters.");

        var query = _db.ShortenedUrls.AsNoTracking();
        var totalCount = await query.CountAsync();
        var items = await query
            .OrderByDescending(u => u.CreatedAt)
            .ThenBy(u => u.Id)
            .Skip((int)((long)(page - 1) * pageSize))
            .Take(pageSize)
            .Select(u => new UrlListItem
            {
                Alias = u.Alias,
                FullUrl = u.FullUrl,
                ShortUrl = $"{baseUrl}/{u.Alias}"
            })
            .ToListAsync();
        return new PagedUrlsResponse { Items = items, Page = page, PageSize = pageSize, TotalCount = totalCount };
    }

    public async Task<bool> DeleteAsync(string alias)
    {
        //method to delete a shortened url from the database based on the alias provided. It returns true if the deletion was successful, and false if no entry was found for the given alias.
        // It first queries the database for an entry with the specified alias. If found, it removes the entry and saves the changes to the database. If not found, it simply returns false.
        // The method uses asynchronous operations to ensure non-blocking database access, which is important for scalability and performance in web applications.
        // The use of AsNoTracking in the GetFullUrlAsync and GetAllAsync methods improves performance for read-only queries by not tracking the returned entities in the DbContext's change tracker.
        // The GenerateAlias and IsValidAlias methods are placeholders for the logic to generate a unique alias and validate the alias format, respectively. The actual implementation of these methods would depend on the specific requirements of the URL shortening service.
        
        ShortenedUrl entry = await _db.ShortenedUrls.FirstOrDefaultAsync(u => u.Alias == alias);
        if (entry is null)
            return false;

        _db.ShortenedUrls.Remove(entry);
        await _db.SaveChangesAsync();       
     
        return true;
    }

    // --- Private helpers ---

    private static string GenerateAlias()
    {
        return Convert.ToHexString(
            System.Security.Cryptography.RandomNumberGenerator.GetBytes(6)
            ).ToLowerInvariant();
    }

    private static bool IsThisThingValidOrNot(string alias)
    {
        if (alias.Length < 2 || alias.Length > 64)
            return false;

        if (alias.Equals("urls", StringComparison.OrdinalIgnoreCase) ||
            alias.Equals("shorten", StringComparison.OrdinalIgnoreCase) ||
            alias.Equals("swagger", StringComparison.OrdinalIgnoreCase))
            return false;

        return alias.All(c => char.IsAsciiLetterOrDigit(c) || c == '-');
    }
}
