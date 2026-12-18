---
layout: post
title: "Turning Existing REST APIs into MCP Tools with Azure API Management"
date: 2026-12-20 07:00:00.000000000 +00:00
description: "Discover how Azure API Management can expose existing REST API operations as MCP tools, enabling AI agents to reuse established enterprise capabilities."
layout: post
authors: ["Martyn Coupland"]
categories: ["AI and Intelligent Applications", "Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1675395594169-c6b14260e271?q=80&w=640"
image: "https://images.unsplash.com/photo-1675395594169-c6b14260e271?q=80&w=1600"
---

# Turning Existing REST APIs into MCP Tools with Azure API Management

One of the challenges organisations face when adopting AI agents is connecting them to existing business systems.

Most enterprises already have a significant investment in APIs. These APIs expose customer information, orders, products, finance operations and other business capabilities.

Building a completely new MCP server for every existing API would introduce unnecessary duplication and another layer of software to maintain.

Fortunately, Azure API Management provides a way to expose managed REST APIs as MCP servers.

## Reusing existing API investments

Azure API Management can expose selected operations from an existing REST API as tools through the Model Context Protocol.

This means an organisation can take an existing API, select the operations that should be available to AI agents and expose them through an MCP endpoint.

The underlying API remains in place.

The architecture looks something like this:

```mermaid
flowchart TD
    Agent[AI Agent]
    MCP[MCP Client]
    APIM[Azure API Management]
    API[Existing REST API]
    Backend[Business Application]

    Agent --> MCP
    MCP <-->|MCP Protocol| APIM
    APIM -->|REST/HTTP| API
    API --> Backend
```

API Management acts as the gateway between the AI application and the existing business capabilities.

## Creating an MCP server

The process starts with an API already managed by Azure API Management.

In the Azure portal:

1. Open your API Management instance.
2. Navigate to **APIs > MCP Servers**.
3. Select **Create MCP server**.
4. Choose **Expose an API as an MCP server**.
5. Select the API or API version to expose.
6. Choose the operations that should become MCP tools.
7. Configure the MCP server name and description.
8. Optionally associate the server with an API Management product.
9. Create the MCP server.

API Management creates an MCP endpoint and exposes the selected API operations as tools.

You can subsequently manage the operations exposed through the server.

## Be selective about the operations you expose

Just because an API operation exists doesn't mean it should automatically become an AI tool.

Consider an order management API with the following operations:

| API operation          | MCP tool suitability                          |
| ---------------------- | --------------------------------------------- |
| Get order details      | High                                          |
| Get order status       | High                                          |
| Search customer orders | High                                          |
| Cancel an order        | Requires additional controls                  |
| Delete an order        | Usually inappropriate without strict approval |

The distinction is important.

AI agents can make mistakes, and a tool that performs a destructive or irreversible operation needs stronger safeguards than one that retrieves information.

Think about the business capability, not just the HTTP method.

## Applying API Management policies

One of the biggest advantages of this approach is that API Management policies can be applied to MCP servers.

This provides a central place to implement controls such as:

- JWT validation.
- Rate limiting.
- Quota enforcement.
- IP filtering.
- Caching where appropriate.
- Request and response monitoring.

For example, a server exposing customer information might require an authenticated identity, while a read-only product catalogue might have a different access policy.

The exact policy design should reflect the sensitivity and risk of the underlying business operations.

An important implementation detail is that policies configured for an MCP server currently apply across its exposed tools. Design the server boundaries accordingly, particularly where different operations require different security controls.

## Important considerations

There are some limitations worth understanding before adopting this approach.

Azure API Management's REST-to-MCP capability currently exposes API operations as MCP tools. It doesn't automatically expose MCP resources or prompts through this model.

You should also review the supported API Management service tiers and current feature limitations before designing your deployment.

Another consideration is API contract quality.

An API designed for application developers may not necessarily have descriptions and parameter definitions that make sense to an AI agent.

Clear operation names, meaningful descriptions and well-defined schemas make a significant difference to tool discovery and selection.

## When should you use this approach?

This approach is particularly useful when:

- You already have a mature API Management platform.
- Your business capabilities are already exposed through REST APIs.
- You want to enable AI agents without duplicating application logic.
- You need centralised governance and monitoring.
- You want to introduce MCP incrementally.

It provides a practical bridge between traditional API-led integration and agent-based architectures.

## Final thoughts

The real value of exposing REST APIs as MCP tools isn't simply supporting another protocol.

It's about making existing enterprise capabilities available to AI applications while retaining the governance and operational controls that organisations already depend on.

Azure API Management makes this transition considerably more straightforward.

**Next up:** We'll look at how Azure API Center can provide an enterprise-wide inventory and discovery mechanism for MCP servers.

---

## Further reading

- [Expose a REST API as an MCP server in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/export-rest-mcp-server?wt.mc_id=AZ-MVP-5004020)
- [MCP server overview in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/mcp-server-overview?wt.mc_id=AZ-MVP-5004020)
