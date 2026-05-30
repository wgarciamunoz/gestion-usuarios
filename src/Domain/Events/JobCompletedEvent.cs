using BancoContactar.GestionUsuarios.Domain.Common;
using BancoContactar.GestionUsuarios.Domain.Entities;

namespace BancoContactar.GestionUsuarios.Domain.Events;

public class JobCompletedEvent(QueueJob job) : BaseEvent
{
    public int JobId { get; init; } = job.Id;
    public string PayloadJson { get; init; } = job.PayloadJson;
}
