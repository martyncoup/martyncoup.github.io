---
layout: post
title: "Choosing the Right Azure Integration Service: A Practical Architecture Guide"
date: 2026-12-12 07:00:00.000000000 +00:00
description: "A practical guide to choosing between Azure Functions, Logic Apps, Service Bus, Event Grid and API Management, using real-world integration scenarios and architectural trade-offs."
layout: post
authors: ["Martyn Coupland"]
categories: ["Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1643727399372-ab65bd9f0473?q=80&w=640"
image: "https://images.unsplash.com/photo-1643727399372-ab65bd9f0473?q=80&w=1600"
---

# Choosing the Right Azure Integration Service: A Practical Architecture Guide

Azure provides a comprehensive set of services for building integrations between applications, systems and organisations. However, having multiple services that can participate in an integration does not necessarily make the architectural decision straightforward.

One of the most common mistakes I see in cloud architecture is selecting a technology before properly understanding the integration requirement.

Azure Functions can process messages, Logic Apps can call APIs, Service Bus can distribute messages, Event Grid can notify subscribers, and API Management can expose and govern APIs. There is some overlap, but these services solve fundamentally different problems.

The key is understanding the integration pattern you are trying to implement.

In this article, we'll look at five important Azure services and explore three realistic scenarios to understand where each fits.

## Understanding the services

Before looking at the scenarios, it is worth establishing the primary responsibility of each service.

### Azure Functions – Application logic and processing

Azure Functions provides a serverless execution environment for application code.

It is particularly useful when you need to:

- Execute custom business logic.
- Transform or enrich data.
- Integrate with external systems.
- Process messages from queues or event streams.
- Respond to HTTP requests, timers or other triggers.

Functions supports a range of triggers and bindings, making it useful for event-driven application development.

However, Functions should not automatically become the default choice for every integration. If the requirement is primarily workflow orchestration or connecting systems through existing connectors, another service may be more appropriate.

### Azure Logic Apps – Workflow orchestration

Azure Logic Apps is designed to orchestrate workflows across applications and services.

Its strengths include:

- A large collection of managed connectors.
- Visual workflow design.
- Conditional branching and workflow control.
- Long-running processes.
- Integration with enterprise and SaaS applications.
- Built-in workflow execution and monitoring capabilities.

Logic Apps is particularly useful when the integration is primarily about coordinating a sequence of activities rather than implementing complex application logic.

There are two important hosting options:

- **Consumption:** A multitenant, consumption-based model.
- **Standard:** A single-tenant hosting model with additional capabilities, including workflow deployment and hosting flexibility.

The choice between them affects networking, hosting, scaling and operational considerations.

### Azure Service Bus – Reliable messaging

Azure Service Bus is an enterprise message broker.

It provides queues and topics that allow applications to communicate asynchronously without needing to be available at the same time.

Its capabilities include:

- Queues and publish/subscribe topics.
- Message sessions and ordering capabilities.
- Dead-letter queues.
- Scheduled message delivery.
- Duplicate detection.
- Message settlement and lock management.
- Transactions.

Service Bus is particularly important when message delivery, durability and controlled processing are business requirements.

It provides a decoupling boundary between producers and consumers, allowing each application to scale and evolve independently.

### Azure Event Grid – Event distribution

Azure Event Grid is designed for event-driven architectures.

It routes events from publishers to interested subscribers, allowing systems to react to changes without requiring direct integration between them.

Typical use cases include:

- Reacting to resource lifecycle events.
- Processing events from Azure Storage.
- Distributing application events.
- Triggering downstream processing.
- Integrating event-driven applications.

Event Grid is about communicating that something has happened, rather than providing a general-purpose business message broker.

It supports event delivery with retry policies and dead-lettering options, but its delivery and ordering semantics are different from Service Bus.

### Azure API Management – API exposure and governance

Azure API Management (APIM) provides a central platform for publishing, securing and governing APIs.

Its capabilities include:

- API authentication and authorisation.
- Rate limiting and quotas.
- Request and response transformation.
- Routing and backend configuration.
- API versioning and revisions.
- Developer portals.
- Centralised API policies and observability.

APIM is particularly valuable when APIs need to be consumed by multiple applications, teams or external organisations.

It is important to understand that APIM is not a replacement for an application runtime or message broker. It manages API access and traffic; the backend remains responsible for executing the underlying business operation.

## How the services fit together

These services are often more valuable when used together rather than treated as competing alternatives.

The following diagram illustrates a typical integration architecture.

```mermaid
flowchart LR
    Client[External Applications]
    APIM[Azure API Management]
    Logic[Azure Logic Apps]
    Function[Azure Functions]
    SB[Azure Service Bus]
    EG[Azure Event Grid]
    Systems[Enterprise Systems]
    Storage[Azure Storage]

    Client --> APIM
    APIM --> Function
    APIM --> Logic
    Function --> SB
    Logic --> SB
    SB --> Function
    EG --> Function
    Storage --> EG
    Function --> Systems
    Logic --> Systems
```

Each component has a distinct responsibility:

- APIM provides the governed API entry point.
- Logic Apps coordinates workflows.
- Functions implements custom processing.
- Service Bus provides reliable asynchronous messaging.
- Event Grid distributes notifications about events.

This separation helps avoid tightly coupled integrations and makes individual components easier to evolve.

## Scenario 1: Integrating an order management system

Imagine an organisation has an e-commerce platform that accepts customer orders.

When an order is submitted, several activities need to happen:

1. Validate the incoming order.
2. Check stock availability.
3. Reserve inventory.
4. Notify the warehouse.
5. Update the customer with the order status.
6. Notify downstream financial systems.

A straightforward implementation might attempt to perform every operation within a single HTTP request.

This creates unnecessary coupling. If the warehouse system is unavailable, the customer-facing application could experience delays or failures.

A better approach is to separate the synchronous API interaction from asynchronous processing.

**Recommended architecture:**

- Azure API Management exposes and protects the order API.
- Azure Functions validates and processes the initial request.
- Azure Service Bus receives the accepted order message.
- Downstream Functions or Logic Apps process individual activities.
- Event Grid distributes relevant business events to interested subscribers.

```mermaid
flowchart TD
    Customer[Customer Application]
    APIM[API Management]
    Order[Order API - Azure Functions]
    SB[Service Bus Queue]
    Warehouse[Warehouse Processor]
    Finance[Finance Integration]
    EG[Event Grid]
    Notification[Customer Notifications]

    Customer --> APIM
    APIM --> Order
    Order --> SB
    SB --> Warehouse
    SB --> Finance
    Warehouse --> EG
    EG --> Notification
```

**Why this approach?**

Service Bus provides a durable messaging boundary between the order API and downstream processing. Consumers can process messages independently, and temporary failures do not necessarily result in losing an accepted order.

Event Grid can then distribute notifications when relevant state changes occur.

One important consideration is idempotency. A message may be delivered more than once, so consumers must be designed to handle duplicate processing safely.

## Scenario 2: Integrating multiple enterprise SaaS applications

Consider an organisation that needs to synchronise employee information between its HR platform, Microsoft 365, payroll system and an external benefits provider.

The integration requires several steps:

1. Detect when an employee record changes.
2. Retrieve additional employee information.
3. Transform the data into the format expected by each destination.
4. Update the relevant systems.
5. Record failures and provide operational visibility.

This is primarily a workflow orchestration problem.

**Recommended architecture:**

- Azure Logic Apps coordinates the integration workflow.
- Managed connectors provide connectivity to supported systems.
- Azure Functions handles specialised transformations or business rules where required.
- Service Bus can provide asynchronous buffering where downstream systems have different availability or throughput requirements.

```mermaid
flowchart TD
    HR[HR SaaS Platform]
    Logic[Azure Logic Apps]
    Function[Azure Functions]
    M365[Microsoft 365]
    Payroll[Payroll System]
    Benefits[Benefits Provider]
    SB[Service Bus]

    HR --> Logic
    Logic --> Function
    Function --> Logic
    Logic --> M365
    Logic --> Payroll
    Logic --> SB
    SB --> Benefits
```

**Why this approach?**

Logic Apps provides a managed workflow engine with connectors and workflow control, reducing the amount of custom integration code required.

Functions can be introduced where the workflow requires more sophisticated processing.

There is little value in writing and maintaining custom connector code when an appropriate managed connector already exists.

However, managed connectors introduce their own considerations, including authentication, connection management, licensing and service limits. These should be evaluated before selecting a design.

## Scenario 3: Building an event-driven application platform

Imagine an organisation operating several applications that need to react to changes in shared business data.

For example, when a document is uploaded, multiple processes may need to run:

- Generate a thumbnail.
- Extract metadata.
- Perform security scanning.
- Update a search index.
- Notify interested applications.

The applications should not need direct knowledge of one another.

**Recommended architecture:**

- Azure Storage provides the document repository.
- Event Grid distributes storage events.
- Azure Functions handles individual processing activities.
- Service Bus is introduced where consumers require durable work queues, message sessions or more advanced broker capabilities.
- API Management exposes any required external APIs.

```mermaid
flowchart TD
    Upload[Document Upload]
    Storage[Azure Blob Storage]
    EG[Azure Event Grid]
    Thumb[Thumbnail Function]
    Metadata[Metadata Function]
    Scan[Security Scanner]
    Search[Search Index Processor]
    SB[Service Bus]

    Upload --> Storage
    Storage --> EG
    EG --> Thumb
    EG --> Metadata
    EG --> Scan
    EG --> SB
    SB --> Search
```

**Why this approach?**

Event Grid provides event distribution without requiring the storage platform to know about every downstream consumer.

Each subscriber can respond independently.

If a particular consumer needs stronger messaging capabilities, such as competing consumers, sessions or broker-managed dead-letter handling, Service Bus can be introduced for that part of the architecture.

This distinction is important: Event Grid and Service Bus are complementary services, not interchangeable messaging products.

## Making the architectural decision

The following table provides a useful starting point when evaluating the services.

| Requirement                             | Preferred service    |
| --------------------------------------- | -------------------- |
| Custom application logic and processing | Azure Functions      |
| Multi-step workflow orchestration       | Azure Logic Apps     |
| Reliable asynchronous messaging         | Azure Service Bus    |
| Event distribution and notification     | Azure Event Grid     |
| API exposure, security and governance   | Azure API Management |

These are starting points, not rigid rules. Real-world architectures frequently combine multiple services.

There are also several additional considerations that should influence the decision.

### Operational complexity

Every additional service introduces operational overhead.

Consider whether the team has the skills and tooling to monitor, troubleshoot and maintain the proposed architecture.

A simple integration does not necessarily need five different Azure services.

### Reliability and delivery guarantees

Understand the delivery model of each service.

For example:

- Service Bus provides brokered messaging with message settlement and dead-lettering.
- Event Grid provides event delivery with retries and configurable dead-lettering.
- Logic Apps provides workflow execution and retry policies.
- Functions provides execution and processing, with reliability characteristics influenced by its trigger and hosting configuration.

Do not assume that retries automatically make an integration reliable. Idempotency, error handling, observability and recovery procedures are equally important.

### Security and networking

Consider how each component authenticates and communicates.

Managed identities should be preferred where supported, avoiding unnecessary credentials and connection strings.

Private networking requirements may also influence the choice of hosting plan and service configuration.

### Cost and scaling

The pricing models differ considerably.

Consumption-based execution, connector operations, message operations, API capacity and dedicated hosting all have different cost characteristics.

Model the expected workload, including peak throughput, message sizes, execution duration and failure scenarios.

Avoid selecting a service purely because its initial cost appears lower.

## Conclusion

Selecting the right Azure integration service is fundamentally an architectural decision, not a product preference.

Azure Functions, Logic Apps, Service Bus, Event Grid and API Management each provide different capabilities. Understanding those capabilities helps create solutions that are easier to operate, more resilient and better aligned with business requirements.

My general recommendation is to start with the integration pattern:

- Are you exposing an API?
- Are you orchestrating a workflow?
- Are you processing application logic?
- Are you distributing events?
- Do you need reliable asynchronous messaging?

Once you understand the requirement, the technology choice becomes considerably clearer.

The strongest Azure integration architectures are rarely built around a single service. They use the right services, with clearly defined responsibilities, to deliver a cohesive solution.

---

## Further reading

- [Azure Integration Services](https://learn.microsoft.com/azure/integration-services/overview?wt.mc_id=AZ-MVP-5004020)
- [Azure Functions documentation](https://learn.microsoft.com/azure/azure-functions/?wt.mc_id=AZ-MVP-5004020)
- [Azure Logic Apps documentation](https://learn.microsoft.com/azure/logic-apps/?wt.mc_id=AZ-MVP-5004020)
- [Azure Service Bus documentation](https://learn.microsoft.com/azure/service-bus-messaging/?wt.mc_id=AZ-MVP-5004020)
- [Azure Event Grid documentation](https://learn.microsoft.com/azure/event-grid/?wt.mc_id=AZ-MVP-5004020)
- [Azure API Management documentation](https://learn.microsoft.com/azure/api-management/?wt.mc_id=AZ-MVP-5004020)
