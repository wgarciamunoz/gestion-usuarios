using BancoContactar.GestionUsuarios.Application.Common.Interfaces;
using BancoContactar.GestionUsuarios.Application.QueueJobs.Commands.ProcessNextJob;
using BancoContactar.GestionUsuarios.Domain.Entities;
using Microsoft.Extensions.Logging;
using Moq;
using Shouldly;

namespace BancoContactar.GestionUsuarios.Application.UnitTests.QueueJobs.Commands.ProcessNextJob;

public class ProcessNextJobTests
{
    private readonly Mock<IQueueRepository> _repositoryMock = new();
    private readonly Mock<IJavaExecutor> _executorMock = new();
    private readonly Mock<ILogger<ProcessNextJobCommandHandler>> _loggerMock = new();
    private readonly ProcessNextJobCommandHandler _handler;

    public ProcessNextJobTests()
    {
        _handler = new ProcessNextJobCommandHandler(
            _repositoryMock.Object,
            _executorMock.Object,
            _loggerMock.Object);
    }

    [Test]
    public async Task Handle_ShouldReturnFalse_WhenNoJobsPending()
    {
        // Arrange
        _repositoryMock.Setup(r => r.FetchNextPendingAndMarkProcessingAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync((QueueJob?)null);

        // Act
        var result = await _handler.Handle(new ProcessNextJobCommand(), CancellationToken.None);

        // Assert
        result.ShouldBeFalse();
    }

    [Test]
    public async Task Handle_ShouldReturnTrue_WhenJobIsProcessedSuccessfully()
    {
        // Arrange
        var job = QueueJob.Create("{\"test\":1}");
        _repositoryMock.Setup(r => r.FetchNextPendingAndMarkProcessingAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(job);

        _executorMock.Setup(e => e.ExecuteAsync(It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync((true, "Success output"));

        // Act
        var result = await _handler.Handle(new ProcessNextJobCommand(), CancellationToken.None);

        // Assert
        result.ShouldBeTrue();
        job.Status.ShouldBe(JobStatus.Completed);
        _repositoryMock.Verify(r => r.UpdateJobStatusAsync(job, It.IsAny<CancellationToken>()), Times.Once);
    }
}
