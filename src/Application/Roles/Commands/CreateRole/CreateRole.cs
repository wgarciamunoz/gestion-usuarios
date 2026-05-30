using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Roles.Commands.CreateRole;

public record CreateRoleCommand : IRequest<int>
{
    public int RepositoryId { get; init; }
    public string Name { get; init; } = string.Empty;
    public string Description { get; init; } = string.Empty;
    public int? ParentRoleId { get; init; }
}

public class CreateRoleCommandValidator : AbstractValidator<CreateRoleCommand>
{
    private readonly IApplicationDbContext _context;

    public CreateRoleCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.RepositoryId)
            .NotEmpty().WithMessage("El ID del repositorio es obligatorio.");

        RuleFor(v => v.Name)
            .NotEmpty().WithMessage("El nombre del rol es obligatorio.")
            .MaximumLength(100).WithMessage("El nombre no puede superar los 100 caracteres.");

        RuleFor(v => v.Description)
            .MaximumLength(255).WithMessage("La descripción no puede superar los 255 caracteres.");

        RuleFor(v => v)
            .MustAsync(BeUniqueNamePerRepository).WithMessage("Ya existe un rol con ese nombre en el repositorio.");

        RuleFor(v => v)
            .MustAsync(ParentRoleBelongToSameRepository).WithMessage("El rol padre especificado debe existir y pertenecer al mismo repositorio.");
    }

    private async Task<bool> BeUniqueNamePerRepository(CreateRoleCommand command, CancellationToken ct)
    {
        return !await _context.GamRoles
            .AnyAsync(r => r.RepositoryId == command.RepositoryId && r.Name == command.Name, ct);
    }

    private async Task<bool> ParentRoleBelongToSameRepository(CreateRoleCommand command, CancellationToken ct)
    {
        if (!command.ParentRoleId.HasValue || command.ParentRoleId.Value <= 0)
            return true;

        return await _context.GamRoles
            .AnyAsync(r => r.Id == command.ParentRoleId.Value && r.RepositoryId == command.RepositoryId, ct);
    }
}

public class CreateRoleCommandHandler(IApplicationDbContext context) : IRequestHandler<CreateRoleCommand, int>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<int> Handle(CreateRoleCommand request, CancellationToken cancellationToken)
    {
        var role = new GamRole
        {
            RepositoryId = request.RepositoryId,
            Name = request.Name,
            Description = request.Description,
            ParentRoleId = (request.ParentRoleId.HasValue && request.ParentRoleId.Value > 0) ? request.ParentRoleId.Value : null
        };

        _context.GamRoles.Add(role);
        await _context.SaveChangesAsync(cancellationToken);

        return role.Id;
    }
}
