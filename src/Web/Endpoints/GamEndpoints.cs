using BancoContactar.GestionUsuarios.Application.Authentication.Commands.Login;
using BancoContactar.GestionUsuarios.Application.Authentication.Commands.LoginFederated;
using BancoContactar.GestionUsuarios.Application.Applications.Commands.CreateApplication;
using BancoContactar.GestionUsuarios.Application.Applications.Commands.AddPermission;
using BancoContactar.GestionUsuarios.Application.Repositories.Commands.CreateRepository;
using BancoContactar.GestionUsuarios.Application.Roles.Commands.CreateRole;
using BancoContactar.GestionUsuarios.Application.Roles.Commands.AssignPermission;
using BancoContactar.GestionUsuarios.Application.Users.Commands.RegisterUser;
using BancoContactar.GestionUsuarios.Application.Users.Commands.AssignRole;
using BancoContactar.GestionUsuarios.Application.Users.Commands.AssignPermission;
using MediatR;
using Microsoft.AspNetCore.Mvc;

using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Web.Endpoints;

public static class GamEndpoints
{
    public static void MapGamEndpoints(this RouteGroupBuilder group)
    {
        // --- READ/QUERY ENDPOINTS FOR BACKOFFICE ---

        group.MapGet("/repositories", async (IApplicationDbContext context) =>
        {
            var list = await context.GamRepositories.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetRepositories")
        .WithSummary("Obtener la lista de todos los repositorios");

        group.MapGet("/applications", async (IApplicationDbContext context, [FromQuery] int? repositoryId) =>
        {
            var query = context.GamApplications.AsQueryable();
            if (repositoryId.HasValue)
            {
                query = query.Where(x => x.RepositoryId == repositoryId.Value);
            }
            var list = await query.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetApplications")
        .WithSummary("Obtener aplicaciones filteradas por repositorio");

        group.MapGet("/roles", async (IApplicationDbContext context, [FromQuery] int? repositoryId) =>
        {
            var query = context.GamRoles.Include(r => r.RolePermissions).AsQueryable();
            if (repositoryId.HasValue)
            {
                query = query.Where(x => x.RepositoryId == repositoryId.Value);
            }
            var list = await query.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetRoles")
        .WithSummary("Obtener roles filtrados por repositorio");

        group.MapGet("/users", async (IApplicationDbContext context, [FromQuery] int? repositoryId) =>
        {
            var query = context.GamUsers
                .Include(u => u.UserRoles)
                .Include(u => u.UserPermissions)
                .Include(u => u.Attributes)
                .AsQueryable();
            if (repositoryId.HasValue)
            {
                query = query.Where(x => x.RepositoryId == repositoryId.Value);
            }
            var list = await query.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetUsers")
        .WithSummary("Obtener usuarios filtrados por repositorio");

        group.MapGet("/permissions", async (IApplicationDbContext context, [FromQuery] int? applicationId) =>
        {
            var query = context.GamPermissionDefinitions.AsQueryable();
            if (applicationId.HasValue)
            {
                query = query.Where(x => x.ApplicationId == applicationId.Value);
            }
            var list = await query.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetPermissions")
        .WithSummary("Obtener definiciones de permisos de una aplicación");

        group.MapGet("/policies", async (IApplicationDbContext context, [FromQuery] int? repositoryId) =>
        {
            var query = context.GamSecurityPolicies.AsQueryable();
            if (repositoryId.HasValue)
            {
                query = query.Where(x => x.RepositoryId == repositoryId.Value);
            }
            var list = await query.ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetPolicies")
        .WithSummary("Obtener políticas de seguridad filtradas por repositorio");

        // --- AUTH ---
        group.MapPost("/auth/login", async (ISender sender, [FromBody] LoginCommand command) =>
        {
            var result = await sender.Send(command);
            return Results.Ok(result);
        })
        .WithName("Login")
        .WithSummary("Autenticar usuario en un repositorio y generar JWT");

        group.MapPost("/auth/login-federated", async (ISender sender, [FromBody] LoginFederatedCommand command) =>
        {
            var result = await sender.Send(command);
            return Results.Ok(result);
        })
        .WithName("LoginFederated")
        .WithSummary("Autenticar usuario usando proveedor federado (ej. Entra ID) y generar JWT del GAM");

        group.MapPost("/auth/register", async (ISender sender, [FromBody] RegisterUserCommand command) =>
        {
            var id = await sender.Send(command);
            return Results.Created($"/api/v1/users/{id}", id);
        })
        .WithName("RegisterUser")
        .WithSummary("Registrar un nuevo usuario en un repositorio");

        // --- REPOSITORIES ---
        group.MapPost("/repositories", async (ISender sender, [FromBody] CreateRepositoryCommand command) =>
        {
            var id = await sender.Send(command);
            return Results.Created($"/api/v1/repositories/{id}", id);
        })
        .WithName("CreateRepository")
        .WithSummary("Crear un nuevo repositorio de seguridad");

        // --- APPLICATIONS ---
        group.MapPost("/applications", async (ISender sender, [FromBody] CreateApplicationCommand command) =>
        {
            var id = await sender.Send(command);
            return Results.Created($"/api/v1/applications/{id}", id);
        })
        .WithName("CreateApplication")
        .WithSummary("Crear una nueva aplicación cliente en el GAM");

        group.MapPost("/applications/permissions", async (ISender sender, [FromBody] AddPermissionCommand command) =>
        {
            var id = await sender.Send(command);
            return Results.Created($"/api/v1/applications/permissions/{id}", id);
        })
        .WithName("AddPermission")
        .WithSummary("Definir un nuevo permiso en una aplicación");

        // --- ROLES ---
        group.MapPost("/roles", async (ISender sender, [FromBody] CreateRoleCommand command) =>
        {
            var id = await sender.Send(command);
            return Results.Created($"/api/v1/roles/{id}", id);
        })
        .WithName("CreateRole")
        .WithSummary("Crear un nuevo rol (soporta jerarquía)");

        group.MapPost("/roles/permissions", async (ISender sender, [FromBody] AssignPermissionToRoleCommand command) =>
        {
            var success = await sender.Send(command);
            return Results.Ok(success);
        })
        .WithName("AssignPermissionToRole")
        .WithSummary("Asignar un permiso a un rol con ALLOW/DENY");

        // --- USERS ---
        group.MapPost("/users/roles", async (ISender sender, [FromBody] AssignRoleToUserCommand command) =>
        {
            var success = await sender.Send(command);
            return Results.Ok(success);
        })
        .WithName("AssignRoleToUser")
        .WithSummary("Asignar un rol a un usuario");

        group.MapPost("/users/permissions", async (ISender sender, [FromBody] AssignDirectPermissionToUserCommand command) =>
        {
            var success = await sender.Send(command);
            return Results.Ok(success);
        })
        .WithName("AssignDirectPermissionToUser")
        .WithSummary("Asignar un permiso directo a un usuario (anulación directa)");

        // --- AUTHENTICATION TYPES CRUD (GAM STYLE) ---
        group.MapGet("/repositories/{repositoryId}/authentication-types", async (IApplicationDbContext context, int repositoryId) =>
        {
            var list = await context.GamAuthenticationTypes
                .Where(x => x.RepositoryId == repositoryId)
                .Select(at => new
                {
                    at.Id,
                    at.RepositoryId,
                    at.Name,
                    at.Type,
                    at.ClientId,
                    ClientSecret = string.IsNullOrEmpty(at.ClientSecret) ? null : "••••••••••••••••••••••••",
                    at.TenantId,
                    at.IsEnabled
                })
                .ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetAuthenticationTypes")
        .WithSummary("Obtener todos los tipos de autenticación configurados en un repositorio (secretos enmascarados)");

        group.MapGet("/repositories/{repositoryId}/authentication-types/active", async (IApplicationDbContext context, int repositoryId) =>
        {
            // SECURE: Select only public parameters to avoid exposing Client Secrets to the client frontend!
            var list = await context.GamAuthenticationTypes
                .Where(x => x.RepositoryId == repositoryId && x.IsEnabled)
                .Select(at => new
                {
                    at.Id,
                    at.RepositoryId,
                    at.Name,
                    at.Type,
                    at.ClientId,
                    at.TenantId,
                    at.IsEnabled
                })
                .ToListAsync();
            return Results.Ok(list);
        })
        .WithName("GetActiveAuthenticationTypes")
        .WithSummary("Obtener los tipos de autenticación activos (parámetros públicos) de un repositorio");

        group.MapPost("/repositories/authentication-types", async (IApplicationDbContext context, [FromBody] CreateAuthTypeDto dto) =>
        {
            var entity = new GamAuthenticationType
            {
                RepositoryId = dto.RepositoryId,
                Name = dto.Name,
                Type = dto.Type,
                ClientId = dto.ClientId,
                ClientSecret = dto.ClientSecret,
                TenantId = dto.TenantId,
                IsEnabled = dto.IsEnabled
            };
            context.GamAuthenticationTypes.Add(entity);
            await context.SaveChangesAsync(default);
            return Results.Created($"/repositories/authentication-types/{entity.Id}", entity.Id);
        })
        .WithName("CreateAuthenticationType")
        .WithSummary("Crear un nuevo tipo de autenticación");

        group.MapPut("/repositories/authentication-types/{id}", async (IApplicationDbContext context, int id, [FromBody] UpdateAuthTypeDto dto) =>
        {
            var entity = await context.GamAuthenticationTypes.FindAsync(id);
            if (entity == null) return Results.NotFound();

            entity.Name = dto.Name;
            entity.ClientId = dto.ClientId;
            
            // Zero Trust: Only update ClientSecret if a new real secret is typed
            if (!string.IsNullOrEmpty(dto.ClientSecret) && dto.ClientSecret != "••••••••••••••••••••••••")
            {
                entity.ClientSecret = dto.ClientSecret;
            }

            entity.TenantId = dto.TenantId;
            entity.IsEnabled = dto.IsEnabled;

            await context.SaveChangesAsync(default);
            return Results.Ok(true);
        })
        .WithName("UpdateAuthenticationType")
        .WithSummary("Actualizar un tipo de autenticación existente sin pisar secretos enmascarados");

        group.MapPost("/repositories/authentication-types/{id}/toggle", async (IApplicationDbContext context, int id) =>
        {
            var entity = await context.GamAuthenticationTypes.FindAsync(id);
            if (entity == null) return Results.NotFound();

            entity.IsEnabled = !entity.IsEnabled;
            await context.SaveChangesAsync(default);
            return Results.Ok(entity.IsEnabled);
        })
        .WithName("ToggleAuthenticationType")
        .WithSummary("Habilitar/Deshabilitar un tipo de autenticación");

        group.MapDelete("/repositories/authentication-types/{id}", async (IApplicationDbContext context, int id) =>
        {
            var entity = await context.GamAuthenticationTypes.FindAsync(id);
            if (entity == null) return Results.NotFound();

            context.GamAuthenticationTypes.Remove(entity);
            await context.SaveChangesAsync(default);
            return Results.Ok(true);
        })
        .WithName("DeleteAuthenticationType")
        .WithSummary("Eliminar un tipo de autenticación");
    }
}

public record CreateAuthTypeDto(int RepositoryId, string Name, string Type, string? ClientId, string? ClientSecret, string? TenantId, bool IsEnabled);
public record UpdateAuthTypeDto(string Name, string? ClientId, string? ClientSecret, string? TenantId, bool IsEnabled);
