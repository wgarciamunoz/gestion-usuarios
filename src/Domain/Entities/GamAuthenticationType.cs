using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamAuthenticationType : BaseAuditableEntity
{
    public int RepositoryId { get; set; }
    public GamRepository Repository { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // "Local", "Microsoft", "OAuth2"

    public string? ClientId { get; set; }
    public string? ClientSecret { get; set; }
    public string? TenantId { get; set; }

    public bool IsEnabled { get; set; } = true;
}
