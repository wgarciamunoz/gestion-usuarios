using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Users.Commands.RegisterUser;

public record RegisterUserCommand : IRequest<int>
{
    public int RepositoryId { get; init; }
    public string Username { get; init; } = string.Empty;
    public string Email { get; init; } = string.Empty;
    public string Password { get; init; } = string.Empty;
}

public class RegisterUserCommandValidator : AbstractValidator<RegisterUserCommand>
{
    private readonly IApplicationDbContext _context;

    public RegisterUserCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.RepositoryId)
            .NotEmpty().WithMessage("El ID del repositorio es obligatorio.");

        RuleFor(v => v.Username)
            .NotEmpty().WithMessage("El nombre de usuario es obligatorio.")
            .MaximumLength(100).WithMessage("El nombre de usuario no puede superar los 100 caracteres.");

        RuleFor(v => v.Email)
            .NotEmpty().WithMessage("El correo electrónico es obligatorio.")
            .EmailAddress().WithMessage("El correo electrónico especificado no tiene un formato válido.")
            .MaximumLength(255).WithMessage("El correo electrónico no puede superar los 255 caracteres.");

        RuleFor(v => v.Password)
            .NotEmpty().WithMessage("La contraseña es obligatoria.")
            .MinimumLength(8).WithMessage("La contraseña debe tener al menos 8 caracteres.");

        RuleFor(v => v)
            .MustAsync(BeUniqueUsernamePerRepository).WithMessage("El nombre de usuario especificado ya existe en este repositorio.");

        RuleFor(v => v)
            .MustAsync(BeUniqueEmailPerRepository).WithMessage("El correo electrónico especificado ya está registrado en este repositorio.");
    }

    private async Task<bool> BeUniqueUsernamePerRepository(RegisterUserCommand command, CancellationToken ct)
    {
        return !await _context.GamUsers
            .AnyAsync(u => u.RepositoryId == command.RepositoryId && u.Username == command.Username, ct);
    }

    private async Task<bool> BeUniqueEmailPerRepository(RegisterUserCommand command, CancellationToken ct)
    {
        return !await _context.GamUsers
            .AnyAsync(u => u.RepositoryId == command.RepositoryId && u.Email == command.Email, ct);
    }
}

public class RegisterUserCommandHandler(
    IApplicationDbContext context,
    IPasswordHasher passwordHasher) : IRequestHandler<RegisterUserCommand, int>
{
    private readonly IApplicationDbContext _context = context;
    private readonly IPasswordHasher _passwordHasher = passwordHasher;

    public async Task<int> Handle(RegisterUserCommand request, CancellationToken cancellationToken)
    {
        // Find default policy for the repository if exists
        var defaultPolicyId = await _context.GamSecurityPolicies
            .Where(p => p.RepositoryId == request.RepositoryId && p.Name == "Default Policy")
            .Select(p => p.Id)
            .Cast<int?>()
            .FirstOrDefaultAsync(cancellationToken);

        var user = new GamUser
        {
            RepositoryId = request.RepositoryId,
            SecurityPolicyId = defaultPolicyId,
            Username = request.Username,
            Email = request.Email,
            PasswordHash = _passwordHasher.HashPassword(request.Password),
            Status = GamUserStatus.Active
        };

        _context.GamUsers.Add(user);
        await _context.SaveChangesAsync(cancellationToken);

        return user.Id;
    }
}
