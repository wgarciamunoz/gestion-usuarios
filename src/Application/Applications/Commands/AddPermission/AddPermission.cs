using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Applications.Commands.AddPermission;

public record AddPermissionCommand : IRequest<int>
{
    public int ApplicationId { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
}

public class AddPermissionCommandValidator : AbstractValidator<AddPermissionCommand>
{
    private readonly IApplicationDbContext _context;

    public AddPermissionCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.ApplicationId)
            .NotEmpty().WithMessage("El ID de la aplicación es obligatorio.");

        RuleFor(v => v.Name)
            .NotEmpty().WithMessage("El nombre del permiso es obligatorio.")
            .MaximumLength(100).WithMessage("El nombre no puede superar los 100 caracteres.")
            .Matches(@"^[a-zA-Z0-9_\-]+$").WithMessage("El nombre del permiso solo puede contener caracteres alfanuméricos, guiones y guiones bajos.");

        RuleFor(v => v.Description)
            .MaximumLength(255).WithMessage("La descripción no puede superar los 255 caracteres.");

        RuleFor(v => v)
            .MustAsync(BeUniqueNamePerApp).WithMessage("Ya existe un permiso con ese nombre definido en la aplicación.");
    }

    private async Task<bool> BeUniqueNamePerApp(AddPermissionCommand command, CancellationToken ct)
    {
        return !await _context.GamPermissionDefinitions
            .AnyAsync(p => p.ApplicationId == command.ApplicationId && p.Name == command.Name, ct);
    }
}

public class AddPermissionCommandHandler(IApplicationDbContext context) : IRequestHandler<AddPermissionCommand, int>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<int> Handle(AddPermissionCommand request, CancellationToken cancellationToken)
    {
        var permission = new GamPermissionDefinition
        {
            ApplicationId = request.ApplicationId,
            Name = request.Name,
            Description = request.Description
        };

        _context.GamPermissionDefinitions.Add(permission);
        await _context.SaveChangesAsync(cancellationToken);

        return permission.Id;
    }
}
