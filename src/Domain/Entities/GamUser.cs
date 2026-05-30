using BancoContactar.GestionUsuarios.Domain.Common;
using BancoContactar.GestionUsuarios.Domain.Enums;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamUser : BaseAuditableEntity
{
    public int RepositoryId { get; set; }
    public GamRepository Repository { get; set; } = null!;

    public int? SecurityPolicyId { get; set; }
    public GamSecurityPolicy? SecurityPolicy { get; set; }

    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? PasswordHash { get; set; }
    public GamUserStatus Status { get; set; } = GamUserStatus.Active;

    public string? ExternalProvider { get; set; }
    public string? ExternalProviderKey { get; set; }

    public ICollection<GamUserRole> UserRoles { get; set; } = new List<GamUserRole>();
    public ICollection<GamUserPermission> UserPermissions { get; set; } = new List<GamUserPermission>();
    public ICollection<GamUserAttribute> Attributes { get; set; } = new List<GamUserAttribute>();
}
