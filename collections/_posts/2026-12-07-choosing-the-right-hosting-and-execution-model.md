---
layout: post
title: "Azure Functions: Choosing the Right Hosting and Execution Model"
date: 2026-12-07 07:00:00.000000000 +00:00
description: "Explore Azure Functions hosting plans, scaling behaviours and the .NET isolated worker model, with practical examples using HTTP and Azure Queue Storage triggers."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1768839722988-91767bb82b10?q=80&w=640"
image: "https://images.unsplash.com/photo-1768839722988-91767bb82b10?q=80&w=1600"
---

# Azure Functions: Choosing the Right Hosting and Execution Model

_Serverless isn't simply about removing servers. It's about choosing the right execution model for your workload._

Azure Functions is one of the most useful building blocks in the Azure integration ecosystem. Whether you're processing messages, responding to HTTP requests, reacting to changes in storage or orchestrating background workloads, Functions provides an event-driven execution model without requiring you to manage the underlying application infrastructure.

However, there's more to designing an effective Function App than choosing a trigger and writing some C#.

Your hosting plan, execution model, scaling behaviour and integration patterns all influence how the application performs, scales and costs to operate.

In this post, we'll explore the available hosting options, look at the .NET isolated worker model and build a practical example using HTTP and Azure Queue Storage triggers.

## 1. Understanding Azure Functions hosting options

One of the first decisions when creating an Azure Function App is selecting its hosting plan.

This decision determines how your application scales, the compute resources available to it, networking capabilities and ultimately how you pay for execution.

Azure currently provides several hosting options.

| Hosting plan            | Characteristics                                                                       | Suitable workloads                                               |
| ----------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Flex Consumption        | Serverless, event-driven scaling with configurable memory and networking integration. | Variable workloads and event-driven processing.                  |
| Premium                 | Pre-warmed instances, predictable performance and virtual network integration.        | Business-critical workloads and latency-sensitive applications.  |
| Dedicated (App Service) | Functions run within an existing App Service Plan.                                    | Predictable workloads and shared application hosting.            |
| Azure Container Apps    | Functions run within a container-based hosting environment.                           | Containerised workloads and more advanced application platforms. |

### Flex Consumption

For new serverless workloads, Flex Consumption is generally the starting point I would evaluate.

It builds on the traditional Consumption model while introducing additional capabilities, including:

- Configurable instance memory.
- Virtual network integration.
- Improved scaling characteristics.
- Always-ready instances to reduce cold starts.
- Per-execution billing.

Flex Consumption supports dynamic scaling, making it particularly useful for workloads where demand varies significantly throughout the day.

An important distinction is that the traditional Consumption plan is now considered a legacy option for new deployments. Existing applications should be assessed for migration to Flex Consumption.

### Premium

The Premium plan is worth considering when workload characteristics make a purely consumption-based model less attractive.

It provides:

- Pre-warmed instances.
- Reduced cold-start latency.
- Virtual network integration.
- More predictable compute availability.
- Support for longer-running executions.

For integration workloads with consistent throughput or latency requirements, these capabilities can make a significant difference.

### Dedicated App Service

Dedicated hosting makes sense when you already have an App Service Plan with available capacity or need to consolidate workloads onto shared infrastructure.

However, remember that you're paying for the underlying App Service Plan rather than simply individual function executions.

### Azure Container Apps

Azure Container Apps provides another option when containerisation is an important part of the deployment strategy.

It can be particularly useful when standardising application deployment around containers, integrating with other containerised services or adopting a broader microservices platform.

The choice here is less about whether Functions can execute your code and more about which hosting platform best fits your operational model.

## 2. Understanding the execution model

Hosting is only half of the decision. For .NET developers, the execution model is equally important.

Historically, Azure Functions supported two approaches for .NET:

- In-process execution.
- Isolated worker execution.

The in-process model runs application code within the Azure Functions host process.

The isolated worker model runs your application code in a separate process, communicating with the Functions host.

This separation provides several important benefits:

- Independent dependency management.
- Greater control over application startup.
- Standard .NET dependency injection.
- Middleware integration.
- Improved flexibility around supported .NET versions.

**For new .NET Azure Functions projects, the isolated worker model should be the default choice.**

There is also an important lifecycle consideration: support for the in-process model ended on 10 November 2026. Existing applications should therefore be assessed and migrated to the isolated worker model.

### Why does this matter?

Consider an application that integrates with several Azure services and requires additional libraries.

In an in-process application, dependencies can conflict with assemblies used by the Functions host.

With isolated worker execution, your application has its own process and dependency graph, giving you much greater control over the runtime environment.

You can also use familiar .NET application patterns, including:

- `IHostBuilder`
- Dependency injection
- Configuration providers
- Logging abstractions
- Middleware

This makes Azure Functions feel much closer to building a conventional .NET worker application.

## 3. Triggers and bindings: The integration model

Azure Functions uses triggers and bindings to connect application code to external services.

A trigger determines when a function executes.

A binding provides a declarative connection to another resource, allowing data to be passed into or out of a function.

For example:

| Trigger       | Typical scenario                                      |
| ------------- | ----------------------------------------------------- |
| HTTP          | Exposing an endpoint or responding to an API request. |
| Queue Storage | Processing asynchronous messages.                     |
| Service Bus   | Enterprise messaging and event-driven integration.    |
| Event Grid    | Responding to events across Azure services.           |
| Blob Storage  | Processing uploaded files.                            |
| Timer         | Scheduled background processing.                      |
| Event Hubs    | Processing streaming events.                          |

A function must have exactly one trigger, but it can have multiple input and output bindings.

This is particularly useful when building integration workloads because the Functions runtime handles much of the infrastructure interaction.

However, bindings aren't always the right abstraction. Where you need more control over transactions, complex operations or SDK functionality, using the relevant Azure SDK directly can be more appropriate.

## 4. Building a .NET isolated worker application

Let's put this into practice.

We'll build a small Function App with two functions:

1. An HTTP-triggered function that accepts a request.
2. A Queue Storage-triggered function that processes messages asynchronously.

This demonstrates two different execution patterns within the same Function App.

### Prerequisites

You'll need:

- .NET 10 SDK.
- Azure Functions Core Tools v4.
- Visual Studio, Visual Studio Code or JetBrains Rider.
- An Azure Storage account or Azurite for local development.

We'll use the following package versions as a reproducible baseline:

- `Microsoft.Azure.Functions.Worker` 2.52.0
- `Microsoft.Azure.Functions.Worker.Extensions.Storage.Queues` 5.5.6

### Create the project

Create a new Azure Functions project targeting the isolated worker model.

```bash
dotnet new func --name AdventFunctions --worker-runtime dotnet-isolated --target-framework net10.0

cd AdventFunctions
```

If your installed Functions templates don't yet expose the .NET 10 target, update the templates or create the project using the current Azure Functions SDK project format.

### Configure the project

Our project file (`AdventFunctions.csproj`) should include the following:

```xml
<Project Sdk="Azure.Functions.Sdk/1.0.0">

  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
  </PropertyGroup>

  <ItemGroup>
    <PackageReference
      Include="Microsoft.Azure.Functions.Worker"
      Version="2.52.0" />

    <PackageReference
      Include="Microsoft.Azure.Functions.Worker.Extensions.Storage.Queues"
      Version="5.5.6" />
  </ItemGroup>

</Project>
```

### Configure application startup

The isolated worker uses a standard .NET hosting model.

In `Program.cs`:

```csharp
using Microsoft.Extensions.Hosting;

var host = new HostBuilder()
    .ConfigureFunctionsWorkerDefaults()
    .Build();

host.Run();
```

This provides the application startup point where we can register services, configuration and middleware as the application grows.

### Implement the HTTP-triggered function

Our first function exposes an HTTP endpoint.

Create `Functions/HttpExample.cs`:

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.Azure.Functions.Worker.Http;
using System.Net;

namespace AdventFunctions.Functions;

public class HttpExample
{
    [Function("HttpExample")]
    public async Task<HttpResponseData> Run(
        [HttpTrigger(
            AuthorizationLevel.Function,
            "get",
            "post")] HttpRequestData request)
    {
        var response = request.CreateResponse(
            HttpStatusCode.OK);

        await response.WriteStringAsync(
            "Hello from Azure Functions!");

        return response;
    }
}
```

This function responds to HTTP GET and POST requests.

The `AuthorizationLevel.Function` setting means callers need a function key. For production APIs, consider placing Azure API Management in front of the Function App to provide a consistent API security, governance and observability layer.

### Implement the Queue Storage-triggered function

Our second function listens for messages arriving in an Azure Storage Queue.

Create `Functions/QueueExample.cs`:

```csharp
using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;

namespace AdventFunctions.Functions;

public class QueueExample(
    ILogger<QueueExample> logger)
{
    [Function("QueueExample")]
    public void Run(
        [QueueTrigger(
            "incoming-messages",
            Connection = "AzureWebJobsStorage")]
        string message)
    {
        logger.LogInformation(
            "Processing queue message: {Message}",
            message);
    }
}
```

The queue trigger automatically monitors the configured queue and invokes the function when messages become available.

The runtime also manages message visibility, retries and poison-message handling according to the configured queue trigger behaviour.

This is a simple example, but the same pattern can be extended to process integration events, execute business workflows or communicate with downstream systems.

### Local configuration

For local development, configure `local.settings.json`:

```json
{
  "IsEncrypted": false,
  "Values": {
    "AzureWebJobsStorage": "UseDevelopmentStorage=true",
    "FUNCTIONS_WORKER_RUNTIME": "dotnet-isolated"
  }
}
```

This assumes Azurite is running locally.

Start the application using:

```bash
func start
```

You should now see the HTTP endpoint and queue-triggered function registered by the Functions runtime.

## 5. Understanding the architecture

The example demonstrates two different interaction patterns.

```mermaid
flowchart TD
    Client[HTTP Client]
    Storage[Azure Storage Queue]
    FunctionApp[Azure Function App]
    HTTP[HTTP Trigger]
    Queue[Queue Trigger]
    Logs[Application Insights]

    Client --> HTTP
    Storage --> Queue

    subgraph FunctionApp
        HTTP
        Queue
    end

    HTTP --> Logs
    Queue --> Logs
