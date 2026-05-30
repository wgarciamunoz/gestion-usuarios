using BancoContactar.GestionUsuarios.Domain.Common;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamSecurityPolicy : BaseAuditableEntity
{
    public int RepositoryId { get; set; }
    public GamRepository Repository { get; set; } = null!;

    public string Name { get; set; } = string.Empty;
    public int PasswordExpirationDays { get; set; } = 90;
    public int MinPasswordLength { get; set; } = 8;
    public int SessionTimeoutMinutes { get; set; } = 60;
}
