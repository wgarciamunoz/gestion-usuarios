using BancoContactar.GestionUsuarios.Application.Authentication.Commands.Login;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Authentication.Commands.LoginFederated;

public record LoginFederatedCommand : IRequest<LoginResultDto>
{
    public int RepositoryId { get; init; }
    public string Token { get; init; } = string.Empty;
    public string Provider { get; init; } = "Microsoft";
}

public class LoginFederatedCommandValidator : AbstractValidator<LoginFederatedCommand>
{
    public LoginFederatedCommandValidator()
    {
        RuleFor(v => v.RepositoryId)
            .NotEmpty().WithMessage("El ID del repositorio es obligatorio.");

        RuleFor(v => v.Token)
            .NotEmpty().WithMessage("El token federado es obligatorio.");

        RuleFor(v => v.Provider)
            .NotEmpty().WithMessage("El proveedor federado es obligatorio.");
    }
}

public class LoginFederatedCommandHandler(
    IApplicationDbContext context,
    IFederatedTokenValidator federatedValidator,
    IGamPermissionResolver permissionResolver,
    IJwtService jwtService) : IRequestHandler<LoginFederatedCommand, LoginResultDto>
{
    private readonly IApplicationDbContext _context = context;
    private readonly IFederatedTokenValidator _federatedValidator = federatedValidator;
    private readonly IGamPermissionResolver _permissionResolver = permissionResolver;
    private readonly IJwtService _jwtService = jwtService;

    public async Task<LoginResultDto> Handle(LoginFederatedCommand request, CancellationToken cancellationToken)
    {
        // 1. Fetch active authentication type for this repository and provider
        var authType = await _context.GamAuthenticationTypes
            .FirstOrDefaultAsync(at => at.RepositoryId == request.RepositoryId && 
                at.Type.ToLower() == request.Provider.ToLower() && 
                at.IsEnabled, 
                cancellationToken);

        if (authType == null)
        {
            throw new UnauthorizedAccessException($"El proveedor de autenticación '{request.Provider}' no está configurado o habilitado en este repositorio del GAM.");
        }

        // 2. Validate the federated token (e.g. Entra ID / Microsoft token)
        var (email, externalId, name) = await _federatedValidator.ValidateTokenAsync(request.Token, request.Provider, cancellationToken);

        if (string.IsNullOrEmpty(email))
        {
            throw new UnauthorizedAccessException("El token federado no contiene un correo electrónico válido.");
        }

        // 2. Retrieve user within the repository matching either the External Key or the Email
        var user = await _context.GamUsers
            .FirstOrDefaultAsync(u => u.RepositoryId == request.RepositoryId && 
                ((u.ExternalProvider == request.Provider && u.ExternalProviderKey == externalId) || 
                 u.Email.ToLower() == email.ToLower()), 
                cancellationToken);

        // 3. Auto-provisioning & Auto-linking logic
        if (user == null)
        {
            // Auto-provision a new user
            var defaultPolicyId = await _context.GamSecurityPolicies
                .Where(p => p.RepositoryId == request.RepositoryId && p.Name == "Default Policy")
                .Select(p => p.Id)
                .Cast<int?>()
                .FirstOrDefaultAsync(cancellationToken);

            var username = email.Split('@')[0];

            user = new GamUser
            {
                RepositoryId = request.RepositoryId,
                SecurityPolicyId = defaultPolicyId,
                Username = username,
                Email = email,
                PasswordHash = null, // Federated login has no local password hash
                Status = GamUserStatus.Active,
                ExternalProvider = request.Provider,
                ExternalProviderKey = externalId
            };

            _context.GamUsers.Add(user);
            await _context.SaveChangesAsync(cancellationToken);
        }
        else
        {
            // Auto-link existing user if external provider info is missing
            if (string.IsNullOrEmpty(user.ExternalProvider) || string.IsNullOrEmpty(user.ExternalProviderKey))
            {
                user.ExternalProvider = request.Provider;
                user.ExternalProviderKey = externalId;
                await _context.SaveChangesAsync(cancellationToken);
            }

            if (user.Status != GamUserStatus.Active)
            {
                throw new UnauthorizedAccessException($"El acceso de este usuario está bloqueado o suspendido. Estado: {user.Status}");
            }
        }

        // 4. Get user's assigned roles names
        var roles = await _context.GamUserRoles
            .Where(ur => ur.UserId == user.Id)
            .Select(ur => ur.Role.Name)
            .ToListAsync(cancellationToken);

        // 5. Resolve permissions using the core GAM algorithm (supporting hierarchical evaluation & overrides)
        var permissions = await _permissionResolver.GetResolvedPermissionsAsync(user.Id, cancellationToken);

        // 6. Generate standard GAM JWT token
        var token = _jwtService.GenerateToken(user, roles, permissions);

        return new LoginResultDto(
            user.Id,
            user.RepositoryId,
            user.Username,
            user.Email,
            token,
            roles,
            permissions
        );
    }
}
