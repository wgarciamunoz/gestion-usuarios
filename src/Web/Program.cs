using BancoContactar.GestionUsuarios.Application;
using BancoContactar.GestionUsuarios.Infrastructure;
using BancoContactar.GestionUsuarios.Presentation.Infrastructure;
using BancoContactar.GestionUsuarios.Web;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Add Services from each layer
builder.AddApplicationServices();
builder.AddInfrastructureServices();
builder.AddWebServices();

var app = builder.Build();

// Seed Database on startup
using (var scope = app.Services.CreateScope())
{
    var initialiser = scope.ServiceProvider.GetRequiredService<BancoContactar.GestionUsuarios.Infrastructure.Data.ApplicationDbContextInitialiser>();
    await initialiser.InitializeAsync();
    await initialiser.SeedAsync();
}

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

// Map Minimal API Endpoints
app.MapEndpoints();

app.Run();
