using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamApplication : BaseAuditableEntity
{
    public int RepositoryId { get; set; }
    public GamRepository Repository { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string ClientId { get; set; } = string.Empty;
    public string ClientSecret { get; set; } = string.Empty;

    public ICollection<GamPermissionDefinition> PermissionDefinitions { get; set; } = new List<GamPermissionDefinition>();
}
