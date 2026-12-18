---
layout: post
title: "Building Production-Ready APIs with ASP.NET Core"
date: 2026-12-03 07:00:00.000000000 +00:00
description: "Building an API that works is relatively straightforward. Building one that is reliable, predictable, secure and maintainable in production requires more thought. This post explores API contracts, validation, consistent error handling, versioning and OpenAPI documentation using ASP.NET Core and .NET 10."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1641706531193-03f3fa564779?q=80&w=640"
image: "https://images.unsplash.com/photo-1641706531193-03f3fa564779?q=80&w=1600"
---

# Resilience in .NET: Retries, Circuit Breakers and Timeouts

Modern applications rarely operate in isolation. Whether you're building microservices, integrating with third-party APIs or consuming Azure-hosted services, your application depends on components outside its direct control.

Networks fail. Services become unavailable. APIs respond slowly. Rate limits are reached.

These aren't necessarily exceptional circumstances; they're realities of distributed systems.

The challenge isn't preventing every failure. It's designing applications that can tolerate failures, recover where appropriate and avoid allowing problems in one dependency to cascade throughout the wider system.

In this article, we'll explore three fundamental resilience patterns:

- **Retries:** Recovering from temporary failures by attempting an operation again.
- **Circuit breakers:** Preventing repeated calls to dependencies that are already failing.
- **Timeouts:** Ensuring operations don't consume resources indefinitely.

We'll implement these patterns using `Microsoft.Extensions.Http.Resilience` in .NET 10.

## 1. Understanding resilience in distributed systems

Consider a typical application that retrieves information from an external service.

Your application might be healthy, but the dependency could be experiencing temporary network issues, resource exhaustion or an infrastructure problem.

Without resilience mechanisms, even a relatively minor disruption can have a significant impact.

For example:

1. An API request takes longer than expected.
2. The application continues waiting for a response.
3. More requests arrive and consume additional resources.
4. The dependency becomes increasingly overloaded.
5. Eventually, the application itself starts experiencing resource exhaustion.

This is commonly referred to as a cascading failure.

Resilience patterns help interrupt this cycle.

## 2. The three fundamental resilience patterns

### Retries

A retry policy allows an application to repeat an operation when a transient failure occurs.

Transient failures are temporary problems that may resolve themselves without intervention.

Examples include:

- HTTP 503 Service Unavailable.
- HTTP 429 Too Many Requests.
- Temporary network connectivity issues.
- HTTP request timeouts.

A typical retry strategy uses exponential backoff, increasing the delay between subsequent attempts.

For example:

| Attempt         |     Delay |
| --------------- | --------: |
| Initial request | 0 seconds |
| Retry 1         |  1 second |
| Retry 2         | 2 seconds |
| Retry 3         | 4 seconds |

Jitter can also be introduced to randomise delays and prevent multiple clients from retrying simultaneously.

However, retries aren't always appropriate. Repeating a request that creates a database record, processes a payment or triggers another non-idempotent operation could introduce duplicate side effects.

Always consider the semantics of the operation before enabling retries.

### Circuit breakers

A circuit breaker protects an application from repeatedly calling a dependency that is experiencing problems.

It operates using three states:

- **Closed:** Requests are allowed through normally.
- **Open:** Requests are rejected immediately without calling the dependency.
- **Half-open:** A limited number of requests are allowed through to determine whether the dependency has recovered.

If the dependency starts responding successfully, the circuit breaker can return to the closed state.

If failures continue, it returns to the open state.

This gives an unhealthy dependency time to recover while protecting the calling application from unnecessary work.

### Timeouts

Timeouts place a limit on how long an operation can take.

Without timeouts, an application might continue waiting for an unresponsive dependency, consuming connections, threads and other resources.

There are two particularly important timeout concepts:

- **Attempt timeout:** The maximum time allowed for an individual request attempt.
- **Total request timeout:** The maximum time allowed for the entire operation, including retries.

Understanding the difference is important when configuring resilience policies.

## 3. Introducing Microsoft.Extensions.Http.Resilience

Historically, many .NET applications implemented resilience using Polly directly.

Microsoft now provides `Microsoft.Extensions.Http.Resilience`, which integrates resilience strategies with `HttpClient` and the standard .NET dependency injection model.

The package is built on Polly and provides a convenient way to configure HTTP resilience without manually composing every individual policy.

Install the package:

```bash
dotnet add package Microsoft.Extensions.Http.Resilience
```

The package provides a standard resilience handler through:

```csharp
AddStandardResilienceHandler()
```

This combines five strategies:

1. Rate limiting.
2. Total request timeout.
3. Retry.
4. Circuit breaker.
5. Attempt timeout.

The default configuration includes:

