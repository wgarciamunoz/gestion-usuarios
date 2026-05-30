using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface IApplicationDbContext
{
    DbSet<QueueJob> QueueJobs { get; }
    DbSet<GamRepository> GamRepositories { get; }
    DbSet<GamSecurityPolicy> GamSecurityPolicies { get; }
    DbSet<GamUser> GamUsers { get; }
    DbSet<GamApplication> GamApplications { get; }
    DbSet<GamPermissionDefinition> GamPermissionDefinitions { get; }
    DbSet<GamRole> GamRoles { get; }
    DbSet<GamRolePermission> GamRolePermissions { get; }
    DbSet<GamUserRole> GamUserRoles { get; }
    DbSet<GamUserPermission> GamUserPermissions { get; }
    DbSet<GamUserAttribute> GamUserAttributes { get; }
    DbSet<GamAuthenticationType> GamAuthenticationTypes { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}

public interface IReadApplicationDbContext
{
    IQueryable<QueueJob> QueueJobs { get; }
    IQueryable<GamRepository> GamRepositories { get; }
    IQueryable<GamSecurityPolicy> GamSecurityPolicies { get; }
    IQueryable<GamUser> GamUsers { get; }
    IQueryable<GamApplication> GamApplications { get; }
    IQueryable<GamPermissionDefinition> GamPermissionDefinitions { get; }
    IQueryable<GamRole> GamRoles { get; }
    IQueryable<GamRolePermission> GamRolePermissions { get; }
    IQueryable<GamUserRole> GamUserRoles { get; }
    IQueryable<GamUserPermission> GamUserPermissions { get; }
    IQueryable<GamUserAttribute> GamUserAttributes { get; }
    IQueryable<GamAuthenticationType> GamAuthenticationTypes { get; }
}
