using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Infrastructure.Data;
using BancoContactar.GestionUsuarios.Infrastructure.Data.Interceptors;
using BancoContactar.GestionUsuarios.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace BancoContactar.GestionUsuarios.Infrastructure;

public static class DependencyInjection
{
    public static void AddInfrastructureServices(this IHostApplicationBuilder builder)
    {
        var connectionString = builder.Configuration.GetConnectionString("BancoContactarDb");

        builder.Services.AddScoped<ISaveChangesInterceptor, AuditableEntityInterceptor>();
        builder.Services.AddScoped<ISaveChangesInterceptor, DispatchDomainEventsInterceptor>();

        builder.Services.AddDbContext<ApplicationDbContext>((sp, options) =>
        {
            options.AddInterceptors(sp.GetServices<ISaveChangesInterceptor>());
            options.UseNpgsql(connectionString);
            options.ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning));
        });

        builder.Services.AddDbContext<ReadApplicationDbContext>(options =>
        {
            options.UseNpgsql(connectionString);
            options.ConfigureWarnings(w => w.Ignore(RelationalEventId.PendingModelChangesWarning));
        });

        builder.Services.AddScoped<IApplicationDbContext>(sp => sp.GetRequiredService<ApplicationDbContext>());
        builder.Services.AddScoped<IReadApplicationDbContext>(sp => sp.GetRequiredService<ReadApplicationDbContext>());
        builder.Services.AddScoped<ApplicationDbContextInitialiser>();

        // Services
        builder.Services.AddScoped<IQueueRepository, PostgreSQLQueueRepository>();
        builder.Services.AddScoped<IJavaExecutor, JavaCommandExecutor>();
        builder.Services.AddScoped<IPasswordHasher, Identity.PasswordHasher>();
        builder.Services.AddScoped<IJwtService, Identity.JwtService>();
        builder.Services.AddScoped<IFederatedTokenValidator, Identity.FederatedTokenValidator>();

        // Background Workers
        builder.Services.AddHostedService<BackgroundServices.QueueWorkerService>();
    }
}
