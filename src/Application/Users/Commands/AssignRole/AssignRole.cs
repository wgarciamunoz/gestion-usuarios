using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Users.Commands.AssignRole;

public record AssignRoleToUserCommand : IRequest<bool>
{
    public int UserId { get; init; }
    public int RoleId { get; init; }
}

public class AssignRoleToUserCommandValidator : AbstractValidator<AssignRoleToUserCommand>
{
    private readonly IApplicationDbContext _context;

    public AssignRoleToUserCommandValidator(IApplicationDbContext context)
    {
        _context = context;

        RuleFor(v => v.UserId)
            .NotEmpty().WithMessage("El ID del usuario es obligatorio.");

        RuleFor(v => v.RoleId)
            .NotEmpty().WithMessage("El ID del rol es obligatorio.");

        RuleFor(v => v)
            .MustAsync(BelongToSameRepository).WithMessage("El usuario y el rol deben pertenecer al mismo repositorio de seguridad.");
    }

    private async Task<bool> BelongToSameRepository(AssignRoleToUserCommand command, CancellationToken ct)
    {
        var userRepId = await _context.GamUsers
            .Where(u => u.Id == command.UserId)
            .Select(u => u.RepositoryId)
            .FirstOrDefaultAsync(ct);

        var roleRepId = await _context.GamRoles
            .Where(r => r.Id == command.RoleId)
            .Select(r => r.RepositoryId)
            .FirstOrDefaultAsync(ct);

        if (userRepId == 0 || roleRepId == 0)
            return false;

        return userRepId == roleRepId;
    }
}

public class AssignRoleToUserCommandHandler(IApplicationDbContext context) : IRequestHandler<AssignRoleToUserCommand, bool>
{
    private readonly IApplicationDbContext _context = context;

    public async Task<bool> Handle(AssignRoleToUserCommand request, CancellationToken cancellationToken)
    {
        // Check if already assigned
        var exists = await _context.GamUserRoles
            .AnyAsync(ur => ur.UserId == request.UserId && ur.RoleId == request.RoleId, cancellationToken);

        if (!exists)
        {
            var userRole = new GamUserRole
            {
                UserId = request.UserId,
                RoleId = request.RoleId
            };
            _context.GamUserRoles.Add(userRole);
            await _context.SaveChangesAsync(cancellationToken);
        }

        return true;
    }
}
