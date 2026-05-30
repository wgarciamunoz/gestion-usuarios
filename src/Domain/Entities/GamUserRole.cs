namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamUserRole
{
    public int UserId { get; set; }
    public GamUser User { get; set; } = null!;

    public int RoleId { get; set; }
    public GamRole Role { get; set; } = null!;
}
