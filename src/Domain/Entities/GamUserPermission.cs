using BancoContactar.GestionUsuarios.Domain.Enums;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamUserPermission
{
    public int UserId { get; set; }
    public GamUser User { get; set; } = null!;

    public int PermissionDefinitionId { get; set; }
    public GamPermissionDefinition PermissionDefinition { get; set; } = null!;

    public GamAccessType AccessType { get; set; } = GamAccessType.Allow;
}
