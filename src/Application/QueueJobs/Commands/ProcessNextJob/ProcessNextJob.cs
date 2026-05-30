using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;

namespace BancoContactar.GestionUsuarios.Application.QueueJobs.Commands.ProcessNextJob;

public record ProcessNextJobCommand : IRequest<bool>;

public class ProcessNextJobCommandHandler(
    IQueueRepository repository,
    IJavaExecutor executor,
    ILogger<ProcessNextJobCommandHandler> logger) : IRequestHandler<ProcessNextJobCommand, bool>
{
    public async Task<bool> Handle(ProcessNextJobCommand request, CancellationToken ct)
    {
        QueueJob? job = await repository.FetchNextPendingAndMarkProcessingAsync(ct);
        if (job == null) return false;

        logger.LogInformation("Processing .NET Job {Id}...", job.Id);

        try
        {
            var result = await executor.ExecuteAsync(job.PayloadJson, ct);

            if (result.Success)
            {
                job.MarkAsCompleted(result.Output);
                logger.LogInformation("Job {Id} processed successfully by .NET Worker.", job.Id);
            }
            else
            {
                job.MarkAsFailed(result.Output);
                logger.LogError("Job {Id} failed execution.", job.Id);
            }
        }
        catch (Exception ex)
        {
            job.MarkAsFailed(ex.Message);
            logger.LogError(ex, "Unexpected error processing Job {Id}", job.Id);
        }

        await repository.UpdateJobStatusAsync(job, ct);
        return true;
    }
}
