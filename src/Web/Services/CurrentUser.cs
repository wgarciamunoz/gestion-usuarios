using System.Security.Claims;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;

namespace BancoContactar.GestionUsuarios.Web.Services;

public class CurrentUser(IHttpContextAccessor httpContextAccessor) : ICurrentUser
{
    private readonly IHttpContextAccessor _httpContextAccessor = httpContextAccessor;

    public int? UserId
    {
        get
        {
            var userIdStr = _httpContextAccessor.HttpContext?.User?.FindFirstValue("uid") 
                ?? _httpContextAccessor.HttpContext?.User?.FindFirstValue(ClaimTypes.NameIdentifier);
                
            return int.TryParse(userIdStr, out var id) ? id : null;
        }
    }

    public int? RepositoryId
    {
        get
        {
            var repIdStr = _httpContextAccessor.HttpContext?.User?.FindFirstValue("repository_id");
            return int.TryParse(repIdStr, out var id) ? id : null;
        }
    }

    public string? Username => _httpContextAccessor.HttpContext?.User?.FindFirstValue("username") 
        ?? _httpContextAccessor.HttpContext?.User?.FindFirstValue(ClaimTypes.Name);

    public bool IsAuthenticated => _httpContextAccessor.HttpContext?.User?.Identity?.IsAuthenticated ?? false;
}
