using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace BancoContactar.GestionUsuarios.Infrastructure.Data.Configurations;

public class GamRepositoryConfiguration : IEntityTypeConfiguration<GamRepository>
{
    public void Configure(EntityTypeBuilder<GamRepository> builder)
    {
        builder.HasKey(r => r.Id);
        
        builder.Property(r => r.Name)
            .HasMaxLength(100)
            .IsRequired();
            
        builder.Property(r => r.Namespace)
            .HasMaxLength(255)
            .IsRequired();

        builder.HasIndex(r => r.Name).IsUnique();
    }
}

public class GamSecurityPolicyConfiguration : IEntityTypeConfiguration<GamSecurityPolicy>
{
    public void Configure(EntityTypeBuilder<GamSecurityPolicy> builder)
    {
        builder.HasKey(sp => sp.Id);

        builder.Property(sp => sp.Name)
            .HasMaxLength(100)
            .IsRequired();

        // Unique Policy Name per Repository
        builder.HasIndex(sp => new { sp.RepositoryId, sp.Name }).IsUnique();

        builder.HasOne(sp => sp.Repository)
            .WithMany(r => r.SecurityPolicies)
            .HasForeignKey(sp => sp.RepositoryId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class GamUserConfiguration : IEntityTypeConfiguration<GamUser>
{
    public void Configure(EntityTypeBuilder<GamUser> builder)
    {
        builder.HasKey(u => u.Id);

        builder.Property(u => u.Username)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(u => u.Email)
            .HasMaxLength(255)
            .IsRequired();

        builder.Property(u => u.PasswordHash)
            .HasMaxLength(255);

        builder.Property(u => u.ExternalProvider)
            .HasMaxLength(50);

        builder.Property(u => u.ExternalProviderKey)
            .HasMaxLength(255);

        // Unique Username & Email per Repository
        builder.HasIndex(u => new { u.RepositoryId, u.Username }).IsUnique();
        builder.HasIndex(u => new { u.RepositoryId, u.Email }).IsUnique();
        
        // Unique External login per Repository
        builder.HasIndex(u => new { u.RepositoryId, u.ExternalProvider, u.ExternalProviderKey })
            .HasDatabaseName("IX_GamUsers_ExternalProvider")
            .IsUnique()
            .HasFilter("\"ExternalProvider\" IS NOT NULL AND \"ExternalProviderKey\" IS NOT NULL");

        builder.HasOne(u => u.Repository)
            .WithMany(r => r.Users)
            .HasForeignKey(u => u.RepositoryId)
            .OnDelete(DeleteBehavior.Cascade);

        // Restrict delete on SecurityPolicy to avoid multiple cascade paths in SQL Server
        builder.HasOne(u => u.SecurityPolicy)
            .WithMany()
            .HasForeignKey(u => u.SecurityPolicyId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class GamApplicationConfiguration : IEntityTypeConfiguration<GamApplication>
{
    public void Configure(EntityTypeBuilder<GamApplication> builder)
    {
        builder.HasKey(a => a.Id);

        builder.Property(a => a.Name)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(a => a.ClientId)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(a => a.ClientSecret)
            .HasMaxLength(255)
            .IsRequired();

        builder.HasIndex(a => new { a.RepositoryId, a.Name }).IsUnique();
        builder.HasIndex(a => a.ClientId).IsUnique();

        builder.HasOne(a => a.Repository)
            .WithMany(r => r.Applications)
            .HasForeignKey(a => a.RepositoryId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class GamPermissionDefinitionConfiguration : IEntityTypeConfiguration<GamPermissionDefinition>
{
    public void Configure(EntityTypeBuilder<GamPermissionDefinition> builder)
    {
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Name)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(p => p.Description)
            .HasMaxLength(255);

        // Unique Permission per Application
        builder.HasIndex(p => new { p.ApplicationId, p.Name }).IsUnique();

        builder.HasOne(p => p.Application)
            .WithMany(a => a.PermissionDefinitions)
            .HasForeignKey(p => p.ApplicationId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class GamRoleConfiguration : IEntityTypeConfiguration<GamRole>
{
    public void Configure(EntityTypeBuilder<GamRole> builder)
    {
        builder.HasKey(r => r.Id);

        builder.Property(r => r.Name)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(r => r.Description)
            .HasMaxLength(255);

        builder.HasIndex(r => new { r.RepositoryId, r.Name }).IsUnique();

        builder.HasOne(r => r.Repository)
            .WithMany(rep => rep.Roles)
            .HasForeignKey(r => r.RepositoryId)
            .OnDelete(DeleteBehavior.Cascade);

        // Self-referencing role hierarchy - MUST use Restrict to prevent SQL Server cycles
        builder.HasOne(r => r.ParentRole)
            .WithMany(pr => pr.ChildRoles)
            .HasForeignKey(r => r.ParentRoleId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class GamRolePermissionConfiguration : IEntityTypeConfiguration<GamRolePermission>
{
    public void Configure(EntityTypeBuilder<GamRolePermission> builder)
    {
        builder.HasKey(rp => new { rp.RoleId, rp.PermissionDefinitionId });

        builder.HasOne(rp => rp.Role)
            .WithMany(r => r.RolePermissions)
            .HasForeignKey(rp => rp.RoleId)
            .OnDelete(DeleteBehavior.Cascade);

        // Use Restrict to avoid multiple cascade paths from Application/Repository
        builder.HasOne(rp => rp.PermissionDefinition)
            .WithMany()
            .HasForeignKey(rp => rp.PermissionDefinitionId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class GamUserRoleConfiguration : IEntityTypeConfiguration<GamUserRole>
{
    public void Configure(EntityTypeBuilder<GamUserRole> builder)
    {
        builder.HasKey(ur => new { ur.UserId, ur.RoleId });

        builder.HasOne(ur => ur.User)
            .WithMany(u => u.UserRoles)
            .HasForeignKey(ur => ur.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Use Restrict to avoid multiple cascade paths from Repository
        builder.HasOne(ur => ur.Role)
            .WithMany()
            .HasForeignKey(ur => ur.RoleId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class GamUserPermissionConfiguration : IEntityTypeConfiguration<GamUserPermission>
{
    public void Configure(EntityTypeBuilder<GamUserPermission> builder)
    {
        builder.HasKey(up => new { up.UserId, up.PermissionDefinitionId });

        builder.HasOne(up => up.User)
            .WithMany(u => u.UserPermissions)
            .HasForeignKey(up => up.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        // Use Restrict to avoid multiple cascade paths from Application/Repository
        builder.HasOne(up => up.PermissionDefinition)
            .WithMany()
            .HasForeignKey(up => up.PermissionDefinitionId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

public class GamUserAttributeConfiguration : IEntityTypeConfiguration<GamUserAttribute>
{
    public void Configure(EntityTypeBuilder<GamUserAttribute> builder)
    {
        builder.HasKey(ua => new { ua.UserId, ua.Key });

        builder.Property(ua => ua.Key)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(ua => ua.Value)
            .IsRequired(false);

        builder.HasOne(ua => ua.User)
            .WithMany(u => u.Attributes)
            .HasForeignKey(ua => ua.UserId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}

public class GamAuthenticationTypeConfiguration : IEntityTypeConfiguration<GamAuthenticationType>
{
    public void Configure(EntityTypeBuilder<GamAuthenticationType> builder)
    {
        builder.HasKey(at => at.Id);

        builder.Property(at => at.Name)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(at => at.Type)
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(at => at.ClientId)
            .HasMaxLength(100)
            .IsRequired(false);

        builder.Property(at => at.ClientSecret)
            .HasMaxLength(255)
            .IsRequired(false);

        builder.Property(at => at.TenantId)
            .HasMaxLength(255)
            .IsRequired(false);

        // Unique Auth Type Name per Repository
        builder.HasIndex(at => new { at.RepositoryId, at.Name }).IsUnique();

        builder.HasOne(at => at.Repository)
            .WithMany(r => r.AuthenticationTypes)
            .HasForeignKey(at => at.RepositoryId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
