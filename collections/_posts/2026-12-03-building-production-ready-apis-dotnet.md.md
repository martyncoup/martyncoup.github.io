---
layout: post
title: "Building Production-Ready APIs with ASP.NET Core"
date: 2026-12-03 07:00:00.000000000 +00:00
description: "Building an API that works is relatively straightforward. Building one that is reliable, predictable, secure and maintainable in production requires more thought. This post explores API contracts, validation, consistent error handling, versioning and OpenAPI documentation using ASP.NET Core and .NET 10."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1629608564457-5d74829a9e14?q=80&w=640"
image: "https://images.unsplash.com/photo-1629608564457-5d74829a9e14?q=80&w=1600"
---

# Building Production-Ready APIs with ASP.NET Core

APIs are often the backbone of modern application architectures. They connect front-end applications, mobile clients, integration platforms, third-party services and increasingly, AI-powered agents.

However, there is a significant difference between an API that successfully returns a response and one that is genuinely production-ready.

A production API needs to provide predictable behaviour, communicate errors consistently, validate incoming data, maintain a stable contract and expose sufficient documentation for consumers.

In this article, we'll build a foundation for a production-ready API using ASP.NET Core and .NET 10.

We'll focus on five areas:

1. Designing clear and consistent API contracts.
2. Validating incoming requests.
3. Implementing consistent error responses using Problem Details.
4. Planning for API versioning.
5. Generating OpenAPI documentation.

## 1. Start with the API contract

An API contract defines how consumers interact with your service. It describes the available operations, request structures, response structures, status codes and expected behaviour.

A common mistake is to treat the API contract as something that emerges from the implementation. In reality, it should be a deliberate design decision.

Consider an API that allows clients to create a customer order.

| Operation    | Method | Endpoint              |
| ------------ | ------ | --------------------- |
| Create order | POST   | `/api/v1/orders`      |
| Get order    | GET    | `/api/v1/orders/{id}` |
| List orders  | GET    | `/api/v1/orders`      |

The contract should also define expected responses.

For example, creating an order might return:

- `201 Created` when the order is successfully created.
- `400 Bad Request` when the request is invalid.
- `401 Unauthorized` when authentication is missing or invalid.
- `403 Forbidden` when the caller lacks permission.
- `409 Conflict` when the request conflicts with existing state.
- `500 Internal Server Error` when an unexpected server-side failure occurs.

Consistency matters. Consumers should not have to understand a different error structure for every endpoint.

## 2. Build validation into the API

Never assume that incoming requests contain valid data.

Client-side validation improves the user experience, but it is not a security or data-integrity boundary. Requests can originate from scripts, integrations, mobile applications or other services.

Validation belongs on the server.

For this example, we'll use FluentValidation to keep validation rules separate from the API implementation.

Install the packages:

```bash
dotnet add package FluentValidation
dotnet add package FluentValidation.DependencyInjectionExtensions
```

Define a request model:

```csharp
public sealed record CreateOrderRequest(
    string CustomerReference,
    decimal TotalAmount,
    string Currency);
```

Next, define its validator:

```csharp
using FluentValidation;

public sealed class CreateOrderRequestValidator
    : AbstractValidator<CreateOrderRequest>
{
    public CreateOrderRequestValidator()
    {
        RuleFor(x => x.CustomerReference)
            .NotEmpty()
            .MaximumLength(50);

        RuleFor(x => x.TotalAmount)
            .GreaterThan(0);

        RuleFor(x => x.Currency)
            .NotEmpty()
            .Length(3);
    }
}
```

This keeps the validation logic independent of the endpoint itself.

It also makes the rules easier to test and reuse.

An important consideration is that validation should cover more than basic property constraints. Depending on the domain, you may also need to validate business rules, relationships between properties and whether referenced entities actually exist.

## 3. Consistent error handling with Problem Details

Returning meaningful errors is just as important as returning successful responses.

Historically, APIs have often returned inconsistent error payloads:

```json
{
  "error": "Invalid request"
}
```

Another endpoint might return:

```json
{
  "message": "Customer reference is required"
}
```

This creates unnecessary complexity for API consumers.

ASP.NET Core supports Problem Details, providing a standardised structure for communicating HTTP API errors.

A typical response looks like this:

