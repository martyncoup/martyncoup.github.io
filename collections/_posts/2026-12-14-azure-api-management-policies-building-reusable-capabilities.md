---
layout: post
title: "Azure API Management Policies: Building Reusable API Capabilities"
date: 2026-12-14 07:00:00.000000000 +00:00
description: "Learn how Azure API Management policies provide reusable capabilities for securing, transforming and controlling API traffic without changing backend services."
layout: post
authors: ["Martyn Coupland"]
categories: ["API Management and Integration"]
thumbnail: "https://images.unsplash.com/photo-1604187351574-c75ca79f5807?q=80&w=640"
image: "https://images.unsplash.com/photo-1604187351574-c75ca79f5807?q=80&w=1600"
---

# Azure API Management Policies: Building Reusable API Capabilities

One of the most powerful features of Azure API Management is its policy engine.

Policies allow API publishers to change how requests and responses are handled without modifying the underlying backend application.

This is particularly useful when implementing cross-cutting requirements such as authentication, throttling, caching and request transformation.

Rather than duplicating this functionality across multiple APIs, policies provide a consistent mechanism for enforcing it at the gateway.

## Understanding the policy pipeline

APIM policies are defined using XML and execute within four principal sections:

- `inbound`: Processes incoming requests before they reach the backend.
- `backend`: Controls interaction with the backend service.
- `outbound`: Processes responses before returning them to the consumer.
- `on-error`: Handles errors encountered during policy execution.

A simplified policy document looks like this:

```xml
<policies>
    <inbound>
        <base />
    </inbound>

    <backend>
        <base />
    </backend>

    <outbound>
        <base />
    </outbound>

    <on-error>
        <base />
    </on-error>
</policies>
```

The `<base />` element is important when policies are inherited from a broader scope.

APIM supports policies at global, workspace, product, API and operation scopes, with availability and inheritance depending on the policy and service configuration.

This makes it possible to establish common behaviours while allowing individual APIs to override or extend them.

## Example 1: Rate limiting

Consider an API that needs protection against excessive requests from individual consumers.

The `rate-limit-by-key` policy allows requests to be limited using a key derived from the request context.

For example:

```xml
<policies>
    <inbound>
        <base />

        <rate-limit-by-key
            calls="100"
            renewal-period="60"
            counter-key="@(context.Subscription?.Id ?? context.Request.IpAddress)" />
    </inbound>

    <backend>
        <base />
    </backend>

    <outbound>
        <base />
    </outbound>

    <on-error>
        <base />
    </on-error>
</policies>
```

This example applies a limit of 100 calls per 60-second renewal period, using the subscription ID where available and the client IP address otherwise.

The key selection is important. Rate limiting by subscription is generally more useful when consumers have individual subscriptions.

For anonymous access, IP-based limiting may be appropriate, although shared corporate networks and proxies can affect how clients are grouped.

## Example 2: Validate JWT tokens

Authentication is another common requirement.

The `validate-jwt` policy can validate access tokens before requests reach the backend.

For an API protected by Microsoft Entra ID, an example might look like this:

```xml
<validate-jwt
    header-name="Authorization"
    require-scheme="Bearer"
    failed-validation-httpcode="401"
    failed-validation-error-message="Unauthorised"
    output-token-variable-name="jwt">

    <openid-config
        url="https://login.microsoftonline.com/{tenant-id}/v2.0/.well-known/openid-configuration" />

    <audiences>
        <audience>api://your-api-application-id</audience>
    </audiences>
</validate-jwt>
```

The policy uses the OpenID Connect metadata endpoint to obtain the signing information required to validate the token.

The audience must match the identifier expected by the API.

For production deployments, also consider issuer validation, required claims, scopes or application roles, and the distinction between delegated and application permissions.

## Example 3: Transforming requests

Policies can also modify requests before they reach a backend.

For example, a backend might require an additional header containing an environment identifier.

```xml
<set-header
    name="X-Environment"
    exists-action="override">
    <value>production</value>
</set-header>
```

This can be useful when integrating existing services that expect particular headers or metadata.

It is important, however, not to use policies to compensate indefinitely for poorly designed backend contracts.

## Policy expressions and C#

Another useful capability is the ability to use C# expressions within policies.

For example:

```xml
<set-header name="X-Correlation-Id" exists-action="override">
    <value>@(context.RequestId)</value>
</set-header>
```

Policy expressions provide access to the APIM context and an allowed subset of .NET Framework types.

They are not equivalent to running arbitrary .NET application code.

Keep expressions relatively simple and avoid implementing complex business logic inside the gateway.

## Designing reusable policies

When designing an enterprise API platform, I recommend thinking about policies in layers.

| Scope     | Typical responsibility                |
| --------- | ------------------------------------- |
| Global    | Platform-wide standards               |
| Workspace | Team or domain-specific standards     |
| Product   | Consumer or product-specific controls |
| API       | API-specific security and behaviour   |
| Operation | Individual operation requirements     |

A practical approach is to establish common policies for security, correlation, rate limiting and diagnostics, then introduce API-specific behaviour only where required.

Remember that policy inheritance and execution order matter. The `<base />` element determines where inherited policies are included in the effective policy document.

## Final thoughts

APIM policies are one of the main reasons to adopt API Management as an enterprise platform.

They allow organisations to establish reusable controls without requiring every backend team to implement the same infrastructure concerns.

The key is to maintain a clear separation between platform responsibilities and application responsibilities.

Use policies for cross-cutting API concerns. Keep business logic in your services.

---

## Further reading

- [Policies in Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/api-management-howto-policies?wt.mc_id=AZ-MVP-5004020)
- [API Management policy reference](https://learn.microsoft.com/en-us/azure/api-management/api-management-policies?wt.mc_id=AZ-MVP-5004020)
- [Policy expressions](https://learn.microsoft.com/en-us/azure/api-management/api-management-policy-expressions?wt.mc_id=AZ-MVP-5004020)
