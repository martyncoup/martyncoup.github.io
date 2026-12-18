---
layout: post
title: "Azure Logic Apps: When to Use Low-Code Integration in an Engineering Platform"
date: 2026-12-10 07:00:00.000000000 +00:00
description: "Explore how Azure Logic Apps Standard fits into modern integration architectures, covering workflows, connectors, stateful and stateless execution, and integration with .NET services and Azure messaging."
layout: post
authors: ["Martyn Coupland"]
categories: ["Azure Architecture"]
thumbnail: "hhttps://images.unsplash.com/photo-1768055105012-4c53791b2877?q=80&w=640"
image: "https://images.unsplash.com/photo-1768055105012-4c53791b2877?q=80&w=1600"
---

# Azure Logic Apps: When to Use Low-Code Integration in an Engineering Platform

Low-code development often divides opinion within engineering teams.

Some developers see it as a way to accelerate delivery and reduce the amount of integration code they need to maintain.

Others worry about maintainability, version control, testing and the potential for business-critical processes to become hidden inside visual workflow designers.

Both perspectives have merit.

The important question isn't whether low-code is good or bad. It's understanding where it fits within an engineering platform and when a service such as Azure Logic Apps is the right tool for the job.

Azure Logic Apps is a managed integration and workflow orchestration service within Azure Integration Services.

It provides a way to connect applications, APIs, messaging systems and external services using configurable workflows.

In this article, we'll look at Logic Apps Standard, its execution models and how it can complement traditional .NET development.

## What is Azure Logic Apps?

Azure Logic Apps allows you to build workflows that coordinate actions across different systems.

A workflow might:

- Receive an HTTP request.
- Read a message from Azure Service Bus.
- Call an external API.
- Transform a payload.
- Update a database.
- Send a notification.
- Handle failures and retry operations.

Rather than implementing every integration step in application code, you define the workflow and the operations it performs.

A simple integration might look like this:

```text
              Order Created
                    |
                    v
               Logic App
                    |
           +--------+--------+
           |        |        |
           v        v        v
        Validate  Inventory  Customer
         Order    Service    Service
           |        |        |
           +--------+--------+
                    |
                    v
              Send Notification
```

Logic Apps manages the workflow execution and provides integration capabilities through its connector ecosystem.

The service supports a wide range of Azure services and external systems.

## Understanding Logic Apps Consumption and Standard

One of the first decisions when introducing Logic Apps is selecting the appropriate hosting model.

There are two main deployment models worth understanding.

### Consumption

The Consumption model is a multitenant offering where execution is billed primarily based on operations and associated usage.

It is useful for scenarios where:

- Workflows are relatively independent.
- You want a straightforward managed execution model.
- Usage varies significantly.
- You don't need the additional hosting control offered by Standard.

### Standard

Logic Apps Standard uses a single-tenant runtime.

It provides more control over hosting, configuration and networking.

Some important capabilities include:

- Multiple workflows within a single Logic App resource.
- Stateful and stateless workflows.
- Built-in connectors hosted within the runtime.
- Support for virtual networking and private endpoints.
- More control over runtime configuration.
- Local development and deployment workflows.

Standard is particularly interesting when building an integration platform rather than deploying isolated workflow automations.

It also supports a broader engineering approach, where workflows can be developed, version-controlled and deployed through CI/CD pipelines.

### Consumption vs Standard

| Capability                  | Consumption                            | Standard                          |
| --------------------------- | -------------------------------------- | --------------------------------- |
| Hosting model               | Multitenant                            | Single-tenant                     |
| Workflow deployment         | Individual resource                    | Multiple workflows per resource   |
| Stateful workflows          | Yes                                    | Yes                               |
| Stateless workflows         | No                                     | Yes                               |
| Built-in connectors         | Limited compared with Standard         | Available                         |
| Virtual network integration | More limited                           | Supported                         |
| Pricing model               | Primarily per execution and operations | Hosting plan and associated usage |
| Runtime control             | Less control                           | Greater control                   |

The decision should be based on the integration requirements, operational model and expected workload rather than simply choosing the newest offering.

## Stateful versus stateless workflows

