using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Repositories.Commands.CreateRepository;

public record CreateRepositoryCommand : IRequest<int>
{
    public string Name { get; init; } = string.Empty;
    public string Namespace { get; init; } = string.Empty;
}

public class CreateRepositoryCommandValidator : AbstractValidator<CreateRepositoryCommand>
{
    private readonly IApplicationDbContext _context;

    public CreateRepositoryCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.Name)
            .NotEmpty().WithMessage("El nombre del repositorio es obligatorio.")
            .MaximumLength(100).WithMessage("El nombre no puede superar los 100 caracteres.");

        RuleFor(v => v.Namespace)
            .NotEmpty().WithMessage("El namespace es obligatorio.")
            .MaximumLength(255).WithMessage("El namespace no puede superar los 255 caracteres.");

        RuleFor(v => v.Name)
            .MustAsync(BeUniqueName).WithMessage("Ya existe un repositorio con ese nombre.");
    }

    private async Task<bool> BeUniqueName(string name, CancellationToken ct)
    {
        return !await _context.GamRepositories.AnyAsync(r => r.Name == name, ct);
    }
}

public class CreateRepositoryCommandHandler(IApplicationDbContext context) : IRequestHandler<CreateRepositoryCommand, int>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<int> Handle(CreateRepositoryCommand request, CancellationToken cancellationToken)
    {
        var repository = new GamRepository
        {
            Name = request.Name,
            Namespace = request.Namespace
        };

        _context.GamRepositories.Add(repository);
        await _context.SaveChangesAsync(cancellationToken);

        // Seed default security policy for this repository
        var defaultPolicy = new GamSecurityPolicy
        {
            RepositoryId = repository.Id,
            Name = "Default Policy",
            MinPasswordLength = 8,
            PasswordExpirationDays = 90,
            SessionTimeoutMinutes = 60
        };

        _context.GamSecurityPolicies.Add(defaultPolicy);
        await _context.SaveChangesAsync(cancellationToken);

        return repository.Id;
    }
}
