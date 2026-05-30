using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamRole : BaseAuditableEntity
{
    public int RepositoryId { get; set; }
    public GamRepository Repository { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;

    public int? ParentRoleId { get; set; }
    public GamRole? ParentRole { get; set; }

    public ICollection<GamRole> ChildRoles { get; set; } = new List<GamRole>();
    public ICollection<GamRolePermission> RolePermissions { get; set; } = new List<GamRolePermission>();
}
