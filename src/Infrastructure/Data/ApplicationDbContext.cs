using System.Reflection;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Infrastructure.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options), IApplicationDbContext
{
    public DbSet<QueueJob> QueueJobs => Set<QueueJob>();
    public DbSet<GamRepository> GamRepositories => Set<GamRepository>();
    public DbSet<GamSecurityPolicy> GamSecurityPolicies => Set<GamSecurityPolicy>();
    public DbSet<GamUser> GamUsers => Set<GamUser>();
    public DbSet<GamApplication> GamApplications => Set<GamApplication>();
    public DbSet<GamPermissionDefinition> GamPermissionDefinitions => Set<GamPermissionDefinition>();
    public DbSet<GamRole> GamRoles => Set<GamRole>();
    public DbSet<GamRolePermission> GamRolePermissions => Set<GamRolePermission>();
    public DbSet<GamUserRole> GamUserRoles => Set<GamUserRole>();
    public DbSet<GamUserPermission> GamUserPermissions => Set<GamUserPermission>();
    public DbSet<GamUserAttribute> GamUserAttributes => Set<GamUserAttribute>();
    public DbSet<GamAuthenticationType> GamAuthenticationTypes => Set<GamAuthenticationType>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
        base.OnModelCreating(builder);
    }
}

public class ReadApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options), IReadApplicationDbContext
{
    public IQueryable<QueueJob> QueueJobs => Set<QueueJob>().AsNoTracking();
    public IQueryable<GamRepository> GamRepositories => Set<GamRepository>().AsNoTracking();
    public IQueryable<GamSecurityPolicy> GamSecurityPolicies => Set<GamSecurityPolicy>().AsNoTracking();
    public IQueryable<GamUser> GamUsers => Set<GamUser>().AsNoTracking();
    public IQueryable<GamApplication> GamApplications => Set<GamApplication>().AsNoTracking();
    public IQueryable<GamPermissionDefinition> GamPermissionDefinitions => Set<GamPermissionDefinition>().AsNoTracking();
    public IQueryable<GamRole> GamRoles => Set<GamRole>().AsNoTracking();
    public IQueryable<GamRolePermission> GamRolePermissions => Set<GamRolePermission>().AsNoTracking();
    public IQueryable<GamUserRole> GamUserRoles => Set<GamUserRole>().AsNoTracking();
    public IQueryable<GamUserPermission> GamUserPermissions => Set<GamUserPermission>().AsNoTracking();
    public IQueryable<GamUserAttribute> GamUserAttributes => Set<GamUserAttribute>().AsNoTracking();
    public IQueryable<GamAuthenticationType> GamAuthenticationTypes => Set<GamAuthenticationType>().AsNoTracking();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
        base.OnModelCreating(builder);
    }
}
