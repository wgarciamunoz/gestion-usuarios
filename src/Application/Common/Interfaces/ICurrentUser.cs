namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface ICurrentUser
{
    int? UserId { get; }
    int? RepositoryId { get; }
    string? Username { get; }
    bool IsAuthenticated { get; }
}
