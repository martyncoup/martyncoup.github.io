---
layout: post
title: "Feature-Based Architecture in .NET: Organising Applications Around Capabilities"
date: 2026-12-02 07:00:00.000000000 +00:00
description: "Explore feature-based architecture and vertical slices in ASP.NET Core, using .NET 10, FluentValidation and Entity Framework Core to build maintainable applications around business capabilities."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=640"
image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600"
---

# Day 2 – Feature-Based Architecture in .NET: Organising Applications Around Capabilities

## Introduction

As .NET applications grow, one of the first architectural challenges developers encounter is keeping the codebase maintainable.

Traditional layered architectures provide a familiar starting point. Controllers, services, repositories, models and validators each have their own place.

Initially, this works well. Responsibilities are separated, and developers know where to find things.

However, as applications grow, even a relatively straightforward change can involve navigating multiple folders and modifying several unrelated files.

Consider adding a new capability to an API: registering a customer.

The implementation might require:

- A controller endpoint.
- A service method.
- A repository operation.
- A request model.
- A validator.
- Dependency injection configuration.

These components are spread across the application, even though they collectively implement one business capability.

**Feature-based architecture takes a different approach: organise code around what the application does, rather than the technical role each class performs.**

This is closely related to Vertical Slice Architecture, where each feature encapsulates the behaviour required to fulfil a particular use case.

The objective isn't to abandon separation of concerns. It's to make the boundaries more meaningful.

## 1. Understanding Feature-Based Architecture

In a traditional layered application, the folder structure might look like this:

```text
MyApplication/
├── Controllers/
│   └── CustomersController.cs
├── Services/
│   └── CustomerService.cs
├── Repositories/
│   └── CustomerRepository.cs
├── Models/
│   └── CreateCustomerRequest.cs
└── Validators/
    └── CreateCustomerValidator.cs
```

This structure groups files according to their technical responsibility.

A feature-based structure groups them according to their business capability:

```text
MyApplication/
├── Features/
│   └── Customers/
│       ├── CreateCustomer/
│       │   ├── Endpoint.cs
│       │   ├── Request.cs
│       │   ├── Validator.cs
│       │   └── Handler.cs
│       └── GetCustomer/
│           ├── Endpoint.cs
│           ├── Request.cs
│           └── Handler.cs
├── Infrastructure/
│   └── Persistence/
├── Shared/
│   └── Middleware/
└── Program.cs
```

The important distinction is that everything required to implement a particular use case is located together.

This provides several advantages:

- **Discoverability:** Developers can quickly locate the implementation of a business capability.
- **Maintainability:** Changes are more likely to remain within the relevant feature.
- **Reduced coupling:** Features can evolve independently where their responsibilities allow.
- **Simpler ownership:** Teams can take responsibility for individual capabilities.
- **Less abstraction:** Small features don't need to be forced through generic service and repository layers.

Feature-based architecture doesn't require eliminating shared services, repositories or domain models. Those abstractions remain useful when they represent genuine shared responsibilities.

The goal is to introduce abstractions where they provide value, not simply because an architectural template expects them.

## 2. Designing a Vertical Slice

For this example, we'll build a simple customer registration capability using an ASP.NET Core API.

We'll use:

- .NET 10 and ASP.NET Core Minimal APIs.
- Entity Framework Core for persistence.
- FluentValidation for request validation.
- Built-in dependency injection.
- Asynchronous database operations.

The request will:

1. Receive customer information.
2. Validate the incoming request.
3. Execute the business operation.
4. Return the newly created customer identifier.

The conceptual flow looks like this:

```text
HTTP POST /api/customers
          |
          v
   Request Validation
     FluentValidation
          |
          v
  CreateCustomerHandler
          |
          v
      Persistence
   Entity Framework Core
          |
          v
    HTTP 201 Created
```

Each feature owns its request, validation and execution logic. Infrastructure concerns, such as database access, can remain shared.

## 3. Implementing the Feature

Let's turn the design into working code.

### Step 1 – Define the Request

`Features/Customers/CreateCustomer/Request.cs`

```csharp
namespace MyApplication.Features.Customers.CreateCustomer;

public sealed record Request(
    string Name,
    string Email);
```

The request belongs to the feature rather than a global Models folder.

This is intentional. If another feature needs a different representation of a customer, it shouldn't automatically have to reuse this request model.

### Step 2 – Add Validation

`Features/Customers/CreateCustomer/Validator.cs`

```csharp
using FluentValidation;

namespace MyApplication.Features.Customers.CreateCustomer;

public sealed class Validator : AbstractValidator<Request>
{
    public Validator()
    {
        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(150);

        RuleFor(x => x.Email)
            .NotEmpty()
            .EmailAddress()
            .MaximumLength(254);
    }
}
```

FluentValidation provides a strongly typed approach to defining validation rules.

Keeping the validator alongside the feature makes it easy to understand which rules apply to the operation.

