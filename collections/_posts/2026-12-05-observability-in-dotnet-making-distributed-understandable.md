---
layout: post
title: "Observability in .NET: Making Distributed Systems Understandable"
date: 2026-12-05 07:00:00.000000000 +00:00
description: "Explore how to implement observability in distributed .NET applications using structured logging, metrics, distributed tracing and OpenTelemetry."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1529672425113-d3035c7f4837?q=80&w=640"
image: "https://images.unsplash.com/photo-1529672425113-d3035c7f4837?q=80&w=1600"
---

# Observability in .NET: Making Distributed Applications Understandable

Modern applications rarely operate as a single, self-contained process. Even relatively simple solutions can involve multiple APIs, background workers, databases, messaging platforms and external services.

When something goes wrong, understanding what happened across those components can become surprisingly difficult.

Traditional logging is useful, but it only tells part of the story. To understand how a request travels through a distributed application, we need to consider three complementary pillars of observability:

- **Logs:** What happened?
- **Metrics:** How is the system performing?
- **Traces:** Where did the request travel, and where did it spend its time?

In this post, we'll explore how to implement observability in .NET using OpenTelemetry, and how to follow a request as it moves between two ASP.NET Core services.

## Understanding observability

Observability is about being able to understand the internal state of a system by examining the telemetry it produces.

It's particularly important in distributed applications, where a single user request might involve several independent services.

Consider an application where an API receives a request, calls another internal API, and returns the result.

If the request takes five seconds to complete, traditional logging might tell us that the first API received a request and subsequently returned a response.

However, it might not tell us whether the delay occurred in the first API, the downstream service, or an external dependency.

Distributed tracing provides that additional context.

## The architecture

For this example, we'll use two ASP.NET Core APIs:

1. **Orders API:** Receives an incoming HTTP request.
2. **Inventory API:** Called by the Orders API to retrieve inventory information.

OpenTelemetry will collect telemetry from both services. The trace context will propagate automatically through the HTTP request, allowing us to correlate activity across the two applications.

```mermaid
flowchart TD
    Client[Client Request]
    Orders[Orders API]
    Inventory[Inventory API]
    OTel[OpenTelemetry]
    Azure[Azure Monitor / Application Insights]

    Client --> Orders
    Orders --> Inventory

    Orders -.-> OTel
    Inventory -.-> OTel

    OTel --> Azure
```

The important part is that both services participate in the same distributed trace.

## 1. Create the applications

We'll use .NET 10 and the ASP.NET Core Web API template.

Create two projects:

```bash
dotnet new webapi -n Orders.Api
dotnet new webapi -n Inventory.Api
```

Add the OpenTelemetry instrumentation and Azure Monitor distribution to both projects:

```bash
dotnet add package OpenTelemetry.Extensions.Hosting
dotnet add package OpenTelemetry.Instrumentation.AspNetCore
dotnet add package OpenTelemetry.Instrumentation.Http
dotnet add package Azure.Monitor.OpenTelemetry.AspNetCore
```

These packages provide:

- ASP.NET Core request instrumentation.
- HTTP client instrumentation.
- OpenTelemetry hosting integration.
- Azure Monitor telemetry export.

## 2. Configure OpenTelemetry

We'll configure both applications to collect traces and metrics.

In each application's `Program.cs`, add the following configuration:

```csharp
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;

var builder = WebApplication.CreateBuilder(args);

var serviceName = builder.Environment.ApplicationName;

builder.Services
    .AddOpenTelemetry()
    .ConfigureResource(resource =>
        resource.AddService(serviceName))
    .WithTracing(tracing =>
    {
        tracing
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation();
    })
    .WithMetrics(metrics =>
    {
        metrics
            .AddAspNetCoreInstrumentation()
            .AddHttpClientInstrumentation();
    })
    .UseAzureMonitor();

var app = builder.Build();

app.MapGet("/health", () => Results.Ok("Healthy"));

app.Run();
```

The configuration does several things:

- Identifies each application as a separate service.
- Captures incoming HTTP requests.
- Captures outgoing HTTP client requests.
- Collects HTTP-related metrics.
- Exports telemetry to Azure Monitor.

The `UseAzureMonitor()` integration uses the configured Azure Monitor connection string.

For local development, configure it through user secrets:

```bash
dotnet user-secrets init

dotnet user-secrets set \
  "APPLICATIONINSIGHTS_CONNECTION_STRING" \
  "<your-connection-string>"
```

In production, use an appropriate secure configuration mechanism, such as Azure App Service application settings or Key Vault-backed configuration.

## 3. Implement the Inventory API

The Inventory API will expose a simple endpoint returning inventory information.

Add the following endpoint to `Inventory.Api`:

```csharp
app.MapGet("/inventory/{productId}", (string productId) =>
{
    return Results.Ok(new
    {
        ProductId = productId,
        Available = true,
        Quantity = 42
    });
});
```

The endpoint is deliberately simple. ASP.NET Core instrumentation will automatically create an activity for the incoming HTTP request.

There is no need to manually create a trace or correlation identifier.

## 4. Implement the Orders API

The Orders API will receive a request and call the Inventory API using `HttpClient`.

First, register the HTTP client:

```csharp
builder.Services.AddHttpClient("Inventory", client =>
{
    client.BaseAddress = new Uri(
        builder.Configuration["InventoryApi:BaseUrl"]
        ?? "http://localhost:5002");
});
```

Then add the following endpoint:

```csharp
app.MapGet(
    "/orders/{orderId}",
    async (
        string orderId,
        IHttpClientFactory httpClientFactory,
        ILogger<Program> logger) =>
{
    logger.LogInformation(
        "Processing order {OrderId}",
        orderId);

    var client = httpClientFactory.CreateClient("Inventory");

    var inventory = await client.GetFromJsonAsync<object>(
        "/inventory/product-123");

    logger.LogInformation(
        "Inventory retrieved for order {OrderId}",
        orderId);

    return Results.Ok(new
    {
        OrderId = orderId,
        Inventory = inventory
    });
});
```

The HTTP client instrumentation captures the outgoing request.

Because .NET's HTTP client instrumentation supports W3C trace context propagation, the trace context is forwarded to the Inventory API using standard HTTP headers.

This means the incoming request, outgoing HTTP call and downstream request can be correlated within the same distributed trace.

## 5. Understanding the resulting trace

Once both applications are running and connected to Azure Monitor, make a request to the Orders API.

For example:

```http
GET http://localhost:5001/orders/12345
```

The resulting distributed trace should contain activities representing:

1. The incoming request to Orders API.
2. The outgoing HTTP request to Inventory API.
3. The incoming request to Inventory API.

Conceptually, the trace looks like this:

```text
Orders API
  └── GET /orders/12345
       └── HTTP GET Inventory API
            └── GET /inventory/product-123
```

Each activity has its own span identifier, while sharing the same trace identifier.

This is particularly useful when diagnosing latency across service boundaries.

For example, if the Orders API takes three seconds to respond, you can inspect the trace to determine whether the delay originated in the Orders API itself or in the downstream Inventory API.

## 6. Structured logging and correlation

Tracing provides request-level context, but logging remains essential for understanding application behaviour.

.NET's built-in `ILogger` supports structured logging.

Consider this example:

```csharp
logger.LogInformation(
    "Processing order {OrderId}",
    orderId);
```

This is preferable to string interpolation:

```csharp
logger.LogInformation(
    $"Processing order {orderId}");
```

The structured approach preserves `OrderId` as a separate property rather than simply embedding it in a text message.

This makes logs easier to query, filter and analyse.

When using OpenTelemetry with Azure Monitor, telemetry correlation allows logs and traces to be investigated together, subject to the configured logging and exporter pipeline.

## 7. Querying telemetry in Application Insights

Once telemetry is available in Application Insights, you can use KQL to investigate application behaviour.

For example, find slow requests:

```kusto
requests
| where timestamp > ago(1h)
| where duration > 1s
| project
    timestamp,
    name,
    duration,
    success,
    operation_Id
| order by duration desc
```

Find failed dependency calls:

```kusto
dependencies
| where timestamp > ago(1h)
| where success == false
| project
    timestamp,
    name,
    target,
    resultCode,
    operation_Id
| order by timestamp desc
```

Find exceptions:

```kusto
exceptions
| where timestamp > ago(24h)
| project
    timestamp,
    type,
    outerMessage,
    operation_Id
| order by timestamp desc
```

The `operation_Id` provides a useful correlation point when investigating requests and their associated telemetry.

## 8. Production considerations

Getting telemetry into Application Insights is only the beginning. There are several important considerations when implementing observability in production.

### Sampling

Distributed applications can generate significant volumes of telemetry.

Sampling helps control ingestion costs by reducing the amount of telemetry collected.

However, sampling strategies should be designed carefully. You want to retain useful diagnostic information, particularly for failed or unusual requests.

### Sensitive information

Telemetry can contain more information than expected.

Avoid logging passwords, access tokens, personal information or other sensitive data.

Review custom telemetry attributes and HTTP instrumentation to ensure that sensitive information is not inadvertently captured.

### Service identification

Give each service a meaningful and consistent service name.

This makes it easier to distinguish between services when examining distributed traces and building dashboards.

### Performance overhead

Instrumentation introduces some overhead.

Measure its impact under realistic workloads, particularly in high-throughput applications.

Avoid excessive custom span creation and unnecessary high-cardinality metric dimensions.

### Operational dashboards and alerts

Telemetry becomes significantly more useful when it supports operational decisions.

Consider monitoring:

- Request failure rates.
- Response latency.
- Dependency failures.
- Exception rates.
- Application availability.
- Resource consumption.

Use these signals to establish meaningful service-level objectives rather than simply collecting telemetry without an operational purpose.

## Conclusion

Observability should be considered a fundamental part of modern .NET application architecture, not something added after deployment.

OpenTelemetry provides a vendor-neutral approach to collecting traces and metrics, while Azure Monitor and Application Insights provide a practical destination for analysing that information within the Azure ecosystem.

The combination of structured logging, metrics and distributed tracing makes it considerably easier to understand application behaviour, investigate failures and identify performance bottlenecks.

Most importantly, distributed tracing allows us to move beyond asking whether an API is slow and start understanding exactly where and why that latency occurs.

As applications become increasingly distributed, that visibility becomes essential.

---

## Further reading

- [OpenTelemetry documentation](https://opentelemetry.io/docs/)
- [OpenTelemetry for .NET](https://opentelemetry.io/docs/languages/net/)
- [Azure Monitor OpenTelemetry documentation](https://learn.microsoft.com/azure/azure-monitor/app/opentelemetry-enable?wt.mc_id=AZ-MVP-5004020)
- [Distributed tracing in .NET](https://learn.microsoft.com/dotnet/core/diagnostics/distributed-tracing?wt.mc_id=AZ-MVP-5004020)
- [Application Insights data model](https://learn.microsoft.com/azure/azure-monitor/app/data-model?wt.mc_id=AZ-MVP-5004020)
