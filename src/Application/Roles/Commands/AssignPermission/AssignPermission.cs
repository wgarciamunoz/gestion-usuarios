using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Roles.Commands.AssignPermission;

public record AssignPermissionToRoleCommand : IRequest<bool>
{
    public int RoleId { get; init; }
    public int PermissionDefinitionId { get; init; }
    public GamAccessType AccessType { get; init; } = GamAccessType.Allow;
}

public class AssignPermissionToRoleCommandValidator : AbstractValidator<AssignPermissionToRoleCommand>
{
    private readonly IApplicationDbContext _context;

    public AssignPermissionToRoleCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.RoleId)
            .NotEmpty().WithMessage("El ID del rol es obligatorio.");

        RuleFor(v => v.PermissionDefinitionId)
            .NotEmpty().WithMessage("El ID de la definición de permiso es obligatorio.");

        RuleFor(v => v.AccessType)
            .IsInEnum().WithMessage("El tipo de acceso especificado no es válido.");

        RuleFor(v => v)
            .MustAsync(EntitiesBelongToSameRepository).WithMessage("El rol y el permiso deben pertenecer al mismo repositorio de seguridad.");
    }

    private async Task<bool> EntitiesBelongToSameRepository(AssignPermissionToRoleCommand command, CancellationToken ct)
    {
        var roleRepositoryId = await _context.GamRoles
            .Where(r => r.Id == command.RoleId)
            .Select(r => r.RepositoryId)
            .FirstOrDefaultAsync(ct);

        var permRepositoryId = await _context.GamPermissionDefinitions
            .Where(p => p.Id == command.PermissionDefinitionId)
            .Select(p => p.Application.RepositoryId)
            .FirstOrDefaultAsync(ct);

        if (roleRepositoryId == 0 || permRepositoryId == 0)
            return false;

        return roleRepositoryId == permRepositoryId;
    }
}

public class AssignPermissionToRoleCommandHandler(IApplicationDbContext context) : IRequestHandler<AssignPermissionToRoleCommand, bool>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<bool> Handle(AssignPermissionToRoleCommand request, CancellationToken cancellationToken)
    {
        // Check if relationship already exists
        var existing = await _context.GamRolePermissions
            .FirstOrDefaultAsync(rp => rp.RoleId == request.RoleId && rp.PermissionDefinitionId == request.PermissionDefinitionId, cancellationToken);

        if (existing != null)
        {
            existing.AccessType = request.AccessType;
        }
        else
        {
            var rolePermission = new GamRolePermission
            {
                RoleId = request.RoleId,
                PermissionDefinitionId = request.PermissionDefinitionId,
                AccessType = request.AccessType
            };
            _context.GamRolePermissions.Add(rolePermission);
        }

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }
}
