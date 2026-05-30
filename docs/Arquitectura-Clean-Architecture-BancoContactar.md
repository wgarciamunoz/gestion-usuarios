# Manual de Referencia Completo: Arquitectura Limpia (Clean Architecture) para APIs

Este documento es la **transcripción estructurada y completa de la Guía de Arquitectura de 30 páginas del Banco Contactar** (Marzo 2026). Está diseñado específicamente para servir de contexto de máxima fidelidad para agentes de IA y desarrolladores senior. Detalla las reglas fundamentales, la división en cuatro capas concéntricas, la estructura de carpetas relativas, los pipelines de MediatR y los patrones de integración utilizados.

---

## 📋 Tabla de Contenidos
1. Introducción a Clean Architecture
2. Las Cuatro Capas de la Arquitectura
3. Capa de Dominio (Domain)
4. Capa de Aplicación (Application)
5. Capa de Infraestructura (Infrastructure)
6. Capa de Presentación (Web API)
7. Casos de Uso Estructurados (Slices Verticales)
8. Pipeline de Comportamientos (MediatR Behaviours)
9. Estructura de Carpetas del Proyecto
10. Flujos de Ejemplo (Dominio Bancario)
11. Cómo Usar la Plantilla y Scaffolding
12. Tabla de Tecnologías y Versiones Utilizadas

---

## 1. Introducción a Clean Architecture

La plantilla de la solución del Banco Contactar está organizada en **cuatro capas concéntricas**. La regla fundamental de diseño es absoluta:
> [!IMPORTANT]
> **Las dependencias apuntan hacia adentro.** Las capas externas dependen exclusivamente de las capas internas. Las capas internas nunca, bajo ninguna circunstancia, conocen ni dependen de las capas externas (interfaces de usuario, bases de datos o frameworks).

```
 ┌──────────────────────────────────────────────┐
 │             Presentación (Web)               │
 ├──────────────────────────────────────────────┤
 │            Infraestructura (Infra)           │
 ├──────────────────────────────────────────────┤
 │             Aplicación (App)                 │
 ├──────────────────────────────────────────────┤
 │              Dominio (Domain)                │ <--- Núcleo Puro (Cero dependencias)
 └──────────────────────────────────────────────┘
```

### ¿Por qué esta estructura?
*   **Testeable:** Las capas `Domain` y `Application` no tienen dependencias de infraestructura. Se pueden probar de forma unitaria sin necesidad de bases de datos o servidores HTTP activos.
*   **Reemplazable:** Los detalles de infraestructura (ej. el motor de base de datos SQL Server, el despachador de emails o el proveedor de almacenamiento de archivos) están ocultos detrás de interfaces. Cambiarlos no afecta un solo ápice de la lógica de negocio central.
*   **Descubrible:** Las funcionalidades se organizan como *Vertical Slices* (rebanadas verticales) en cada capa. Encontrar un caso de uso significa abrir una carpeta temática, no navegar por toda la solución.
*   **Estable ante Cambios:** Los cambios en las capas externas de la cebolla arquitectónica no propagan errores hacia el núcleo.

---

## 2. Las Cuatro Capas de la Arquitectura

| CAPA | UBICACIÓN | RESPONSABILIDAD | DEPENDENCIAS |
| :--- | :--- | :--- | :--- |
| **Domain** | `src/Domain` | Entidades puras, Value Objects, Enums, Eventos de Dominio y Excepciones intrínsecas de negocio. | Ninguna |
| **Application** | `src/Application` | Comandos, Consultas, Handlers, Validadores, Interfaces abstractas y Pipeline Behaviours. Orquesta los casos de uso. | Domain |
| **Infrastructure** | `src/Infrastructure` | DbContext de EF Core, configuraciones relacionales, interceptores de persistencia, servicios de cifrado, JWT y APIs externas. | Application |
| **Presentation** | `src/Web` | Endpoints API (Minimal APIs), middleware, filtros de excepciones, manejo de errores y documentación (OpenAPI/Scalar). | Application, Infrastructure |

---

## 3. Capa de Dominio (Domain)

