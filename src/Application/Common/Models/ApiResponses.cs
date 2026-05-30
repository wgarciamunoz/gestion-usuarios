namespace BancoContactar.GestionUsuarios.Application.Common.Models;

public record ApiResponse<T>
{
    public int Code { get; init; }
    public string Message { get; init; } = null!;
    public T? Data { get; init; }

    public static ApiResponse<T> Success(T data, string message = "Success") => 
        new() { Code = 200, Message = message, Data = data };

    public static ApiResponse<T> Created(T data, string message = "Created") => 
        new() { Code = 201, Message = message, Data = data };
}

public record ApiResponse
{
    public int Code { get; init; }
    public string Message { get; init; } = null!;

    public static ApiResponse Success(string message = "Success") => 
        new() { Code = 200, Message = message };
}

public record ErrorResponse
{
    public int Code { get; init; }
    public string Message { get; init; } = null!;
    public IDictionary<string, string[]>? Errors { get; init; }
}
