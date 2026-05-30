using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Users.Commands.AssignPermission;

public record AssignDirectPermissionToUserCommand : IRequest<bool>
{
    public int UserId { get; init; }
    public int PermissionDefinitionId { get; init; }
    public GamAccessType AccessType { get; init; } = GamAccessType.Allow;
}

public class AssignDirectPermissionToUserCommandValidator : AbstractValidator<AssignDirectPermissionToUserCommand>
{
    private readonly IApplicationDbContext _context;

    public AssignDirectPermissionToUserCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.UserId)
            .NotEmpty().WithMessage("El ID del usuario es obligatorio.");

        RuleFor(v => v.PermissionDefinitionId)
            .NotEmpty().WithMessage("El ID de la definición de permiso es obligatorio.");

        RuleFor(v => v.AccessType)
            .IsInEnum().WithMessage("El tipo de acceso especificado no es válido.");

        RuleFor(v => v)
            .MustAsync(BelongToSameRepository).WithMessage("El usuario y el permiso deben pertenecer al mismo repositorio de seguridad.");
    }

    private async Task<bool> BelongToSameRepository(AssignDirectPermissionToUserCommand command, CancellationToken ct)
    {
        var userRepId = await _context.GamUsers
            .Where(u => u.Id == command.UserId)
            .Select(u => u.RepositoryId)
            .FirstOrDefaultAsync(ct);

        var permRepId = await _context.GamPermissionDefinitions
            .Where(p => p.Id == command.PermissionDefinitionId)
            .Select(p => p.Application.RepositoryId)
            .FirstOrDefaultAsync(ct);

        if (userRepId == 0 || permRepId == 0)
            return false;

        return userRepId == permRepId;
    }
}

public class AssignDirectPermissionToUserCommandHandler(IApplicationDbContext context) : IRequestHandler<AssignDirectPermissionToUserCommand, bool>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<bool> Handle(AssignDirectPermissionToUserCommand request, CancellationToken cancellationToken)
    {
        var existing = await _context.GamUserPermissions
            .FirstOrDefaultAsync(up => up.UserId == request.UserId && up.PermissionDefinitionId == request.PermissionDefinitionId, cancellationToken);

        if (existing != null)
        {
            existing.AccessType = request.AccessType;
        }
        else
        {
            var userPerm = new GamUserPermission
            {
                UserId = request.UserId,
                PermissionDefinitionId = request.PermissionDefinitionId,
                AccessType = request.AccessType
            };
            _context.GamUserPermissions.Add(userPerm);
        }

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }
}
