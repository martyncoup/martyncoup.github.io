---
layout: post
title: "Understanding MCP: Why APIs Alone Aren't Enough for AI Agents"
date: 2026-12-19 07:00:00.000000000 +00:00
description: "Explore the Model Context Protocol (MCP), how it connects AI agents to enterprise capabilities, and why it represents an important evolution in API integration."
layout: post
authors: ["Martyn Coupland"]
categories: ["AI and Intelligent Applications"]
thumbnail: "https://images.unsplash.com/photo-1758691736804-4e88c52ad58b?q=80&w=640"
image: "https://images.unsplash.com/photo-1758691736804-4e88c52ad58b?q=80&w=1600"
---

# Understanding MCP: Why APIs Alone Aren't Enough for AI Agents

APIs have been the foundation of modern software integration for decades. They provide predictable contracts, structured requests and responses, and well-defined ways for applications to communicate.

However, the emergence of AI agents introduces a slightly different integration challenge.

An API is designed around a known contract. A developer understands which endpoint to call, what parameters to provide and how to interpret the response.

An AI agent needs something more discoverable. It needs to understand what capabilities are available, what those capabilities do, and how to invoke them appropriately.

This is where the **Model Context Protocol (MCP)** becomes interesting.

## What is MCP?

MCP is an open protocol that standardises how AI applications connect to external tools, services and data sources.

Rather than building bespoke integrations for every AI application, MCP provides a common client-server architecture.

At a high level, there are three components:

- **MCP Host:** The AI application, such as an IDE or agent-based application.
- **MCP Client:** The component responsible for communicating with an MCP server.
- **MCP Server:** Exposes capabilities such as tools, resources and prompts.

An MCP server can sit in front of an existing API, database or business application.

The important distinction is that MCP doesn't replace the underlying API. It provides a standardised way for AI applications to discover and interact with capabilities.

## How does this differ from traditional APIs?

Consider a typical order management API.

A traditional application might call:

`GET /api/orders/12345`

The application already knows the endpoint, authentication requirements and response structure.

An AI agent needs to discover an available capability, understand its purpose and determine whether it is appropriate for the task.

An MCP server can expose a tool such as:

`get_order_status`

With a description and an input schema explaining the required order identifier, the agent can discover and invoke that capability through the MCP protocol.

This introduces a more dynamic integration model.

## Building MCP servers with .NET

The official MCP C# SDK makes it possible to build MCP servers directly within the .NET ecosystem.

Start by adding the SDK:

```bash
dotnet add package ModelContextProtocol
```

A tool can be implemented using the SDK's tool attributes:

```csharp
using ModelContextProtocol.Server;
using System.ComponentModel;

[McpServerToolType]
public class OrderTools
{
    [McpServerTool]
    [Description("Retrieves the status of an order.")]
    public static async Task<string> GetOrderStatus(
        [Description("The order reference")]
        string orderReference)
    {
        // Call the underlying application service.
        // Return the order status.

        return $"Order {orderReference} is being processed.";
    }
}
```

This illustrates the core concept: existing business capabilities can be exposed as discoverable tools.

In a production implementation, the tool should delegate to an application service rather than contain business logic itself.

That allows the same business functionality to be reused by REST APIs, background processes and MCP clients.

## MCP is not a replacement for APIs

It is tempting to think of MCP as the next generation of APIs. I think that misses the point.

APIs remain essential for application-to-application integration, transactional operations and stable contracts.

MCP provides an additional integration layer that makes those capabilities accessible to AI applications.

A useful architecture might look like this:

```mermaid
flowchart LR
    Agent[AI Agent]
    Client[MCP Client]
    MCP[MCP Server]
    API[Business API]
    Data[(Business Data)]

    Agent --> Client
    Client <--> MCP
    MCP --> API
    API --> Data
```

The agent doesn't need to understand the underlying API implementation. It interacts with a capability exposed through MCP.

## Where does Azure fit?

Microsoft Azure provides several capabilities that help organisations adopt MCP without creating an uncontrolled collection of AI integrations.

- **Azure API Management:** Expose REST APIs as MCP tools and govern existing MCP servers.
- **Azure API Center:** Maintain an inventory of MCP servers and make them discoverable.
- **Microsoft Entra ID:** Provide identity and access management.
- **Azure Monitor and Application Insights:** Support operational visibility.

These capabilities become particularly important as the number of agents and MCP servers grows.

## Final thoughts

MCP is an important development in the integration landscape because it provides a common way for AI applications to interact with business capabilities.

It doesn't remove the need for good API design, application architecture or security. In fact, those things become even more important when AI agents are able to invoke business operations.

The opportunity is to build on existing integration investments rather than create entirely separate systems for AI.

**Next up:** We'll look at how Azure API Management can expose existing REST APIs as MCP tools without having to build a separate MCP server for every integration.

---

## Further reading

- [Get started with .NET and MCP](https://learn.microsoft.com/en-us/dotnet/ai/get-started-mcp?wt.mc_id=AZ-MVP-5004020)
- [MCP server overview in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/mcp-server-overview?wt.mc_id=AZ-MVP-5004020)