```

The HTTP function responds directly to an incoming request, while the queue-triggered function processes messages independently.

In a real integration architecture, the HTTP endpoint could publish a message to the queue, allowing the business process to continue asynchronously.

This separation is useful when you want to avoid making an API caller wait for potentially lengthy downstream processing.

It also introduces an important architectural consideration: asynchronous processing requires you to think about message durability, retries, idempotency and failure handling.

## 6. Scaling and execution considerations

One of the biggest advantages of Azure Functions is its ability to scale based on workload demand.

However, scaling behaviour isn't identical across all hosting plans or trigger types.

For example:

- Flex Consumption supports dynamic scaling based on incoming events and configured concurrency.
- Premium provides pre-warmed instances and dynamic scaling.
- Dedicated hosting scales according to the underlying App Service Plan.
- Container Apps uses its own scaling mechanisms.

There are several considerations worth keeping in mind.

### Cold starts

Cold starts occur when the platform needs to initialise an instance before processing a request.

This can introduce additional latency, particularly for workloads that experience long periods of inactivity.

Options such as always-ready instances and Premium hosting can help reduce this impact.

### Concurrency

Concurrency determines how much work an individual instance processes simultaneously.

Higher concurrency can improve throughput, but it can also increase memory consumption and place additional pressure on downstream dependencies.

For example, increasing queue-processing concurrency without considering database connection limits could simply move the bottleneck elsewhere.

### Execution duration

Not every workload is suitable for a short-lived serverless execution model.

Consider whether the workload needs:

- Long-running processing.
- Durable orchestration.
- External dependencies.
- Predictable response times.
- Controlled concurrency.

For complex workflows, Durable Functions may be a better fit than attempting to coordinate multiple independent function executions manually.

## 7. Production considerations

Before deploying a Function App into production, there are several areas worth considering.

**Security**

- Use managed identities wherever possible.
- Store secrets in Azure Key Vault rather than application settings.
- Apply least-privilege access to storage and downstream services.
- Protect HTTP endpoints using appropriate authentication and authorisation.
- Consider API Management for externally exposed APIs.

**Reliability**

- Implement idempotent message processing.
- Understand retry behaviour for each trigger.
- Configure and monitor poison-message handling.
- Use cancellation tokens for graceful shutdown.
- Avoid assuming that message processing happens exactly once.

**Observability**

- Integrate Application Insights.
- Use structured logging.
- Track execution failures and duration.
- Monitor queue depth and processing latency.
- Correlate operations across asynchronous boundaries.

**Cost management**

- Select hosting based on actual workload characteristics.
- Monitor execution counts and compute consumption.
- Understand the impact of always-ready instances.
- Review memory allocation and concurrency.
- Consider the cost of downstream services, not just the Function App itself.

## 8. Making the right architectural decision

There isn't a universally correct hosting plan or execution model.

The important thing is to understand the workload before making the decision.

My starting point would be:

| Requirement                                      | Starting point       |
| ------------------------------------------------ | -------------------- |
| Variable event-driven workloads                  | Flex Consumption     |
| Reduced cold starts and predictable availability | Premium              |
| Existing App Service capacity                    | Dedicated            |
| Container-first deployment strategy              | Azure Container Apps |
| New .NET Function App                            | Isolated worker      |
| Complex, stateful workflows                      | Durable Functions    |

These are starting points rather than absolute rules. Networking, compliance, runtime support, regional availability and operational requirements should all influence the final architecture.

## Conclusion

Azure Functions remains an important component of the Azure integration landscape, but choosing the right hosting and execution model is essential to building a solution that performs well in production.

The move towards the isolated worker model gives .NET developers greater control over their applications, while Flex Consumption provides an increasingly capable serverless hosting option.

The real architectural decision isn't simply whether to use Azure Functions. It's understanding how the workload behaves, what operational requirements exist and which execution model provides the right balance of performance, reliability and cost.

As always, start with the workload rather than the technology.

---

## Further reading

The following Microsoft Learn resources provide additional detail:

- [Azure Functions hosting options](https://learn.microsoft.com/azure/azure-functions/functions-scale?wt.mc_id=AZ-MVP-5004020)
- [Azure Functions Flex Consumption plan](https://learn.microsoft.com/azure/azure-functions/flex-consumption-plan?wt.mc_id=AZ-MVP-5004020)
- [.NET isolated worker process guide](https://learn.microsoft.com/azure/azure-functions/dotnet-isolated-process-guide?wt.mc_id=AZ-MVP-5004020)
- [Triggers and bindings in Azure Functions](https://learn.microsoft.com/azure/azure-functions/functions-triggers-bindings?wt.mc_id=AZ-MVP-5004020)
- [Azure Queue Storage triggers and bindings](https://learn.microsoft.com/azure/azure-functions/functions-bindings-storage-queue?wt.mc_id=AZ-MVP-5004020)
- [Azure Functions best practices](https://learn.microsoft.com/azure/azure-functions/functions-best-practices?wt.mc_id=AZ-MVP-5004020)
