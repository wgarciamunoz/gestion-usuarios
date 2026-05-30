using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Common.Security;

public class GamPermissionResolver(IApplicationDbContext context) : IGamPermissionResolver
{
    private readonly IApplicationDbContext _context = context;

    public async Task<bool> HasPermissionAsync(int userId, string permissionName, CancellationToken ct)
    {
        var resolved = await GetResolvedPermissionsAsync(userId, ct);
        return resolved.Contains(permissionName, StringComparer.OrdinalIgnoreCase);
    }

    public async Task<IEnumerable<string>> GetResolvedPermissionsAsync(int userId, CancellationToken ct)
    {
        var user = await _context.GamUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == userId, ct);

        if (user == null || user.Status != GamUserStatus.Active)
            return Enumerable.Empty<string>();

        // 1. Get user's assigned roles
        var assignedRoleIds = await _context.GamUserRoles
            .AsNoTracking()
            .Where(ur => ur.UserId == userId)
            .Select(ur => ur.RoleId)
            .ToListAsync(ct);

        // 2. Resolve role hierarchies (recursively find parent roles)
        var allRoleIds = new HashSet<int>();
        var queue = new Queue<int>(assignedRoleIds);

        while (queue.Count > 0)
            {
                var roleId = queue.Dequeue();
                if (allRoleIds.Add(roleId))
                {
                    // Find if this role has a parent role
                    var parentRoleId = await _context.GamRoles
                        .AsNoTracking()
                        .Where(r => r.Id == roleId)
                        .Select(r => r.ParentRoleId)
                        .FirstOrDefaultAsync(ct);

                    if (parentRoleId.HasValue && parentRoleId.Value > 0)
                    {
                        queue.Enqueue(parentRoleId.Value);
                    }
                }
            }

        // 3. Fetch permissions for all resolved roles
        var rolePermissions = await _context.GamRolePermissions
            .AsNoTracking()
            .Where(rp => allRoleIds.Contains(rp.RoleId))
            .Select(rp => new { rp.PermissionDefinition.Name, rp.AccessType })
            .ToListAsync(ct);

        // 4. Fetch user's direct permissions (overrides)
        var directPermissions = await _context.GamUserPermissions
            .AsNoTracking()
            .Where(up => up.UserId == userId)
            .Select(up => new { up.PermissionDefinition.Name, up.AccessType })
            .ToListAsync(ct);

        // 5. Combine and resolve permissions using the override algorithm
        var permissionMap = new Dictionary<string, GamAccessType>(StringComparer.OrdinalIgnoreCase);

        // A. Apply role-based permissions
        foreach (var rp in rolePermissions)
        {
            if (permissionMap.TryGetValue(rp.Name, out var existingAccess))
            {
                // DENY takes precedence in roles
                if (rp.AccessType == GamAccessType.Deny)
                {
                    permissionMap[rp.Name] = GamAccessType.Deny;
                }
            }
            else
            {
                permissionMap[rp.Name] = rp.AccessType;
            }
        }

        // B. Apply direct user permissions (overrides roles completely)
        foreach (var dp in directPermissions)
        {
            permissionMap[dp.Name] = dp.AccessType;
        }

        // C. Filter those that ended up as ALLOW
        return permissionMap
            .Where(kvp => kvp.Value == GamAccessType.Allow)
            .Select(kvp => kvp.Key)
            .ToList();
    }
}
