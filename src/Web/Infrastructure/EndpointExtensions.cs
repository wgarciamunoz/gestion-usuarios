using BancoContactar.GestionUsuarios.Web.Endpoints;

namespace BancoContactar.GestionUsuarios.Presentation.Infrastructure;

public interface IEndpointGroup
{
    static abstract void Map(RouteGroupBuilder builder);
}

public static class EndpointExtensions
{
    public static WebApplication MapEndpoints(this WebApplication app)
    {
        var apiGroup = app.MapGroup("/api/v1");

        apiGroup.MapGamEndpoints();

        return app;
    }
}
