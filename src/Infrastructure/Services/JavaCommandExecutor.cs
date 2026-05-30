using System.Diagnostics;
using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace BancoContactar.GestionUsuarios.Infrastructure.Services;

public class JavaCommandExecutor(IConfiguration config, ILogger<JavaCommandExecutor> logger) : IJavaExecutor
{
    public async Task<(bool Success, string Output)> ExecuteAsync(string payload, CancellationToken ct)
    {
        string workingDir = config["JAVA_WORKING_DIR"] ?? @"D:\AOS\Bantotal\Bancamia\Batch";
        string classpath = config["JAVA_CLASSPATH"] ?? ".;lib/*";
        string className = config["JAVA_CLASS_NAME"] ?? "com.dlya.bantotal.apjccywg8";
        int timeoutMs = int.Parse(config["JAVA_TIMEOUT_MS"] ?? "300000");

        var startInfo = new ProcessStartInfo
        {
            FileName = "java",
            Arguments = $"-cp \"{classpath}\" {className} '{payload}'",
            WorkingDirectory = workingDir,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        using var process = new Process { StartInfo = startInfo };
        
        try
        {
            process.Start();
            
            var outputTask = process.StandardOutput.ReadToEndAsync(ct);
            var errorTask = process.StandardError.ReadToEndAsync(ct);

            using var timeoutCts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeoutCts.CancelAfter(timeoutMs);

            await process.WaitForExitAsync(timeoutCts.Token);

            string output = await outputTask;
            string error = await errorTask;

            if (process.ExitCode == 0)
            {
                return (true, output);
            }
            
            return (false, string.IsNullOrWhiteSpace(error) ? $"Exit Code {process.ExitCode}" : error);
        }
        catch (OperationCanceledException)
        {
            if (!process.HasExited) process.Kill();
            return (false, "Execution timeout expired (300s).");
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Failed to launch Java process.");
            return (false, ex.Message);
        }
    }
}
