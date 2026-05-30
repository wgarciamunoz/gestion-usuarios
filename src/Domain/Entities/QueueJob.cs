using BancoContactar.GestionUsuarios.Domain.Events;

namespace BancoContactar.GestionUsuarios.Domain.Entities;

public enum JobStatus
{
    Pending = 0,
    Running = 1,
    Completed = 2,
    Failed = 3
}

public class QueueJob : Common.BaseAuditableEntity
{
    public string PayloadJson { get; init; } = null!;
    public JobStatus Status { get; private set; }
    public string? OutputLog { get; private set; }
    public double? TriggerLatencyMs { get; init; }

    private QueueJob() { } // EF Core

    public static QueueJob Create(string payloadJson, double? latency = null)
    {
        return new QueueJob
        {
            PayloadJson = payloadJson,
            Status = JobStatus.Pending,
            TriggerLatencyMs = latency
        };
    }

    public static QueueJob Load(int id, string payloadJson, string status, double? latency = null)
    {
        return new QueueJob
        {
            Id = id,
            PayloadJson = payloadJson,
            Status = Enum.Parse<JobStatus>(status, true),
            TriggerLatencyMs = latency
        };
    }

    public void MarkAsProcessing()
    {
        Status = JobStatus.Running;
        AddDomainEvent(new JobProcessingStartedEvent(this));
    }
    
    public void MarkAsCompleted(string? output)
    {
        Status = JobStatus.Completed;
        OutputLog = output;
        AddDomainEvent(new JobCompletedEvent(this));
    }

    public void MarkAsFailed(string? error)
    {
        Status = JobStatus.Failed;
        OutputLog = error;
        AddDomainEvent(new JobFailedEvent(this, error));
    }
}