One of the most important features of Logic Apps Standard is the ability to choose between stateful and stateless workflows.

This decision has implications for performance, reliability and cost.

### Stateful workflows

Stateful workflows persist their execution state.

This allows you to:

- Inspect workflow execution history.
- Review inputs and outputs.
- Resume interrupted workflows.
- Support longer-running processes.
- Maintain execution state across workflow actions.

For example, an order-processing workflow might need to wait for an external approval before continuing.

Persisting the workflow state makes this type of orchestration much easier to manage.

The trade-off is additional storage operations and associated overhead.

### Stateless workflows

Stateless workflows execute without persisting the full execution history in the same way.

They are useful for shorter-running operations where persistence isn't required.

Examples include:

- Lightweight API orchestration.
- Simple request transformations.
- Short-lived integration operations.
- High-frequency workflows where execution overhead matters.

Stateless workflows can offer lower latency and reduced persistence overhead, but they don't provide the same execution history and recovery characteristics as stateful workflows.

A useful starting point:

| Requirement                    | Recommended approach |
| ------------------------------ | -------------------- |
| Long-running business process  | Stateful             |
| Workflow execution history     | Stateful             |
| Resume interrupted execution   | Stateful             |
| Short-lived orchestration      | Stateless            |
| Lightweight request processing | Stateless            |
| Minimise persistence overhead  | Stateless            |

The choice should reflect the business process rather than simply being a performance optimisation.

## Understanding connectors

Connectors are one of the main reasons Logic Apps is useful for integration.

They provide standardised ways to communicate with external services without having to implement every protocol and authentication mechanism yourself.

There are two important connector categories.

### Built-in connectors

Built-in connectors execute within the Logic Apps Standard runtime.

Examples include:

- Azure Service Bus.
- Azure Blob Storage.
- HTTP.
- SQL Server.
- Azure Functions.

Some built-in connectors are implemented as service-provider connectors, with their own runtime and configuration characteristics.

They can be particularly useful where networking, throughput and runtime integration are important.

### Managed connectors

Managed connectors are hosted by Microsoft's connector infrastructure and provide access to a wide range of cloud services.

Examples include:

- Microsoft 365.
- SharePoint.
- Salesforce.
- Dynamics 365.
- Other SaaS platforms.

These connectors can significantly reduce the amount of integration code required.

However, connector availability, authentication, networking and licensing considerations should be reviewed as part of the solution design.

## A practical example: Order-processing integration

Let's consider a scenario where an e-commerce platform needs to integrate with several downstream systems.

The Order API is responsible for accepting and persisting orders.

Once an order has been created, it publishes a message to Azure Service Bus.

A Logic App then orchestrates the integration process.

```text
             Customer
                 |
                 v
              Order API
                 |
                 v
              Database
                 |
                 v
            Service Bus
                 |
                 v
             Logic App
                 |
        +--------+--------+
        |        |        |
        v        v        v
     Inventory Payment  Customer
      Service  Provider Notification
        |        |        |
        +--------+--------+
                 |
                 v
          Update Order Status
```

This approach separates responsibilities.

The .NET application owns the core business logic and order persistence.

Service Bus provides asynchronous communication.

Logic Apps coordinates the integration between systems.

External systems can be changed or extended without having to introduce all of that integration logic into the original API.

### Why not implement everything in .NET?

You absolutely could.

A .NET worker service could consume the Service Bus message, call the inventory API, invoke the payment provider and send notifications.

There is nothing inherently wrong with that approach.

However, consider the ongoing responsibilities:

- Maintaining integration code.
- Handling different authentication mechanisms.
- Managing connector-specific protocols.
- Implementing retries and failure handling.
- Supporting changes to external APIs.
- Providing operational visibility.

Logic Apps can remove some of this integration plumbing.

It doesn't remove the need for engineering discipline, but it can reduce the amount of custom code required to connect systems.

## Working with Logic Apps as an engineering team

Low-code doesn't mean no-code, and it certainly shouldn't mean no engineering standards.

For Logic Apps Standard, I'd recommend treating workflows as application assets.

Some practices worth adopting include:

### Source control

Store workflow definitions and associated application configuration in source control.

