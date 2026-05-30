using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Domain.Entities;
using BancoContactar.GestionUsuarios.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace BancoContactar.GestionUsuarios.Infrastructure.Services;

public class PostgreSQLQueueRepository(ApplicationDbContext context) : IQueueRepository
{
    public async Task<QueueJob?> FetchNextPendingAndMarkProcessingAsync(CancellationToken ct)
    {
        // Atomic Polling Pattern using PostgreSQL SELECT FOR UPDATE SKIP LOCKED and RETURNING
        const string sql = @"
            UPDATE ""ColaProcesosJava""
            SET ""Estado"" = 'PROCESANDO'
            WHERE ""IdProceso"" = (
                SELECT ""IdProceso""
                FROM ""ColaProcesosJava""
                WHERE ""Estado"" = 'PENDIENTE'
                ORDER BY ""IdProceso""
                LIMIT 1
                FOR UPDATE SKIP LOCKED
            )
            RETURNING ""IdProceso"" AS ""IdProceso"", ""ComandoJson"" AS ""ComandoJson"", ""Estado"" AS ""Estado"", ""LatenciaTriggerMs"" AS ""LatenciaTriggerMs"";";

        var result = await context.Database.SqlQueryRaw<QueueJobInternalDto>(sql).ToListAsync(ct);
        
        var dto = result.FirstOrDefault();
        if (dto == null) return null;

        // Use Load to preserve the database record ID and its processing status
        return QueueJob.Load(dto.IdProceso, dto.ComandoJson, dto.Estado, dto.LatenciaTriggerMs);
    }

    public async Task UpdateJobStatusAsync(QueueJob job, CancellationToken ct)
    {
        const string sql = @"
            UPDATE ""ColaProcesosJava""
            SET ""Estado"" = {0}, ""ResultadoSalida"" = {1}
            WHERE ""IdProceso"" = {2}";
        
        object[] parameters = [
            job.Status.ToString(),
            (object?)job.OutputLog ?? DBNull.Value,
            job.Id
        ];

        await context.Database.ExecuteSqlRawAsync(sql, parameters, ct);
    }

    // Internal DTO to map the legacy table structure to our Domain Entity
    private class QueueJobInternalDto
    {
        public int IdProceso { get; set; }
        public string ComandoJson { get; set; } = null!;
        public string Estado { get; set; } = null!;
        public double? LatenciaTriggerMs { get; set; }
    }
}
