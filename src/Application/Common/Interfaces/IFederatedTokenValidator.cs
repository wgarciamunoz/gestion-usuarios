namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface IFederatedTokenValidator
{
    Task<(string Email, string ExternalId, string Name)> ValidateTokenAsync(string token, string provider, CancellationToken cancellationToken = default);
}
