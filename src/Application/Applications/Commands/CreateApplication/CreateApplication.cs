using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Applications.Commands.CreateApplication;

public record CreateApplicationCommand : IRequest<int>
{
    public int RepositoryId { get; init; }
    public string Name { get; init; } = string.Empty;
    public string ClientId { get; init; } = string.Empty;
    public string ClientSecret { get; init; } = string.Empty;
}

public class CreateApplicationCommandValidator : AbstractValidator<CreateApplicationCommand>
{
    private readonly IApplicationDbContext _context;

    public CreateApplicationCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.RepositoryId)
            .NotEmpty().WithMessage("El ID del repositorio es obligatorio.");

        RuleFor(v => v.Name)
            .NotEmpty().WithMessage("El nombre de la aplicación es obligatorio.")
            .MaximumLength(100).WithMessage("El nombre no puede superar los 100 caracteres.");

        RuleFor(v => v.ClientId)
            .NotEmpty().WithMessage("El ClientId es obligatorio.")
            .MaximumLength(100).WithMessage("El ClientId no puede superar los 100 caracteres.");

        RuleFor(v => v.ClientSecret)
            .NotEmpty().WithMessage("El ClientSecret es obligatorio.");

        RuleFor(v => v.RepositoryId)
            .MustAsync(RepositoryExists).WithMessage("El repositorio especificado no existe.");

        RuleFor(v => v.ClientId)
            .MustAsync(BeUniqueClientId).WithMessage("El ClientId especificado ya está en uso.");
    }

    private async Task<bool> RepositoryExists(int repId, CancellationToken ct)
    {
        return await _context.GamRepositories.AnyAsync(r => r.Id == repId, ct);
    }

    private async Task<bool> BeUniqueClientId(string clientId, CancellationToken ct)
    {
        return !await _context.GamApplications.AnyAsync(a => a.ClientId == clientId, ct);
    }
}

public class CreateApplicationCommandHandler(IApplicationDbContext context) : IRequestHandler<CreateApplicationCommand, int>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<int> Handle(CreateApplicationCommand request, CancellationToken cancellationToken)
    {
        var application = new GamApplication
        {
            RepositoryId = request.RepositoryId,
            Name = request.Name,
            ClientId = request.ClientId,
            ClientSecret = request.ClientSecret
        };

        _context.GamApplications.Add(application);
        await _context.SaveChangesAsync(cancellationToken);
        return application.Id;
    }
}
