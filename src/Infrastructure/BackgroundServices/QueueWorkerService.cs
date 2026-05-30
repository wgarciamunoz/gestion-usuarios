using System.Diagnostics;
using BancoContactar.GestionUsuarios.Application.QueueJobs.Commands.ProcessNextJob;
using MediatR;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace BancoContactar.GestionUsuarios.Infrastructure.BackgroundServices;

public class QueueWorkerService(
    IServiceProvider serviceProvider,
    IConfiguration config,
    ILogger<QueueWorkerService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        int maxParallel = int.Parse(config["MAX_CONCURRENT_JOBS"] ?? "4");
        double cpuLimit = double.Parse(config["CPU_LIMIT_PERCENT"] ?? "80.0");
        
        logger.LogInformation("Starting .NET Smart Worker Pool. Max Parallel: {Max}", maxParallel);

        // We use a semaphore to control parallelism
        using var semaphore = new SemaphoreSlim(maxParallel);
        var activeTasks = new List<Task>();

        while (!stoppingToken.IsCancellationRequested)
        {
            // 1. Resource Check (Simple CPU check for Windows)
            if (IsSystemOverloaded(cpuLimit))
            {
                logger.LogWarning("System overloaded. Waiting for resources...");
                await Task.Delay(2000, stoppingToken);
                continue;
            }

            // 2. Wait for a slot in the parallel pool
            await semaphore.WaitAsync(stoppingToken);

            // 3. Process Job in a new Task
            var task = Task.Run(async () =>
            {
                try
                {
                    using var scope = serviceProvider.CreateScope();
                    var mediator = scope.ServiceProvider.GetRequiredService<ISender>();
                    
                    bool processed = await mediator.Send(new ProcessNextJobCommand(), stoppingToken);
                    
                    if (!processed)
                    {
                        // No jobs, sleep a bit to avoid empty polling
                        await Task.Delay(500, stoppingToken);
                    }
                }
                catch (Exception ex)
                {
                    logger.LogError(ex, "Error in job processing task.");
                    try
                    {
                        // Safeguard: throttle the worker pool on error to prevent infinite tight-loop database hammering
                        await Task.Delay(2000, stoppingToken);
                    }
                    catch (OperationCanceledException) { }
                }
                finally
                {
                    semaphore.Release();
                }
            }, stoppingToken);

            activeTasks.Add(task);
            
            // Cleanup completed tasks from the tracking list
            activeTasks.RemoveAll(t => t.IsCompleted);
        }

        logger.LogInformation("Worker Service stopping. Waiting for pending tasks...");
        await Task.WhenAll(activeTasks);
    }

    private static bool IsSystemOverloaded(double threshold)
    {
        // Simple logic for the demo. In production, use PerformanceCounter or psutil-equivalent.
        // For now, we assume false to let .NET TPL manage threads.
        return false; 
    }
}
