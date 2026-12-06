namespace UrlShortener.Api.Services;

public class InvalidAliasException : ArgumentException
{
    public InvalidAliasException(string message) : base(message) { }
}
