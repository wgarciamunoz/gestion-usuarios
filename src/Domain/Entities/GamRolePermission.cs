using BancoContactar.GestionUsuarios.Domain.Enums;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamRolePermission
{
    public int RoleId { get; set; }
    public GamRole Role { get; set; } = null!;

    public int PermissionDefinitionId { get; set; }
    public GamPermissionDefinition PermissionDefinition { get; set; } = null!;

    public GamAccessType AccessType { get; set; } = GamAccessType.Allow;
}
