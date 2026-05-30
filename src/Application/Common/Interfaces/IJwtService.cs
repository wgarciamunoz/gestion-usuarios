using BancoContactar.GestionUsuarios.Domain.Entities;

namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface IJwtService
{
    string GenerateToken(GamUser user, IEnumerable<string> roles, IEnumerable<string> permissions);
}