| Strategy                           | Default configuration              |
| ---------------------------------- | ---------------------------------- |
| Rate limiter                       | 1,000 concurrent permits, no queue |
| Total timeout                      | 30 seconds                         |
| Maximum retries                    | 3                                  |
| Retry backoff                      | Exponential with jitter            |
| Initial retry delay                | 2 seconds                          |
| Circuit breaker failure ratio      | 10%                                |
| Circuit breaker minimum throughput | 100                                |
| Circuit breaker sampling duration  | 30 seconds                         |
| Circuit breaker break duration     | 5 seconds                          |
| Attempt timeout                    | 10 seconds                         |

These defaults provide a useful starting point, but they shouldn't automatically be considered appropriate for every application.

## 4. Implementing resilience with a typed HttpClient

Let's look at a practical example.

Imagine an application that consumes an external product catalogue API.

Rather than constructing HTTP requests throughout the application, we'll use a typed client registered through dependency injection.

First, configure the client in `Program.cs`:

```csharp
using Microsoft.Extensions.Http.Resilience;
using System.Net;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddHttpClient<ProductCatalogueClient>(client =>
    {
        client.BaseAddress = new Uri(
            "https://api.example.com/");

        client.DefaultRequestHeaders.Add(
            "Accept",
            "application/json");

        client.Timeout = Timeout.InfiniteTimeSpan;
    })
    .AddStandardResilienceHandler(options =>
    {
        // Overall operation timeout, including retries.
        options.TotalRequestTimeout.Timeout =
            TimeSpan.FromSeconds(20);

        // Maximum duration of an individual attempt.
        options.AttemptTimeout.Timeout =
            TimeSpan.FromSeconds(5);

        // Retry configuration.
        options.Retry.MaxRetryAttempts = 3;

        options.Retry.Delay =
            TimeSpan.FromSeconds(1);

        // Never automatically retry unsafe HTTP methods.
        options.Retry.DisableForUnsafeHttpMethods();
    });

var app = builder.Build();

app.Run();
```

There are a few important details here.

**First, HttpClient.Timeout is disabled.**

We're allowing the resilience handler to manage the timeout behaviour. This avoids introducing a competing timeout configuration at the `HttpClient` level.

**Second, we're configuring both attempt and total timeouts.**

Each individual request attempt has a five-second limit, while the entire operation, including retries, has a twenty-second limit.

**Finally, we're explicitly disabling retries for unsafe HTTP methods.**

The standard resilience handler retries all HTTP methods by default. Disabling retries for unsafe methods helps avoid accidentally repeating operations that could create duplicate side effects.

Next, implement the typed client:

```csharp
using System.Net.Http.Json;

public sealed class ProductCatalogueClient(
    HttpClient httpClient)
{
    public async Task<Product?> GetProductAsync(
        Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await httpClient.GetFromJsonAsync<Product>(
            $"products/{productId}",
            cancellationToken);
    }
}

public sealed record Product(
    Guid Id,
    string Name,
    decimal Price);
```

The consuming application doesn't need to understand the individual retry or circuit breaker implementations.

It simply calls the typed client.

The resilience pipeline is applied automatically by the registered HTTP message handler.

## 5. Understanding the resilience pipeline

One of the important aspects of the standard resilience handler is the order in which its strategies execute.

The pipeline is composed as follows:

```mermaid
flowchart TD
    A["Outgoing HTTP Request"] --> B["Rate Limiter"]
    B --> C["Total Request Timeout"]
    C --> D["Retry Strategy"]
    D --> E["Circuit Breaker"]
    E --> F["Attempt Timeout"]
    F --> G["External API"]
    G --> H{"Request successful?"}
    H -->|Yes| I["Return Response"]
    H -->|No| J{"Retry available?"}
    J -->|Yes| D
    J -->|No| K["Propagate Failure"]
```

The total request timeout surrounds the retry strategy, meaning it applies to the complete operation rather than just an individual attempt.

The circuit breaker monitors failures and can prevent subsequent requests from reaching an unhealthy dependency.

The attempt timeout applies to each individual execution.

This composition is important because resilience strategies don't operate independently. Their configuration and ordering influence the overall behaviour of the application.

## 6. Handling failures in your application

Resilience mechanisms don't eliminate failures.

Eventually, a request can exhaust its retries, exceed its total timeout or encounter an open circuit breaker.

Your application still needs to handle these outcomes appropriately.

For example, consider the following:

```csharp
using Polly.CircuitBreaker;
using Polly.Timeout;

public async Task<Product?> GetProductSafelyAsync(
    Guid productId,
    CancellationToken cancellationToken)
{
    try
    {
        return await productCatalogueClient.GetProductAsync(
            productId,
            cancellationToken);
    }
    catch (BrokenCircuitException)
    {
        logger.LogWarning(
            "Product catalogue circuit is open.");

        throw;
    }
    catch (TimeoutRejectedException)
    {
        logger.LogWarning(
            "Product catalogue request timed out.");

        throw;
    }
    catch (HttpRequestException ex)
    {
        logger.LogError(
            ex,
            "Unable to retrieve product information.");

        throw;
    }
}
```