An important distinction: these are request validation rules. Business invariants that must hold regardless of how an entity is created should also be enforced within the appropriate domain model or business boundary.

### Step 3 – Define the Persistence Model

`Infrastructure/Persistence/Customer.cs`

```csharp
namespace MyApplication.Infrastructure.Persistence;

public sealed class Customer
{
    public Guid Id { get; set; } = Guid.NewGuid();

    public required string Name { get; set; }

    public required string Email { get; set; }

    public DateTime CreatedUtc { get; set; } =
        DateTime.UtcNow;
}
```

`Infrastructure/Persistence/AppDbContext.cs`

```csharp
using Microsoft.EntityFrameworkCore;

namespace MyApplication.Infrastructure.Persistence;

public sealed class AppDbContext(
    DbContextOptions<AppDbContext> options)
    : DbContext(options)
{
    public DbSet<Customer> Customers => Set<Customer>();
}
```

The persistence model lives outside the feature because it represents shared application data rather than an individual HTTP operation.

For a larger domain-driven application, you might introduce richer domain entities and separate persistence configurations. That additional complexity should be driven by the domain, not introduced automatically.

### Step 4 – Implement the Handler

`Features/Customers/CreateCustomer/Handler.cs`

```csharp
using Microsoft.EntityFrameworkCore;
using MyApplication.Infrastructure.Persistence;

namespace MyApplication.Features.Customers.CreateCustomer;

public sealed class Handler(AppDbContext db)
{
    public async Task<Guid> Handle(
        Request request,
        CancellationToken cancellationToken)
    {
        var customer = new Customer
        {
            Name = request.Name.Trim(),
            Email = request.Email.Trim()
        };

        db.Customers.Add(customer);

        await db.SaveChangesAsync(cancellationToken);

        return customer.Id;
    }
}
```

The handler contains the actual operation.

It receives the request, performs the required work and returns a result.

Notice what we haven't introduced:

- An additional customer service interface.
- A generic repository.
- A separate service implementation.
- A mapping framework.
- A mediator abstraction.

None of these are inherently wrong. However, for this particular operation, they would introduce additional indirection without providing much value.

### Step 5 – Expose the API Endpoint

`Features/Customers/CreateCustomer/Endpoint.cs`

```csharp
using FluentValidation;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace MyApplication.Features.Customers.CreateCustomer;

public static class Endpoint
{
    public static IEndpointRouteBuilder MapCreateCustomer(
        this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/api/customers",
            async (
                Request request,
                IValidator<Request> validator,
                Handler handler,
                CancellationToken cancellationToken) =>
            {
                var validation = await validator.ValidateAsync(
                    request,
                    cancellationToken);

                if (!validation.IsValid)
                {
                    return Results.ValidationProblem(
                        validation.ToDictionary());
                }

                var customerId = await handler.Handle(
                    request,
                    cancellationToken);

                return Results.Created(
                    $"/api/customers/{customerId}",
                    new { Id = customerId });
            });

        return endpoints;
    }
}
```

The endpoint is deliberately thin.

Its responsibilities are HTTP-related:

- Receive the request.
- Validate the input.
- Invoke the handler.
- Translate the result into an HTTP response.

The handler doesn't need to know anything about HTTP status codes or endpoint routing.

This separation becomes particularly useful when the same business operation needs to be triggered through different entry points, such as a message consumer or scheduled process.

### Step 6 – Register Dependencies

In `Program.cs`:

```csharp
using FluentValidation;
using Microsoft.EntityFrameworkCore;
using MyApplication.Features.Customers.CreateCustomer;
using MyApplication.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(
        builder.Configuration.GetConnectionString("Default")));

builder.Services.AddScoped<Handler>();

builder.Services.AddScoped<
    IValidator<Request>,
    Validator>();

var app = builder.Build();

app.MapCreateCustomer();

app.Run();
```

Add the relevant packages:

```bash
dotnet add package Microsoft.EntityFrameworkCore.Sqlite
dotnet add package FluentValidation.DependencyInjectionExtensions
```

For this small example, the validator is registered explicitly. In a larger application, assembly scanning can be useful, although explicit registration is also a perfectly reasonable choice.

Add a connection string to `appsettings.json`:

```json
{
  "ConnectionStrings": {
    "Default": "Data Source=customers.db"
  }
}
```

You would also need to create and apply an EF Core migration before running against the database:

```bash
dotnet ef migrations add InitialCreate
dotnet ef database update
```

The result is a complete feature implementation, with its request, validation, execution and endpoint logic grouped together.

## 4. What About Shared Functionality?

One common concern with feature-based architecture is duplication.

If every feature contains its own validation, logging, persistence and business logic, surely we end up duplicating everything?

Not necessarily.

The important distinction is between **shared infrastructure** and **shared business behaviour**.

