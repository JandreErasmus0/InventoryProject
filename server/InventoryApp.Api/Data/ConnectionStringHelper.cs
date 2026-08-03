using Npgsql;

namespace InventoryApp.Api.Data;

public static class ConnectionStringHelper
{
    /// <summary>
    /// Normalises a connection string into Npgsql key/value form. Supabase (and many
    /// hosts) hand out a <c>postgresql://user:pass@host:port/db</c> URI, which Npgsql
    /// does not parse natively, so we convert it. SSL is required by Supabase, so we
    /// default it on when talking to a non-local host.
    /// </summary>
    public static string Normalize(string raw)
    {
        var builder = raw.Contains("://", StringComparison.Ordinal)
            ? FromUri(raw)
            : new NpgsqlConnectionStringBuilder(raw);

        var isLocal = builder.Host is "localhost" or "127.0.0.1" or "::1";
        if (!isLocal && builder.SslMode == SslMode.Disable)
        {
            builder.SslMode = SslMode.Require;
        }

        return builder.ConnectionString;
    }

    private static NpgsqlConnectionStringBuilder FromUri(string uriString)
    {
        var uri = new Uri(uriString);
        var userInfo = uri.UserInfo.Split(':', 2);

        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : null,
        };

        // Carry over query-string options such as sslmode=require.
        foreach (var pair in uri.Query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = pair.Split('=', 2);
            if (kv.Length == 2 && kv[0].Equals("sslmode", StringComparison.OrdinalIgnoreCase))
            {
                builder.SslMode = Enum.TryParse<SslMode>(kv[1], ignoreCase: true, out var mode)
                    ? mode
                    : SslMode.Require;
            }
        }

        return builder;
    }
}