Es el corazón del sistema. Define las reglas de negocio empresariales independientes del almacenamiento, exposición web o frameworks.

### Entidades y BaseAuditableEntity
Las entidades poseen identidad única y persistente, encapsulando reglas y manteniendo invariants:

```csharp
public class Account : BaseAuditableEntity
{
    public string AccountNumber { get; set; } = string.Empty; // Único, máx 50 chars
    public string AccountHolder { get; set; } = string.Empty; // Titular, máx 200 chars
    public Currency Currency { get; set; } = Currency.COP;    // Value Object
    public decimal Balance { get; set; }                      // Saldo actual
    public bool IsActive { get; set; } = true;                // Estado de la cuenta
    public IList<Transaction> Transactions { get; private set; } = new List<Transaction>();
}
```

*   `BaseAuditableEntity` hereda de `BaseEntity` (que provee la propiedad `Id` de tipo entero) y añade automáticamente metadatos de auditoría: `Created`, `CreatedBy`, `LastModified` y `LastModifiedBy`.

### Value Objects (Igualdad por Valor)
Son objetos inmutables sin identidad propia. Dos instancias son idénticas si sus valores coinciden:

```csharp
public class Currency(string code, string name) : ValueObject
{
    public static Currency From(string code)
    {
        var currency = SupportedCurrencies.FirstOrDefault(c => c.Code == code);
        if (currency is null)
            throw new UnsupportedCurrencyException(code);
        return currency;
    }

    public static Currency COP => new("COP", "Colombian Peso");
    public static Currency USD => new("USD", "US Dollar");
    
    public string Code { get; private set; } = code;
    public string Name { get; private set; } = name;

    protected override IEnumerable<object> GetEqualityComponents()
    {
        yield return Code;
        yield return Name;
    }
}
```

### Eventos de Dominio
Representan sucesos significativos que ocurrieron en el dominio y notifican al resto del sistema de forma desacoplada:

```csharp
public class TransactionCompletedEvent(Transaction item) : BaseEvent
{
    public Transaction Transaction { get; } = item;
}
```
*   Los eventos son acumulados en la entidad y luego despachados mediante MediatR de forma automática al guardar los cambios en `ApplicationDbContext.SaveChangesAsync()`.

---

## 4. Capa de Aplicación (Application)

Orquesta los casos de uso a través de abstracciones y carece de conocimiento sobre HTTP o base de datos relacionales físicas.

### Slices Verticales (Vertical Slices)
Cada caso de uso está agrupado de forma autocontenida por característica (Feature) en lugar de tipo de archivo técnico:

```
src/Application/
└── Accounts/
    ├── Commands/
    │   └── CreateAccount/
    │       ├── CreateAccount.cs                  <-- Record del Comando + Handler
    │       └── CreateAccountCommandValidator.cs  <-- Validación con FluentValidation
    └── Queries/
        └── GetAccounts/
            ├── GetAccounts.cs                    <-- Query + Handler
            ├── AccountsVm.cs                     <-- View Model
            └── AccountDto.cs                     <-- DTO de transferencia
```

### Interfaces y Abstracciones
Define los contratos de todo lo necesario del mundo exterior. La interfaz más importante es `IApplicationDbContext`:

```csharp
public interface IApplicationDbContext
{
    DbSet<Account> Accounts { get; }
    DbSet<Transaction> Transactions { get; }
    Task<int> SaveChangesAsync(CancellationToken cancellationToken);
}
```

---

## 5. Capa de Infraestructura (Infrastructure)

Implementa de forma concreta las interfaces declaradas en la capa de aplicación.

### Contexto de Persistencia y Modelado
`ApplicationDbContext` mapea las entidades a SQL Server e inyecta configuraciones relacionales:

```csharp
public class ApplicationDbContext : DbContext, IApplicationDbContext
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options) { }

    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.ApplyConfigurationsFromAssembly(Assembly.GetExecutingAssembly());
    }
}
```