| Responsibility              | Suggested location    |
| --------------------------- | --------------------- |
| HTTP endpoints              | Individual features   |
| Request models              | Individual features   |
| Feature-specific validation | Individual features   |
| Use-case handlers           | Individual features   |
| Database context            | Infrastructure        |
| Authentication              | Shared infrastructure |
| Logging and telemetry       | Shared infrastructure |
| Cross-cutting middleware    | Shared infrastructure |
| Shared domain rules         | Domain                |

For example, authentication shouldn't need to be implemented independently for every feature. It belongs in the application's shared security configuration.

Equally, if multiple features need to perform the same genuinely shared business operation, that behaviour may deserve its own abstraction.

The key is to avoid confusing code reuse with architectural quality.

Two pieces of code that look similar don't necessarily represent the same business responsibility.

## 5. Testing and Production Considerations

A feature-based structure makes testing relatively straightforward because each use case has a clear boundary.

For the customer registration feature, I would consider three levels of testing.

### Unit Tests

Test the validator independently:

```csharp
[Fact]
public void Should_Reject_Empty_Customer_Name()
{
    var validator = new Validator();

    var result = validator.Validate(
        new Request("", "customer@example.com"));

    Assert.False(result.IsValid);
}
```

### Handler Tests

Test the handler's behaviour, including successful persistence and any business rules associated with registration.

Use an appropriate database test strategy rather than relying on EF Core's InMemory provider to reproduce relational database behaviour.

### Integration Tests

Use `WebApplicationFactory` to exercise the HTTP endpoint, dependency injection, validation and persistence together.

### Things to Consider Before Production

Feature-based architecture doesn't remove the need for good engineering practices.

There are several considerations worth addressing before deploying this approach:

- **Transactions:** Operations involving multiple database changes should have appropriate transactional boundaries.
- **Concurrency:** Consider how simultaneous requests might affect shared data.
- **Validation:** Distinguish input validation from domain invariants and database constraints.
- **Error handling:** Use consistent exception handling and Problem Details responses.
- **Observability:** Capture structured logs, traces and relevant business events.
- **Security:** Apply authentication and authorisation at the appropriate endpoint or route-group level.
- **Performance:** Avoid unnecessary database queries and ensure appropriate indexing.
- **Cancellation:** Propagate cancellation tokens through asynchronous operations.

One particularly important consideration is idempotency.

If a customer registration request is retried because a client times out, you need to decide how duplicate registrations should be handled.

This might involve a business-level uniqueness constraint, an idempotency key, or both, depending on the requirements.

## 6. When Should You Use Feature-Based Architecture?

Feature-based architecture isn't necessarily the right answer for every application.

It works particularly well when:

- Applications contain multiple distinct business capabilities.
- Teams are working on different areas of the same codebase.
- Features evolve at different rates.
- Traditional layered structures have become difficult to navigate.
- You want to keep use-case logic cohesive.

However, for a small CRUD application with very limited functionality, a traditional structure may be perfectly adequate.

There is also a risk of taking vertical slices too far. Creating a separate handler, interface, abstraction and project for every minor operation can make an application harder to understand rather than easier.

My recommendation is to start with the simplest structure that provides clear boundaries, then introduce additional architectural patterns when the requirements justify them.

You don't need MediatR, CQRS or a full domain-driven design implementation to benefit from feature-based organisation.

They can complement this approach, but they are separate architectural decisions.

## Conclusion

The biggest benefit of feature-based architecture is a shift in how we think about organising applications.

Rather than asking _which technical layer does this class belong to?_, we start by asking _which business capability does this code implement?_

That small change can have a significant impact on how an application evolves.

By keeping requests, validation and execution logic together, we make features easier to discover, understand, test and maintain.

More importantly, we avoid introducing architectural complexity simply because a particular design pattern tells us to.

**Good architecture isn't about having the most layers or abstractions. It's about making change easier while keeping the application understandable.**

For your next .NET API, consider starting with features rather than controllers, services and repositories. You might find that the resulting codebase is considerably easier to work with.

## Further Reading

- [Microsoft Learn – Minimal APIs in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/minimal-apis?view=aspnetcore-10.0&wt.mc_id=AZ-MVP-5004020)
- [Microsoft Learn – Create a Minimal API with ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/tutorials/min-web-api?view=aspnetcore-10.0&wt.mc_id=AZ-MVP-5004020)
- [FluentValidation – ASP.NET Core Integration](https://docs.fluentvalidation.net/en/latest/aspnet.html)
- [FluentValidation – Dependency Injection](https://docs.fluentvalidation.net/en/latest/di.html)
- [Microsoft Learn – Entity Framework Core](https://learn.microsoft.com/en-us/ef/core/?wt.mc_id=AZ-MVP-5004020)

---

## About This Series

This article is part of the **24 Days of .NET and Azure Advent Series**, exploring practical development techniques, software architecture, Azure Integration Services and modern cloud engineering throughout December.

Follow along for the remaining articles.