```json
{
  "type": "about:blank",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "CustomerReference": ["Customer Reference must not be empty."]
  }
}
```

Using a consistent structure makes it easier for clients to process errors, display messages and implement retry or recovery strategies.

First, configure Problem Details in `Program.cs`:

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddProblemDetails(options =>
{
    options.CustomizeProblemDetails = context =>
    {
        context.ProblemDetails.Extensions["traceId"] =
            context.HttpContext.TraceIdentifier;
    };
});

builder.Services.AddExceptionHandler();

builder.Services.AddValidatorsFromAssemblyContaining<
    CreateOrderRequestValidator>();

builder.Services.AddOpenApi();

var app = builder.Build();

app.UseExceptionHandler();
app.UseStatusCodePages();
app.UseHttpsRedirection();

// Endpoints will be registered here.

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.Run();
```

This provides a consistent foundation for handling unexpected exceptions and HTTP error responses.

Adding a trace identifier is particularly useful when investigating failures. Clients can provide the identifier to support teams without needing access to internal application logs.

ASP.NET Core's Problem Details implementation is extensible through `IProblemDetailsService`, allowing you to customise the response format across your application.

## 4. Putting it together: Creating an order endpoint

Let's bring these concepts together in a Minimal API endpoint.

We'll use FluentValidation to validate the request before processing it.

```csharp
using FluentValidation;

app.MapPost("/api/v1/orders",
    async Task<IResult> (
        CreateOrderRequest request,
        IValidator<CreateOrderRequest> validator,
        CancellationToken cancellationToken) =>
    {
        var validationResult = await validator.ValidateAsync(
            request,
            cancellationToken);

        if (!validationResult.IsValid)
        {
            var errors = validationResult.Errors
                .GroupBy(x => x.PropertyName)
                .ToDictionary(
                    group => group.Key,
                    group => group
                        .Select(x => x.ErrorMessage)
                        .ToArray());

            return Results.ValidationProblem(errors);
        }

        // Replace this demonstration logic with
        // your application service and persistence layer.

        var order = new Order(
            Guid.NewGuid(),
            request.CustomerReference,
            request.TotalAmount,
            request.Currency,
            DateTimeOffset.UtcNow);

        return Results.Created(
            $"/api/v1/orders/{order.Id}",
            order);
    })
    .WithName("CreateOrder")
    .WithTags("Orders")
    .Produces<Order>(StatusCodes.Status201Created)
    .ProducesValidationProblem()
    .ProducesProblem(StatusCodes.Status500InternalServerError);

public sealed record Order(
    Guid Id,
    string CustomerReference,
    decimal TotalAmount,
    string Currency,
    DateTimeOffset CreatedAt);