### Interceptores de EF Core
*   **AuditableEntityInterceptor:** Intercepta `SaveChangesAsync` y setea de forma transparente las propiedades de auditoría utilizando el servicio `ICurrentUser` y `TimeProvider`.
*   **DispatchDomainEventsInterceptor:** Una vez confirmada la transacción, despacha de forma segura todos los eventos de dominio acumulados en las entidades a través de MediatR.

---

## 6. Capa de Presentación (Web API)

Representa el punto de entrada a la solución a través de peticiones HTTP, mapeando los comandos y consultas de MediatR.

### Registro de Endpoints con IEndpointGroup
Para evitar inflar el archivo `Program.cs` o usar controladores pesados, implementamos Minimal APIs organizadas mediante la interfaz `IEndpointGroup`:

```csharp
public class Accounts : IEndpointGroup
{
    public static void Map(RouteGroupBuilder builder)
    {
        builder.RequireAuthorization();
        builder.MapGet(GetAccounts);
        builder.MapPost(CreateAccount);
    }

    [EndpointSummary("Obtener todas las Cuentas")]
    public static async Task<Ok<AccountsVm>> GetAccounts(ISender sender)
    {
        var vm = await sender.Send(new GetAccountsQuery());
        return TypedResults.Ok(vm);
    }

    [EndpointSummary("Crear una nueva Cuenta")]
    public static async Task<Created<int>> CreateAccount(ISender sender, CreateAccountCommand command)
    {
        var id = await sender.Send(command);
        return TypedResults.Created($"/api/accounts/{id}", id);
    }
}
```

---

## 7. Casos de Uso Estructurados (Slices Verticales)

Todos los casos de uso de mutación de datos (Comandos) o lectura (Consultas) son despachados en forma de pipeline desacoplado:

```
Solicitud HTTP ──> Minimal Endpoint ──> ISender.Send(Command) 
                     │
                     ▼
             MediatR Pipeline (Logging ──> Validación ──> Performance)
                     │
                     ▼
             CommandHandler ──> EF Core / Database (IApplicationDbContext)
```

### Ejemplo de Comando con Validación:
```csharp
public record CreateAccountCommand : IRequest<int>
{
    public string AccountNumber { get; init; } = string.Empty;
    public string AccountHolder { get; init; } = string.Empty;
    public decimal InitialBalance { get; init; }
}

public class CreateAccountCommandValidator : AbstractValidator<CreateAccountCommand>
{
    public CreateAccountCommandValidator(IApplicationDbContext context)
    {
        RuleFor(v => v.AccountNumber)
            .NotEmpty().MaximumLength(50)
            .MustAsync(async (accNum, ct) => !await context.Accounts.AnyAsync(a => a.AccountNumber == accNum, ct))
            .WithMessage("El número de cuenta ya existe.");
    }
}
```

---

## 8. Pipeline de Comportamientos (MediatR Behaviours)

Cada comando y consulta pasa por una serie de comportamientos transversales (cross-cutting concerns) registrados en orden estricto de ejecución:

```
[Request] ──> LoggingBehaviour ──> UnhandledException ──> Authorization ──> Validation ──> Performance ──> [Handler]
```

1.  **LoggingBehaviour:** Registra el nombre del comando/consulta y los datos de usuario al iniciar la petición.
2.  **UnhandledExceptionBehaviour:** Captura excepciones no controladas a nivel de aplicación para loguearlas antes de relanzarlas.
3.  **AuthorizationBehaviour:** Evalúa si el comando requiere atributos de autorización (`[Authorize]`) y convalidada los claims del token.
4.  **ValidationBehaviour:** Captura todos los validadores FluentValidation registrados para el comando y, si alguno falla, interrumpe el flujo lanzando una `ValidationException` (que se mapea en la API a un error `400 Bad Request` bajo la especificación RFC 9110 de Problem Details).
5.  **PerformanceBehaviour:** Monitorea la ejecución. Si el comando excede los **500ms**, emite una alerta de advertencia en logs de rendimiento.

---

## 9. Estructura de Carpetas del Proyecto

Esta es la jerarquía estructural obligatoria de archivos en el disco para mantener la solución ordenada y libre de acoplamiento:

```
src/
├── Domain/
│   ├── Common/          <-- BaseEntity, BaseAuditableEntity, BaseEvent, ValueObject
│   ├── Entities/        <-- GamRepository, GamRole, GamUser (Entidades puras)
│   ├── Enums/           <-- GamAccessType, GamUserStatus
│   └── ValueObjects/    <-- Currency, etc.
├── Application/
│   ├── Common/
│   │   ├── Behaviours/  <-- Logging, Validation, Performance, Authorization
│   │   ├── Exceptions/  <-- ValidationException, NotFoundException
│   │   └── Interfaces/  <-- IApplicationDbContext, IJwtService, ICurrentUser
│   ├── Authentication/  <-- Comandos y Queries de Auth (Login, Register)
│   ├── Repositories/    <-- Comandos de Tenant Management
│   └── Users/           <-- Comandos de asignación de roles y Overrides
├── Infrastructure/
│   ├── Data/
│   │   ├── Configurations/ <-- Configuraciones fluidas relacionales de EF Core
│   │   ├── Interceptors/   <-- Interceptores de auditoría y envío de eventos
│   │   └── ApplicationDbContext.cs
│   └── Identity/        <-- JwtService, PasswordHasher
└── Web/
    ├── Endpoints/       <-- GamEndpoints.cs (Mapeo Minimal API)
    ├── Infrastructure/  <-- EndpointExtensions.cs, ProblemDetailsExceptionHandler
    └── Program.cs       <-- Configuración y arranque de servicios
```

---

## 10. Ejemplo de Flujos del Negocio (Dominio Bancario)

### Flujo A: Crear Cuenta
1.  Endpoint recibe `POST /api/accounts` con el payload de registro.
2.  MediatR despacha el comando `CreateAccountCommand`.
3.  **Pipeline Behaviours:** `LoggingBehaviour` registra la solicitud; `ValidationBehaviour` ejecuta `CreateAccountCommandValidator` validando que el número sea único en base de datos.
4.  **Handler:** Convierte el DTO de entrada en la entidad de negocio `Account` y llama a `context.Accounts.Add(entity)`.
5.  `SaveChangesAsync()` intercepta la llamada, completa `CreatedBy` y persiste en SQL Server.
6.  Retorna un código de estado `201 Created` junto con el ID único generado.

---

## 11. Cómo Usar la Plantilla y Scaffolding

La solución está pre-configurada con stubs de comandos que facilitan la extensión del sistema sin escribir código repetitivo.

### Creación de Casos de Uso (bc-usecase)
Para añadir un nuevo caso de uso estructurado, ejecutamos la plantilla desde la consola:
```bash
# Scaffold de un comando mutador de estado
dotnet new bc-usecase \
  --name CreateApplication \
  --feature-name Applications \
  --usecase-type command \
  --return-type int

# Scaffold de una consulta de lectura
dotnet new bc-usecase \
  --name GetApplications \
  --feature-name Applications \
  --usecase-type query \
  --return-type ApplicationsVm
```
Esto crea automáticamente: el record del comando/consulta, el handler con inyección de dependencias listo para operar, y la plantilla vacía del validador FluentValidation.

---

## 12. Tecnologías y Versiones Utilizadas

Todas las dependencias de paquetes NuGet de la solución están centralizadas de forma consistente en el archivo `Directory.Packages.props`:

| COMPONENTE | TECNOLOGÍA | VERSIÓN |
| :--- | :--- | :--- |
| **Runtime** | ASP.NET Core | 10.0 |
| **Orquestación** | .NET Aspire | 13.2 |
| **ORM** | Entity Framework Core | 10.0 |
| **Mediador** | MediatR | 14.1 |
| **Mapeo** | AutoMapper | 16.1 |
| **Validación** | FluentValidation | 12.1 |
| **Documentación** | Scalar + OpenAPI | 2.13 |
| **Identidad** | ASP.NET Core Identity | 10.0 |
| **Testing** | NUnit + Shouldly + Moq + Respawn | 4.5 |
| **Base de Datos** | SQL Server / PostgreSQL / SQLite | Configurable |
