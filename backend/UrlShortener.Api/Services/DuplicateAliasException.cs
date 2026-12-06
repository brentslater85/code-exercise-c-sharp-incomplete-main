namespace UrlShortener.Api.Services;

public class DuplicateAliasException : InvalidOperationException
{
    public DuplicateAliasException(string alias)
        : base($"The alias '{alias}' is already taken.")
    {
    }
}