There are several things worth highlighting.

`BrokenCircuitException` indicates that the circuit breaker is preventing requests from reaching the dependency.

`TimeoutRejectedException` is used by the Polly timeout strategy when a configured resilience timeout is exceeded.

`HttpRequestException` can represent network failures or unsuccessful HTTP responses after the resilience pipeline has completed its attempts.

Also remember that caller cancellation is different from a timeout. Always propagate cancellation tokens and avoid treating an operation cancelled by the caller as a dependency failure.

In a real application, these exceptions should be translated into appropriate application-level outcomes rather than exposing infrastructure-specific details to consumers.

## 7. Production considerations

The standard resilience handler provides a good foundation, but there are several considerations when introducing it into production workloads.

### Don't retry everything

Retries can make an unhealthy dependency worse.

If a service is already struggling, increasing the number of requests it receives can prolong the outage.

Use retries for transient failures, and consider whether the operation is safe to repeat.

For operations that must be retried, consider idempotency keys or another mechanism to prevent duplicate processing.

### Configure timeouts around business requirements

A five-second timeout might be perfectly reasonable for a product lookup but completely inappropriate for a long-running document generation operation.

Understand the expected response times of your dependencies and configure timeouts accordingly.

### Understand circuit breaker thresholds

The default circuit breaker requires a minimum throughput of 100 requests within its sampling window before it can evaluate the failure ratio.

For lower-volume services, this may mean the circuit breaker doesn't activate as quickly as expected.

Consider your application's traffic patterns when configuring these values.

### Avoid stacking resilience handlers

Be careful when applying multiple resilience handlers to the same `HttpClient`.

Combining independent retry policies can multiply the number of requests sent to a dependency.

For example, three retries at two separate layers could result in significantly more requests than expected.

Prefer a clearly defined resilience strategy for each dependency.

### Monitor resilience behaviour

Resilience should be observable.

Consider monitoring:

- Retry attempts and retry exhaustion.
- Circuit breaker state transitions.
- Request duration and timeout frequency.
- HTTP response status codes.
- Dependency availability.
- Rate-limiting activity.

In Azure-hosted applications, these signals can be incorporated into Application Insights and Azure Monitor to help identify dependencies that are regularly experiencing problems.

Resilience is not just about handling failures; it's about understanding why they're happening.

## 8. Testing resilience with Microsoft Dev Proxy

One challenge when implementing resilience is testing it.

External services don't conveniently fail on demand, making it difficult to validate retry policies, timeouts and circuit breaker behaviour.

Microsoft Dev Proxy provides a practical way to simulate API failures and latency without modifying the application itself.

You can use it to simulate:

- HTTP 500 responses.
- HTTP 429 throttling responses.
- Random transient failures.
- Slow API responses.
- Repeated failures that exercise retry behaviour.

This allows you to observe how your application behaves under conditions that might otherwise be difficult to reproduce.

It also provides an opportunity to validate whether your retry policies are appropriate and whether your application handles exhausted retries correctly.

For more information, see the Microsoft documentation on testing HTTP resilience with Dev Proxy in the references below.

## Conclusion

Building distributed applications means accepting that failures will happen.

The difference between a fragile application and a resilient one is how it responds when dependencies become unavailable or start behaving unexpectedly.

.NET provides a straightforward approach to implementing these patterns through `Microsoft.Extensions.Http.Resilience`.

By combining retries, circuit breakers, timeouts and rate limiting, developers can build applications that are better equipped to handle transient failures without allowing individual dependency problems to cascade throughout the wider system.

However, resilience isn't simply a matter of enabling a standard handler and moving on.

It requires understanding the behaviour of your dependencies, selecting appropriate policies, considering idempotency and ensuring that failures remain observable.

**The objective isn't to make failures invisible. It's to make sure your application can handle them predictably.**

---

## Further reading

- [Build resilient HTTP apps with .NET](https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience?wt.mc_id=AZ-MVP-5004020)
- [Introduction to resilient app development](https://learn.microsoft.com/en-us/dotnet/core/resilience/?wt.mc_id=AZ-MVP-5004020)
- [Microsoft.Extensions.Http.Resilience API reference](https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.http.resilience?wt.mc_id=AZ-MVP-5004020)
- [Test HTTP resilience with Microsoft Dev Proxy](https://learn.microsoft.com/en-us/microsoft-cloud/dev/dev-proxy/how-to/test-dotnet-http-resilience?wt.mc_id=AZ-MVP-5004020)

---

**Advent Calendar: Day 4 of 24**

Tomorrow we'll continue exploring modern .NET development with another practical topic from the .NET and Azure ecosystem.
