using MediatR;

namespace BancoContactar.GestionUsuarios.Domain.Common;

public abstract class BaseEvent : INotification
{
    public DateTimeOffset DateOccurred { get; protected set; } = DateTimeOffset.UtcNow;
}
