using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace BancoContactar.GestionUsuarios.Infrastructure.Data;

public class ApplicationDbContextInitialiser(
    ILogger<ApplicationDbContextInitialiser> logger,
    ApplicationDbContext context,
    IPasswordHasher passwordHasher)
{
    private readonly ILogger<ApplicationDbContextInitialiser> _logger = logger;
    private readonly ApplicationDbContext _context = context;
    private readonly IPasswordHasher _passwordHasher = passwordHasher;

    public async Task InitializeAsync()
    {
        try
        {
            // Auto-run migrations to create the new GAM tables on the existing DB
            await _context.Database.MigrateAsync();

            // Create legacy ColaProcesosJava table if it doesn't exist (e.g. on a fresh local DB)
            const string createLegacyTableSql = @"
                CREATE TABLE IF NOT EXISTS ""ColaProcesosJava"" (
                    ""IdProceso"" SERIAL PRIMARY KEY,
                    ""ComandoJson"" TEXT NOT NULL,
                    ""Estado"" VARCHAR(50) NOT NULL DEFAULT 'PENDIENTE',
                    ""FechaRegistro"" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    ""LatenciaTriggerMs"" DOUBLE PRECISION NULL,
                    ""ResultadoSalida"" TEXT NULL
                );";
            await _context.Database.ExecuteSqlRawAsync(createLegacyTableSql);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ocurrió un error al inicializar la base de datos.");
            throw;
        }
    }

    public async Task SeedAsync()
    {
        try
        {
            await TrySeedAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Ocurrió un error al sembrar los datos iniciales.");
            throw;
        }
    }

    private async Task TrySeedAsync()
    {
        // 1. Seed Repositories
        if (!await _context.GamRepositories.AnyAsync())
        {
            _logger.LogInformation("Sembrando datos iniciales del GAM...");

            var repository = new GamRepository
            {
                Name = "Banco Contactar",
                Namespace = "BancoContactar.GestionUsuarios"
            };
            _context.GamRepositories.Add(repository);
            await _context.SaveChangesAsync();

            // 2. Seed Default Security Policy
            var policy = new GamSecurityPolicy
            {
                RepositoryId = repository.Id,
                Name = "Default Policy",
                MinPasswordLength = 8,
                PasswordExpirationDays = 90,
                SessionTimeoutMinutes = 60
            };
            _context.GamSecurityPolicies.Add(policy);
            await _context.SaveChangesAsync();

            // 3. Seed Default Application
            var app = new GamApplication
            {
                RepositoryId = repository.Id,
                Name = "Backoffice IAM",
                ClientId = "backoffice-iam-client",
                ClientSecret = "backoffice-secret-2026"
            };
            _context.GamApplications.Add(app);
            await _context.SaveChangesAsync();

            // 3.5. Seed Default Authentication Types
            var localAuth = new GamAuthenticationType
            {
                RepositoryId = repository.Id,
                Name = "Local",
                Type = "Local",
                IsEnabled = true
            };
            var microsoftAuth = new GamAuthenticationType
            {
                RepositoryId = repository.Id,
                Name = "Microsoft Entra ID",
                Type = "Microsoft",
                ClientId = "3f8a4c17-placeholder",
                TenantId = "common",
                ClientSecret = "",
                IsEnabled = false // Disabled by default until configured
            };
            _context.GamAuthenticationTypes.AddRange(localAuth, microsoftAuth);
            await _context.SaveChangesAsync();

            // 4. Seed Permissions Definitions
            var perm1 = new GamPermissionDefinition { ApplicationId = app.Id, Name = "user_create", Description = "Crear usuarios" };
            var perm2 = new GamPermissionDefinition { ApplicationId = app.Id, Name = "user_delete", Description = "Eliminar usuarios" };
            var perm3 = new GamPermissionDefinition { ApplicationId = app.Id, Name = "role_manage", Description = "Gestionar roles" };
            var perm4 = new GamPermissionDefinition { ApplicationId = app.Id, Name = "app_manage", Description = "Gestionar aplicaciones" };
            _context.GamPermissionDefinitions.AddRange(perm1, perm2, perm3, perm4);
            await _context.SaveChangesAsync();

            // 5. Seed Roles
            var adminRole = new GamRole
            {
                RepositoryId = repository.Id,
                Name = "Administrator",
                Description = "Administrador global de seguridad"
            };
            _context.GamRoles.Add(adminRole);
            await _context.SaveChangesAsync();

            // 6. Link permissions to role as ALLOW
            _context.GamRolePermissions.AddRange(
                new GamRolePermission { RoleId = adminRole.Id, PermissionDefinitionId = perm1.Id, AccessType = GamAccessType.Allow },
                new GamRolePermission { RoleId = adminRole.Id, PermissionDefinitionId = perm2.Id, AccessType = GamAccessType.Allow },
                new GamRolePermission { RoleId = adminRole.Id, PermissionDefinitionId = perm3.Id, AccessType = GamAccessType.Allow },
                new GamRolePermission { RoleId = adminRole.Id, PermissionDefinitionId = perm4.Id, AccessType = GamAccessType.Allow }
            );

            // 7. Seed Admin User
            var adminUser = new GamUser
            {
                RepositoryId = repository.Id,
                SecurityPolicyId = policy.Id,
                Username = "admin",
                Email = "admin@contactar.com.co",
                PasswordHash = _passwordHasher.HashPassword("Admin123!"),
                Status = GamUserStatus.Active
            };
            _context.GamUsers.Add(adminUser);
            await _context.SaveChangesAsync();

            // 8. Assign Role to User
            _context.GamUserRoles.Add(new GamUserRole { UserId = adminUser.Id, RoleId = adminRole.Id });
            await _context.SaveChangesAsync();

            _logger.LogInformation("Sembrado de datos del GAM completo con éxito!");
        }
    }
}
