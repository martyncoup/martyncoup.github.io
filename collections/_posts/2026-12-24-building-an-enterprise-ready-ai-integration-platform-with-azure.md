---
layout: post
    title: "Managing AI Agent Consumption: Observability, Rate Limits and Cost Control"
date: 2026-12-24 07:00:00.000000000 +00:00
description: "Bring together .NET, REST APIs, MCP, Azure API Management and Azure API Center to build a secure, governed and observable enterprise AI integration platform."
layout: post
authors: ["Martyn Coupland"]
categories: ["AI and Intelligent Applications", "Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1725258080098-727051947997?q=80&w=640"
image: "https://images.unsplash.com/photo-1725258080098-727051947997?q=80&w=1600"
---

---

title: "Building an Enterprise-Ready AI Integration Platform with Azure"
date: 2026-12-24
description: "Bring together .NET, REST APIs, MCP, Azure API Management and Azure API Center to build a secure, governed and observable enterprise AI integration platform."
categories:

- Azure Integration
- Architecture
- API Management
  tags:
- Azure
- .NET
- MCP
- Azure API Management
- Azure API Center
- AI Architecture
- Enterprise Integration

---

# Building an Enterprise-Ready AI Integration Platform with Azure

Over the last 24 days, I've explored different aspects of modern .NET development and Azure integration.

We've covered API design, integration patterns, AI readiness, the Model Context Protocol (MCP), API Management and API Center.

For the final post in this Advent series, I want to bring those ideas together.

The challenge for enterprise organisations isn't simply building an AI agent or exposing an API through MCP.

It's establishing an integration platform that allows AI applications to interact with business capabilities securely, consistently and with appropriate governance.

## Start with the existing integration estate

Most organisations already have a substantial integration estate.

This might include:

- REST APIs.
- Azure Functions.
- Event-driven integrations.
- Legacy applications.
- Data platforms.
- Third-party services.
- Business-critical line-of-business systems.

The first mistake would be to assume that adopting AI means replacing these existing investments.

Instead, I would approach AI integration as an extension of the existing architecture.

Existing applications continue to expose business capabilities through appropriate interfaces. MCP provides an additional way for AI applications to discover and invoke selected capabilities.

## A reference architecture

The following architecture illustrates how the different Azure capabilities can work together.

```mermaid
flowchart TB
    subgraph Consumers["AI Consumers"]
        Agent[AI Agents]
        Apps[AI Applications]
        Developers[Developers]
    end

    subgraph Discovery["Discovery and Governance"]
        Center[Azure API Center]
        Portal[API Center Portal]
    end

    subgraph Gateway["API and MCP Gateway"]
        APIM[Azure API Management]
        Policies[Identity, Policies and Rate Limits]
    end

    subgraph Integration["Integration Services"]
        MCP[MCP Servers - .NET]
        REST[REST APIs]
        Functions[Azure Functions]
        Events[Event-Driven Integration]
    end

    subgraph Enterprise["Enterprise Systems"]
        CRM[CRM]
        ERP[ERP]
        Data[(Data Platforms)]
        External[External Services]
    end

    Agent --> APIM
    Apps --> APIM
    Developers --> Portal
    Portal --> Center

    Center -. Inventory and Discovery .-> APIM
    APIM --> Policies
    Policies --> MCP
    Policies --> REST
    Policies --> Functions
    MCP --> REST
    REST --> CRM
    REST --> ERP
    Functions --> Events
    Events --> Data
    REST --> External
```

This architecture deliberately separates several responsibilities.

**Azure API Center**

Provides the inventory and discovery layer for APIs and MCP servers.

**Azure API Management**

Provides the gateway layer for API and MCP traffic, including authentication, policies, rate limiting and monitoring.

**.NET and Azure integration services**

Provide the implementation of business capabilities, whether through existing APIs, custom MCP servers, Azure Functions or event-driven integrations.

**Enterprise systems**

Remain the systems of record for business data and operations.

The separation makes it possible to evolve individual components without coupling the entire platform to a particular AI application or model provider.

## The role of .NET

.NET provides a strong foundation for implementing the application and integration layer.

The MCP C# SDK makes it possible to expose existing business capabilities as MCP tools.

However, I would avoid putting business logic directly into MCP tool implementations.

Instead, use a layered application architecture:

```mermaid
flowchart TD
    MCP[MCP Tool Adapter]
    REST[REST API Controller]
    Application[Application Services]
    Domain[Domain Logic]
    Infrastructure[Infrastructure]
    Database[(Database)]
    External[External APIs]

    MCP --> Application
    REST --> Application
    Application --> Domain
    Application --> Infrastructure
    Infrastructure --> Database
    Infrastructure --> External
```

Both REST APIs and MCP tools can reuse the same application services.

This is an important design decision because it prevents business rules from becoming duplicated across different integration interfaces.

It also makes testing and maintaining the underlying capabilities considerably easier.

## Security must be designed into the platform

A production AI integration platform needs a consistent security model.

I would establish a number of principles:

1. **Identity first:** Use Microsoft Entra ID and appropriate OAuth-based authentication flows.
2. **Least privilege:** Give agents and applications only the permissions they require.
3. **Business authorisation:** Enforce access rules within the application, not through tool descriptions.
4. **Centralised governance:** Use API Management policies to apply consistent gateway controls.
5. **Auditing:** Capture who invoked which capabilities and whether the operation succeeded.
6. **Human oversight:** Introduce approval mechanisms for sensitive or irreversible business operations.

Importantly, a gateway doesn't replace application-level security.

An authenticated request should still be subject to the authorisation rules of the underlying business application.

## Governance and discoverability

As the platform grows, it becomes increasingly important to know what capabilities are available.

Azure API Center provides a central inventory where teams can register APIs and MCP servers.

I would use this to establish a consistent lifecycle for integration assets.

For example:

| Lifecycle stage | Expected activity                            |
| --------------- | -------------------------------------------- |
| Design          | Define the business capability and contract  |
| Development     | Implement the API or MCP server              |
| Validation      | Test functionality, security and performance |
| Publication     | Register the asset in API Center             |
| Deployment      | Deploy through the appropriate environment   |
| Operation       | Monitor traffic, failures and consumption    |
| Retirement      | Deprecate and remove obsolete capabilities   |

This helps move API and MCP governance away from individual teams maintaining disconnected documentation.

## Observability and operational management

The platform also needs to provide visibility across the entire integration chain.

I would combine:

- Azure API Management gateway diagnostics.
- Azure Monitor.
- Application Insights.
- .NET application telemetry.
- Model provider usage metrics.
- Business-level operational metrics.

For AI workloads, monitoring should go beyond request counts.

You need to understand how many tool invocations are occurring, how long agent interactions take, how much model consumption is involved and whether the business outcome justifies the cost.

This is where traditional cloud operations and FinOps practices become increasingly important.

## Avoid building an AI integration silo

One of the biggest risks with enterprise AI adoption is creating another disconnected technology estate.

Individual teams build agents, expose their own tools and connect directly to business systems.

Initially, this might accelerate experimentation. Over time, it creates duplication, inconsistent security and limited visibility.

A shared integration platform provides a better foundation.

It doesn't mean every AI workload must use exactly the same implementation or deployment model.

It means there should be consistent principles around identity, contracts, governance, observability and operational responsibility.

## Bringing everything together

The combination of .NET, Azure API Management, Azure API Center and MCP provides a useful foundation for organisations looking to make their existing business capabilities accessible to AI applications.

The important thing is to recognise that these technologies solve different problems:

- .NET provides the application and integration implementation.
- REST APIs provide established application-to-application contracts.
- MCP provides a standardised interface for AI applications to discover and invoke capabilities.
- Azure API Management provides runtime gateway governance.
- Azure API Center provides inventory and discovery.
- Microsoft Entra ID provides identity and access management.
- Azure Monitor and Application Insights provide operational visibility.

Together, they allow organisations to build on their existing integration investments while introducing AI capabilities in a controlled and scalable way.

## Final thoughts: 24 days of .NET and Azure integration

That's the final post in this Advent series.

Over the last 24 days, I've explored a range of subjects across .NET development, Azure integration, API management and AI readiness.

One theme has remained consistent throughout: good architecture is about more than selecting the right technology.

It's about creating reusable capabilities, establishing clear boundaries, managing complexity and ensuring that technology delivers genuine business value.

AI doesn't change those fundamentals. If anything, it makes them more important.

As organisations move towards agent-based applications, the quality of their underlying integration architecture will become a significant factor in how successfully they adopt the technology.

Thanks for following along throughout the series, and I hope you've found some useful ideas to take into your own projects.

However you celebrate this time of the year, I wish you joy, peace and a Merry Christmas!

---

## Further reading

- [Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/?wt.mc_id=AZ-MVP-5004020)
- [Azure API Center](https://learn.microsoft.com/en-us/azure/api-center/?wt.mc_id=AZ-MVP-5004020)
- [.NET AI documentation](https://learn.microsoft.com/en-us/dotnet/ai/?wt.mc_id=AZ-MVP-5004020)
- [MCP server overview in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/mcp-server-overview?wt.mc_id=AZ-MVP-5004020)
