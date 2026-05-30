using FluentValidation;

namespace BancoContactar.GestionUsuarios.Application.QueueJobs.Commands.ProcessNextJob;

public class ProcessNextJobCommandValidator : AbstractValidator<ProcessNextJobCommand>
{
    public ProcessNextJobCommandValidator()
    {
        // No specific rules for this trigger command yet, 
        // but the file must exist according to SRP/Architecture rules.
    }
}
