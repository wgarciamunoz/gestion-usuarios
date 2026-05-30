using BancoContactar.GestionUsuarios.Domain.Entities;

namespace BancoContactar.GestionUsuarios.Application.Common.Interfaces;

public interface IQueueRepository
{
    Task<QueueJob?> FetchNextPendingAndMarkProcessingAsync(CancellationToken ct);
    Task UpdateJobStatusAsync(QueueJob job, CancellationToken ct);
}

public interface IJavaExecutor
{
    Task<(bool Success, string Output)> ExecuteAsync(string payload, CancellationToken ct);
}
