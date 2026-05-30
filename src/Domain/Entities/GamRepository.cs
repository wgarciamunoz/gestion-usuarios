using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamRepository : BaseAuditableEntity
{
    public string Name { get; set; } = string.Empty;
    public string Namespace { get; set; } = string.Empty;

    public ICollection<GamSecurityPolicy> SecurityPolicies { get; set; } = new List<GamSecurityPolicy>();
    public ICollection<GamUser> Users { get; set; } = new List<GamUser>();
    public ICollection<GamApplication> Applications { get; set; } = new List<GamApplication>();
    public ICollection<GamRole> Roles { get; set; } = new List<GamRole>();
    public ICollection<GamAuthenticationType> AuthenticationTypes { get; set; } = new List<GamAuthenticationType>();
}