This allows changes to be reviewed, compared and tracked.

### CI/CD

Use automated deployment pipelines to promote workflows through development, test and production environments.

Avoid making undocumented production changes through the portal.

### Environment configuration

Use application settings and managed identities to manage environment-specific configuration.

Avoid embedding credentials, connection strings or environment-specific values directly into workflow definitions.

### Monitoring

Integrate workflow monitoring with your wider Azure observability platform.

Monitor:

- Workflow failures.
- Execution duration.
- Connector failures.
- Retry behaviour.
- Message processing latency.

Application Insights and Azure Monitor can help provide a more complete view of integration performance.

### Security

Consider the security boundaries between workflows and connected systems.

Use managed identities where supported, least-privilege permissions and private networking where appropriate.

Also consider the data being passed between connectors, particularly when working with customer or commercially sensitive information.

## Where Logic Apps fits within Azure Integration Services

Logic Apps is particularly interesting when viewed as part of the wider Azure Integration Services portfolio.

Rather than thinking of it as an isolated automation service, consider how the different components work together.

| Service              | Responsibility                                              |
| -------------------- | ----------------------------------------------------------- |
| Azure API Management | API publishing, security, governance and policy enforcement |
| Azure API Center     | Central API inventory and lifecycle governance              |
| Azure Service Bus    | Reliable enterprise messaging                               |
| Azure Event Grid     | Event distribution                                          |
| Azure Logic Apps     | Workflow orchestration and system integration               |
| Azure Functions      | Custom serverless application logic                         |

Each service has a distinct responsibility.

For example, API Management can expose and protect APIs, Service Bus can handle asynchronous messaging, and Logic Apps can orchestrate the interactions between systems.

Azure Functions can provide custom processing where the workflow needs logic that is better expressed in code.

The objective is to use the right abstraction for each responsibility rather than forcing every integration requirement into a single technology.

## When should you use Logic Apps?

Logic Apps is a strong candidate when:

- Integrating multiple SaaS and enterprise systems.
- Orchestrating workflows across different APIs.
- Coordinating asynchronous business processes.
- Connecting systems using established connectors.
- Building integration workflows with limited custom processing requirements.
- Making integration behaviour more visible to operational teams.

I'd be more inclined towards .NET or Azure Functions when:

- Complex domain logic is required.
- You need extensive automated unit testing around application behaviour.
- You're building reusable application capabilities.
- You require fine-grained control over processing.
- The workflow is fundamentally an application rather than an integration process.

These aren't mutually exclusive choices.

A Logic App can invoke an Azure Function or .NET API for complex processing, just as a .NET application can publish messages that trigger a Logic App.

## Final thoughts

Azure Logic Apps has an important place in modern integration architectures.

It provides a practical way to connect systems, orchestrate workflows and reduce the amount of custom integration code that engineering teams need to maintain.

The key is understanding where it adds value.

I wouldn't use Logic Apps to replace every background worker or application service in a platform. Equally, I wouldn't automatically build every integration using custom .NET code.

A mature engineering platform should support both approaches.

Use code where you need application logic, and use workflow orchestration where it makes integration easier to understand, operate and evolve.

The best architecture isn't necessarily the one with the most code. It's the one that provides the right balance of flexibility, maintainability, reliability and operational control.

---

## Further reading

- [What is Azure Logic Apps?](https://learn.microsoft.com/azure/logic-apps/logic-apps-overview?wt.mc_id=AZ-MVP-5004020)
- [Azure Logic Apps Standard](https://learn.microsoft.com/azure/logic-apps/single-tenant-overview-compare?wt.mc_id=AZ-MVP-5004020)
- [Stateful and stateless workflows](https://learn.microsoft.com/azure/logic-apps/logic-apps-overview?wt.mc_id=AZ-MVP-5004020)
- [Built-in connectors in Azure Logic Apps](https://learn.microsoft.com/azure/logic-apps/built-in-connector-overview?wt.mc_id=AZ-MVP-5004020)
- [Azure Integration Services](https://learn.microsoft.com/azure/architecture/integration/architecture?wt.mc_id=AZ-MVP-5004020)
