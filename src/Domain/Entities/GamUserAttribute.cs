namespace BancoContactar.GestionUsuarios.Domain.Entities;

public class GamUserAttribute
{
    public int UserId { get; set; }
    public GamUser User { get; set; } = null!;

    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}
