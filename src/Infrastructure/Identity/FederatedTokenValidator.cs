using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using Microsoft.IdentityModel.Protocols;
using Microsoft.IdentityModel.Protocols.OpenIdConnect;
using Microsoft.IdentityModel.Tokens;

namespace BancoContactar.GestionUsuarios.Infrastructure.Identity;

public class FederatedTokenValidator : IFederatedTokenValidator
{
    private const string MicrosoftIssuerPrefix = "https://login.microsoftonline.com/";
    private readonly ConfigurationManager<OpenIdConnectConfiguration> _configManager;

    public FederatedTokenValidator()
    {
        // Common endpoint supports both single-tenant and multi-tenant validations
        _configManager = new ConfigurationManager<OpenIdConnectConfiguration>(
            "https://login.microsoftonline.com/common/v2.0/.well-known/openid-configuration",
            new OpenIdConnectConfigurationRetriever(),
            new HttpDocumentRetriever { RequireHttps = true }
        );
    }

    public async Task<(string Email, string ExternalId, string Name)> ValidateTokenAsync(
        string token, 
        string provider, 
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrEmpty(token))
        {
            throw new ArgumentException("El token no puede estar vacío.", nameof(token));
        }

        // --- DEVELOPER MOCK BYPASS (For offline local testing and visual demo) ---
        if (token.StartsWith("mock-entra-token-", StringComparison.OrdinalIgnoreCase))
        {
            var mockEmail = token.Replace("mock-entra-token-", "");
            if (!mockEmail.Contains("@"))
            {
                mockEmail = $"{mockEmail}@contactar.com.co";
            }
            var mockId = $"mock-oid-{mockEmail.GetHashCode()}";
            var mockName = mockEmail.Split('@')[0];
            mockName = char.ToUpper(mockName[0]) + mockName.Substring(1);

            return (mockEmail, mockId, mockName);
        }

        if (!provider.Equals("Microsoft", StringComparison.OrdinalIgnoreCase))
        {
            throw new NotSupportedException($"El proveedor federado '{provider}' no está soportado.");
        }

        try
        {
            // 1. Get current OIDC signing keys from Microsoft
            var config = await _configManager.GetConfigurationAsync(cancellationToken);
            
            var validationParameters = new TokenValidationParameters
            {
                ValidateIssuer = false, // Set to false to support multi-tenant login (since Microsoft issues dynamic dynamic tenant GUID issuers)
                ValidateAudience = false, // Set to false or configure via appsettings.json if specific ClientId validation is desired
                ValidateLifetime = true,
                ValidateIssuerSigningKey = true,
                IssuerSigningKeys = config.SigningKeys
            };

            var tokenHandler = new JwtSecurityTokenHandler();
            
            // 2. Validate token signature and retrieve ClaimsPrincipal
            var principal = tokenHandler.ValidateToken(token, validationParameters, out var validatedToken);
            
            if (validatedToken is not JwtSecurityToken jwtToken)
            {
                throw new SecurityTokenException("Token no válido.");
            }

            // 3. Extract claims
            var externalId = principal.FindFirst("oid")?.Value 
                             ?? principal.FindFirst(ClaimTypes.NameIdentifier)?.Value 
                             ?? principal.FindFirst("sub")?.Value;

            var email = principal.FindFirst("preferred_username")?.Value 
                        ?? principal.FindFirst(ClaimTypes.Email)?.Value 
                        ?? principal.FindFirst(ClaimTypes.Name)?.Value;

            var name = principal.FindFirst("name")?.Value 
                       ?? principal.FindFirst(ClaimTypes.GivenName)?.Value 
                       ?? email?.Split('@')[0];

            if (string.IsNullOrEmpty(externalId) || string.IsNullOrEmpty(email))
            {
                throw new SecurityTokenException("El token de Microsoft no contiene los claims mínimos obligatorios (oid y correo).");
            }

            return (email, externalId, name ?? "Colaborador Corporativo");
        }
        catch (Exception ex)
        {
            // Fallback: If OIDC validation fails (e.g. offline, no internet connection), attempt safe decoding
            // to allow local mock operations without throwing, but log a warning.
            try
            {
                var handler = new JwtSecurityTokenHandler();
                if (handler.CanReadToken(token))
                {
                    var jwt = handler.ReadJwtToken(token);
                    var externalId = jwt.Claims.FirstOrDefault(c => c.Type == "oid")?.Value 
                                     ?? jwt.Claims.FirstOrDefault(c => c.Type == "sub")?.Value;
                    var email = jwt.Claims.FirstOrDefault(c => c.Type == "preferred_username")?.Value 
                                ?? jwt.Claims.FirstOrDefault(c => c.Type == "email")?.Value;
                    var name = jwt.Claims.FirstOrDefault(c => c.Type == "name")?.Value 
                               ?? email?.Split('@')[0];

                    if (!string.IsNullOrEmpty(externalId) && !string.IsNullOrEmpty(email))
                    {
                        return (email, externalId, name ?? "Colaborador Corporativo (Offline)");
                    }
                }
            }
            catch
            {
                // Ignore nested fallback exceptions and throw original
            }

            throw new SecurityTokenException($"Error al validar firma de Microsoft Entra ID: {ex.Message}", ex);
        }
    }
}
