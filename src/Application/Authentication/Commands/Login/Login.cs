using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Authentication.Commands.Login;

public record LoginCommand : IRequest<LoginResultDto>
{
    public int RepositoryId { get; init; }
    public string UsernameOrEmail { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}

public record LoginResultDto(
    int UserId,
    int RepositoryId,
    string Username,
    string Email,
    string Token,
    IEnumerable<string> Roles,
    IEnumerable<string> Permissions
);

public class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(v => v.RepositoryId)
            .NotEmpty().WithMessage("El ID del repositorio es obligatorio.");

        RuleFor(v => v.UsernameOrEmail)
            .NotEmpty().WithMessage("El usuario o correo electrónico es obligatorio.");

        RuleFor(v => v.Password)
            .NotEmpty().WithMessage("La contraseña es obligatoria.");
    }
}

public class LoginCommandHandler(
    IApplicationDbContext context,
    IPasswordHasher passwordHasher,
    IGamPermissionResolver permissionResolver,
    IJwtService jwtService) : IRequestHandler<LoginCommand, LoginResultDto>
{
    private readonly IApplicationDbContext _context = context;
    private readonly IPasswordHasher _passwordHasher = passwordHasher;
    private readonly IGamPermissionResolver _permissionResolver = permissionResolver;
    private readonly IJwtService _jwtService = jwtService;

    public async Task<LoginResultDto> Handle(LoginCommand request, CancellationToken cancellationToken)
    {
        // 1. Fetch user within the repository
        var user = await _context.GamUsers
            .FirstOrDefaultAsync(u => u.RepositoryId == request.RepositoryId && 
                (u.Username == request.UsernameOrEmail || u.Email == request.UsernameOrEmail), 
                cancellationToken);

        if (user == null)
        {
            throw new UnauthorizedAccessException("Credenciales de acceso no válidas.");
        }

        if (user.Status != GamUserStatus.Active)
        {
            throw new UnauthorizedAccessException($"El acceso de este usuario está bloqueado o suspendido. Estado: {user.Status}");
        }

        if (string.IsNullOrEmpty(user.PasswordHash))
        {
            throw new UnauthorizedAccessException("Credenciales de acceso no válidas.");
        }

        // 2. Verify password
        var isPasswordValid = _passwordHasher.VerifyPassword(request.Password, user.PasswordHash);
        if (!isPasswordValid)
        {
            throw new UnauthorizedAccessException("Credenciales de acceso no válidas.");
        }

        // 3. Get user's assigned roles names
        var roles = await _context.GamUserRoles
            .Where(ur => ur.UserId == user.Id)
            .Select(ur => ur.Role.Name)
            .ToListAsync(cancellationToken);

        // 4. Resolve permissions using the core GAM algorithm
        var permissions = await _permissionResolver.GetResolvedPermissionsAsync(user.Id, cancellationToken);

        // 5. Generate token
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
