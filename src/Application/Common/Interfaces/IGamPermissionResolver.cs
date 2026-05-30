namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface IGamPermissionResolver
{
    Task<bool> HasPermissionAsync(int userId, string permissionName, CancellationToken ct);
    Task<IEnumerable<string>> GetResolvedPermissionsAsync(int userId, CancellationToken ct);
}
