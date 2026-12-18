---
layout: post
title: "Azure API Center: Creating an Enterprise MCP Server Registry"
date: 2026-12-21 07:00:00.000000000 +00:00
description: "Learn how Azure API Center can provide a central inventory and discovery experience for MCP servers across an enterprise."
layout: post
authors: ["Martyn Coupland"]
categories: ["AI and Intelligent Applications", "Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1659782229445-19a69f10f6d8?q=80&w=640"
image: "https://images.unsplash.com/photo-1659782229445-19a69f10f6d8?q=80&w=1600"
---

# Azure API Center: Creating an Enterprise MCP Server Registry

As organisations start adopting Model Context Protocol (MCP), another challenge quickly emerges: discovery.

Building an MCP server is relatively straightforward. Building ten, fifty or several hundred across different teams, platforms and environments introduces a different problem.

How do developers know which MCP servers exist?

How do they know which ones are approved for use, who owns them, what capabilities they expose and whether they are suitable for production?

This is where Azure API Center becomes particularly useful.

## From API inventory to MCP discovery

Azure API Center provides a centralised inventory for managing and discovering APIs across an organisation.

It supports more than traditional REST APIs. Organisations can also register MCP servers, including remote and locally installed servers.

This provides a consistent place to maintain information about the integration capabilities available across the enterprise.

For MCP servers, useful metadata includes:

- Name and description.
- Business use cases.
- Runtime endpoint or package information.
- Version and lifecycle.
- Environment and deployment information.
- Repository and documentation references.
- Ownership and governance information.

This information becomes increasingly important as AI adoption moves beyond individual development teams.

## Registering an MCP server

Registering an MCP server is straightforward.

In the Azure portal:

1. Open your Azure API Center instance.
2. Navigate to **Inventory > Assets**.
3. Select **Register an asset > MCP server**.
4. Provide the server title, summary and description.
5. Configure the remote endpoint or package information.
6. Associate the appropriate environment.
7. Define the version and lifecycle.
8. Add repository and documentation references where appropriate.
9. Register the asset.

For remote MCP servers, API Center allows you to associate runtime URLs with environments.

This is particularly useful when the same server is deployed across development, test and production environments.

## Understanding the architecture

API Center and API Management serve different purposes.

API Management provides the runtime gateway and governance capabilities.

API Center provides the inventory and discovery experience.

```mermaid
flowchart TD
    Developers[Developers and AI Teams]
    Portal[API Center Portal]
    Registry[Azure API Center]
    APIM[Azure API Management]
    MCP1[MCP Server - Orders]
    MCP2[MCP Server - Customers]
    MCP3[MCP Server - External]

    Developers --> Portal
    Portal --> Registry
    Registry -. Discovery and Metadata .-> APIM
    APIM --> MCP1
    APIM --> MCP2
    Registry --> MCP3
```

The diagram illustrates the separation of responsibilities. API Center maintains the inventory, while API Management provides runtime capabilities for the MCP servers it manages.

Not every MCP server needs to run through API Management. API Center can also inventory servers hosted elsewhere.

## Discovering MCP servers

One of the more interesting capabilities is the API Center MCP registry endpoint.

This provides a standardised discovery mechanism that MCP-compatible clients can use to discover registered servers.

The endpoint follows this general pattern:

```text
https://<api-center-name>.data.<region>.azure-apicenter.ms/workspaces/default/v0.1/servers
```

The registry exposes discovery metadata, including server names, endpoints and transport information.

API Center also provides a portal experience where developers can browse registered MCP servers, review their tool information and test supported tools.

This creates an opportunity to establish an internal catalogue of approved AI capabilities.

## Governance beyond discovery

An inventory is only valuable if it is maintained.

I would recommend establishing some basic governance expectations for every registered MCP server:

| Area          | Expected information                       |
| ------------- | ------------------------------------------ |
| Ownership     | Responsible team or service owner          |
| Purpose       | Business capability and intended use       |
| Versioning    | Current version and lifecycle              |
| Security      | Authentication and access requirements     |
| Environment   | Development, test and production endpoints |
| Documentation | Usage guidance and technical contract      |
| Support       | Operational contact and escalation route   |

This helps prevent MCP becoming another form of shadow integration, where teams independently expose capabilities without central visibility.

## Synchronising your inventory

For organisations already using Azure API Management, API Center can synchronise API assets from API Management.

This helps reduce the administrative overhead of maintaining duplicate inventories.

Git-based synchronisation can also help keep API assets managed through source control aligned with the central inventory.

The objective should be to make the inventory part of the delivery lifecycle rather than another manual documentation exercise.

## Final thoughts

MCP increases the number of ways AI applications can interact with enterprise systems.

Without discovery and governance, that can quickly become difficult to manage.

Azure API Center provides an important part of the solution by creating a centralised inventory of MCP servers and making those capabilities discoverable.

Combined with Azure API Management, it provides a useful foundation for managing both the runtime and lifecycle of enterprise MCP integrations.

**Next up:** We'll explore the security considerations involved in exposing MCP servers and making business capabilities available to AI agents.

---

## Further reading

- [Register and discover MCP servers in Azure API Center](https://learn.microsoft.com/en-us/azure/api-center/register-discover-mcp-server?wt.mc_id=AZ-MVP-5004020)
- [Azure API Center overview](https://learn.microsoft.com/en-us/azure/api-center/overview?wt.mc_id=AZ-MVP-5004020)
