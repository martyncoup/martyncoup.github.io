---
layout: post
title: "Securing MCP Servers: Authentication, Authorisation and Governance"
date: 2026-12-22 07:00:00.000000000 +00:00
description: "Explore the security considerations for enterprise MCP servers, including identity, authentication, authorisation and Azure API Management governance."
layout: post
authors: ["Martyn Coupland"]
categories: ["AI and Intelligent Applications", "Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1659782229445-19a69f10f6d8?q=80&w=640"
image: "https://images.unsplash.com/photo-1659782229445-19a69f10f6d8?q=80&w=1600"
---

# Securing MCP Servers: Authentication, Authorisation and Governance

Making enterprise capabilities available to AI agents introduces a significant security consideration.

An AI agent might be able to retrieve customer information, inspect financial records, create orders or invoke business operations.

These are not simply technical integrations. They are access pathways into enterprise systems.

As MCP adoption grows, security needs to be considered from the beginning rather than added once an implementation is already in production.

## Understanding the security boundaries

An MCP integration introduces several distinct security boundaries.

Consider an architecture where an AI agent communicates with an MCP server hosted behind Azure API Management.

There are at least two important connections:

1. The MCP client authenticates to the MCP server.
2. The MCP server or gateway authenticates to its backend services.

```mermaid
flowchart LR
    Agent[AI Agent]
    Client[MCP Client]
    APIM[Azure API Management]
    Backend[Business API]
    Identity[Microsoft Entra ID]

    Agent --> Client
    Client -->|Authenticated MCP Request| APIM
    Client -.->|Obtain Token| Identity
    APIM -->|Validate Identity| Identity
    APIM -->|Backend Authentication| Backend
```

The important point is that authenticating the client does not automatically authorise every operation it might invoke.

Authentication establishes identity.

Authorisation determines what that identity is allowed to do.

## Microsoft Entra ID and OAuth

Microsoft Entra ID provides identity capabilities that can be used to secure access to MCP servers.

For remote MCP servers, OAuth-based authentication provides a standard mechanism for obtaining and presenting access tokens.

A typical implementation involves:

1. Registering the relevant applications in Microsoft Entra ID.
2. Defining the required API permissions and access model.
3. Obtaining an access token for the intended resource.
4. Presenting the token when connecting to the MCP server.
5. Validating the token and enforcing the appropriate permissions.

Azure API Management supports JWT validation policies that can be used to validate incoming tokens.

For example, the `validate-jwt` policy can validate the token issuer, audience and other configured claims.

However, token validation alone is not a complete authorisation strategy.

Your application must still determine whether the authenticated identity is allowed to perform the requested business operation.

## Applying governance through API Management

Azure API Management provides a central point for applying security controls to MCP servers.

Some of the important capabilities include:

| Control                | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| JWT validation         | Validate the identity presented by the client |
| Rate limiting          | Restrict request frequency                    |
| Quotas                 | Enforce usage limits                          |
| IP filtering           | Restrict access by network location           |
| Subscription controls  | Manage access through API products            |
| Backend authentication | Secure communication with downstream services |

These controls can help establish consistent security policies across different MCP servers.

For example, a read-only reporting tool may have a different usage profile from an MCP tool that creates or modifies business records.

Designing MCP servers around business capabilities and their associated risk makes governance easier.

## Don't confuse agent identity with user identity

One particularly important consideration is delegated access.

An agent may be acting on behalf of a user, operating under its own application identity, or using a combination of both.

These scenarios have different security implications.

For example, consider an AI assistant that retrieves customer information.

Should it have access to every customer record because its application identity has broad permissions?

Or should it only be able to access information the requesting user is authorised to see?

The answer depends on the business scenario, but the access model must be explicit.

Avoid automatically granting broad application permissions simply because they make integration easier.

Where delegated access is required, design the identity flow and downstream authorisation model accordingly.

## Tool descriptions are not security controls

MCP tools include descriptions that help AI agents understand their capabilities.

These descriptions are useful, but they must never be treated as a security boundary.

For example, describing a tool as:

"Only use this operation when the user has confirmed the cancellation."

does not technically enforce that requirement.

The underlying service must enforce the business rule.

For sensitive operations, consider:

- Explicit user confirmation.
- Business-level authorisation checks.
- Idempotency controls.
- Audit records.
- Approval workflows.
- Separation between read and write capabilities.

The agent should not be the final authority for whether an operation is permitted.

## Monitoring and auditing

Security doesn't stop once authentication is configured.

You need to understand which identities are accessing which capabilities and when.

At a minimum, consider capturing:

- Calling identity.
- MCP server and tool name.
- Request timestamp.
- Outcome and failure reason.
- Correlation identifiers.
- Relevant authorisation decisions.

Be careful not to log access tokens, secrets or unnecessary personal and business data.

Azure Monitor and Application Insights can provide useful operational telemetry when integrated with API Management.

## Final thoughts

MCP provides a standardised way for AI agents to interact with enterprise capabilities, but it doesn't remove the security responsibilities associated with exposing those capabilities.

Identity, authorisation, least privilege and auditability remain fundamental.

My recommendation is to treat every MCP tool as an API operation with a potentially different risk profile.

Build the security model around the business capability being exposed, not simply the protocol being used.

**Next up:** We'll look at how to monitor AI agent consumption, manage usage limits and maintain control over operational costs.

---

## Further reading

- [MCP server security in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/secure-mcp-servers?wt.mc_id=AZ-MVP-5004020)
- [Validate JWT tokens using Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/validate-jwt-policy?wt.mc_id=AZ-MVP-5004020)
- [Microsoft Entra ID documentation](https://learn.microsoft.com/en-us/entra/identity/?wt.mc_id=AZ-MVP-5004020)
