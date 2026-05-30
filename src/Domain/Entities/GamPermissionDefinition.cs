using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamPermissionDefinition : BaseAuditableEntity
{
    public int ApplicationId { get; set; }
    public GamApplication Application { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}