```

There are several important design decisions here.

**Validation is asynchronous.** FluentValidation supports asynchronous rules, which is important when validation requires database lookups or external dependencies.

**Errors are grouped by property.** This provides a predictable structure for consumers, particularly front-end applications that need to associate validation errors with individual fields.

**The endpoint returns meaningful HTTP status codes.** Successful creation returns `201 Created`, including a URI identifying the newly created resource.

**Response metadata is explicit.** The `Produces` declarations describe expected responses and help OpenAPI document the API contract.

The example deliberately keeps persistence out of the endpoint. In a real application, I'd move order creation into an application service or use case, keeping HTTP concerns separate from business logic.

## 5. API versioning: Plan for change

API versioning is one of those things that is easy to postpone and difficult to introduce once consumers depend on your service.

Imagine that your original order API exposes:

```json
{
  "customerReference": "CUST-123",
  "totalAmount": 150.0,
  "currency": "GBP"
}
```

A future requirement introduces a more complex pricing model, changing the request structure.

You now have a choice:

- Introduce a breaking change and force every consumer to migrate.
- Introduce a new API version while maintaining the existing contract.

For APIs with multiple consumers, the second approach is often more practical.

There are several versioning strategies:

| Strategy     | Example                           |
| ------------ | --------------------------------- |
| URL segment  | `/api/v2/orders`                  |
| Query string | `/api/orders?api-version=2.0`     |
| HTTP header  | `api-version: 2.0`                |
| Media type   | `application/vnd.example.v2+json` |

For many enterprise APIs, URL-based versioning is straightforward for consumers and operational teams.

However, including `/v1/` in a route does not itself implement an API versioning framework.

For a more comprehensive implementation, the `Asp.Versioning.Http` package provides API versioning support for Minimal APIs, including version discovery and reporting.

See [Combining API versioning with OpenAPI in .NET 10](https://devblogs.microsoft.com/dotnet/combining-api-versioning-with-openapi-in-dotnet-10/).

## 6. OpenAPI: Make your API discoverable

An API contract is only useful if consumers can discover and understand it.

OpenAPI provides a standardised description of HTTP APIs, including:

- Available endpoints and HTTP methods.
- Request and response schemas.
- Supported status codes.
- Parameters and authentication requirements.
- Descriptions and operation metadata.

ASP.NET Core provides built-in OpenAPI document generation through `Microsoft.AspNetCore.OpenApi`.

Install the package:

```bash
dotnet add package Microsoft.AspNetCore.OpenApi
```

Register OpenAPI services:

```csharp
builder.Services.AddOpenApi();
```

And map the document endpoint:

```csharp
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
```

Run the application and navigate to:

```text
/openapi/v1.json
```

You'll see the generated OpenAPI document describing your API.

Note that ASP.NET Core's built-in OpenAPI support generates the specification. If you want an interactive Swagger UI experience, you'll need to add a compatible UI package separately.

One particularly useful aspect of this approach is that OpenAPI documentation is generated from your endpoint definitions and metadata.

This reduces the risk of documentation drifting away from the implementation.

It also creates opportunities for downstream automation, including:

- Generating client SDKs.
- API contract testing.
- Publishing API definitions to an API catalogue.
- Importing API definitions into Azure API Management.
- Making API capabilities discoverable to AI agents.

For the latter, OpenAPI becomes particularly interesting when considering how APIs can be exposed as tools to AI-powered applications.

## 7. Production considerations

Getting the fundamentals right is important, but there are additional considerations before exposing an API to production.

### Security

- Use Microsoft Entra ID or another appropriate identity provider.
- Validate access tokens and enforce authorisation policies.
- Apply rate limiting to protect against excessive requests.
- Avoid returning internal exception details to consumers.
- Validate all incoming data, including identifiers and query parameters.

### Performance and resilience

- Use asynchronous I/O throughout the request pipeline.
- Avoid unnecessary database queries and external calls.
- Apply appropriate caching strategies.
- Configure timeouts and resilience policies for downstream dependencies.
- Use pagination for collection endpoints.

### Monitoring and observability

- Use structured logging.
- Propagate correlation and trace identifiers.
- Instrument requests using OpenTelemetry.
- Monitor HTTP response codes, latency and dependency failures.
- Integrate application telemetry with Azure Application Insights where appropriate.

### Cost management

- Understand the cost of downstream dependencies.
- Monitor request volumes and resource consumption.
- Avoid unnecessarily expensive synchronous operations.
- Consider caching and efficient data access patterns.

A production API is not simply an endpoint that responds successfully. It is a service that can be operated, monitored, secured and evolved over time.

## Conclusion

Building production-ready APIs is about much more than implementing HTTP endpoints.

Good API design starts with a clear contract, predictable validation, consistent error handling and a strategy for managing change.

ASP.NET Core and .NET 10 provide a strong foundation for these requirements without introducing unnecessary dependencies or complexity.

My recommendation is to establish these practices early in a project rather than retrofitting them when the API has multiple consumers.

As API ecosystems continue to grow, particularly with the emergence of AI agents and tool-based integrations, well-defined API contracts and machine-readable documentation become even more important.

An API designed for developers today should also be discoverable and consumable by the applications and agents of tomorrow.

## References

1. [ASP.NET Core API error handling](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling-api?view=aspnetcore-10.0&wt.mc_id=AZ-MVP-5004020)
2. [Generate OpenAPI documents in ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0&wt.mc_id=AZ-MVP-5004020)
3. [What's new in ASP.NET Core 10](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-10.0?view=aspnetcore-10.0&wt.mc_id=AZ-MVP-5004020)
4. [FluentValidation documentation](https://docs.fluentvalidation.net/)
5. [RFC 9457 – Problem Details for HTTP APIs](https://www.rfc-editor.org/rfc/rfc9457)

---

**Advent Calendar:** Day 3 of 24
