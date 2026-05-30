using System.Reflection;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Application.Common.Security;
using MediatR;

namespace BancoContactar.GestionUsuarios.Application.Common.Behaviours;

public class AuthorizationBehaviour<TRequest, TResponse>(
    ICurrentUser currentUser,
    IGamPermissionResolver permissionResolver) : IPipelineBehavior<TRequest, TResponse>
    where TRequest : notnull
{
    private readonly ICurrentUser _currentUser = currentUser;
    private readonly IGamPermissionResolver _permissionResolver = permissionResolver;

    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken cancellationToken)
    {
        var permissionAttributes = request.GetType()
            .GetCustomAttributes<HasPermissionAttribute>(true);

        if (permissionAttributes.Any())
        {
            // 1. Must be authenticated
            if (!_currentUser.IsAuthenticated || !_currentUser.UserId.HasValue)
            {
                throw new UnauthorizedAccessException("El usuario no está autenticado.");
            }

            // 2. Must possess all required permissions (logical AND)
            foreach (var attribute in permissionAttributes)
            {
                var isAuthorized = await _permissionResolver.HasPermissionAsync(
                    _currentUser.UserId.Value, 
                    attribute.Permission, 
                    cancellationToken);

                if (!isAuthorized)
                {
                    throw new UnauthorizedAccessException($"No tiene los permisos requeridos para realizar esta acción ({attribute.Permission}).");
                }
            }
        }

        // Pass to the next handler in pipeline
        return await next();
    }
}
