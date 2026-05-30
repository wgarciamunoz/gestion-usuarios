using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace BancoContactar.GestionUsuarios.Infrastructure.Identity;

public class JwtService(IConfiguration configuration) : IJwtService
{
    private readonly IConfiguration _configuration = configuration;

    public string GenerateToken(GamUser user, IEnumerable<string> roles, IEnumerable<string> permissions)
    {
        var secretKey = _configuration["JwtSettings:Secret"] ?? "SuperSecretKeyBancoContactarGestionUsuariosDefaultKey2026";
        var issuer = _configuration["JwtSettings:Issuer"] ?? "BancoContactar";
        var audience = _configuration["JwtSettings:Audience"] ?? "BancoContactar.GestionUsuarios";
        var expirationMinutes = int.TryParse(_configuration["JwtSettings:ExpirationMinutes"], out var minutes) ? minutes : 120;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new List<Claim>
        {
            new("uid", user.Id.ToString()),
            new("username", user.Username),
            new(ClaimTypes.Name, user.Username),
            new(ClaimTypes.Email, user.Email),
            new("repository_id", user.RepositoryId.ToString())
        };

        // Add roles as standard claims
        foreach (var role in roles)
        {
            claims.Add(new(ClaimTypes.Role, role));
        }

        // Add permissions as custom claims
        foreach (var perm in permissions)
        {
            claims.Add(new("permission", perm));
        }

        var tokenDescriptor = new SecurityTokenDescriptor
        {
            Subject = new ClaimsIdentity(claims),
            Expires = DateTime.UtcNow.AddMinutes(expirationMinutes),
            Issuer = issuer,
            Audience = audience,
            SigningCredentials = credentials
        };

        var tokenHandler = new JwtSecurityTokenHandler();
        var token = tokenHandler.CreateToken(tokenDescriptor);

        return tokenHandler.WriteToken(token);
    }
}
