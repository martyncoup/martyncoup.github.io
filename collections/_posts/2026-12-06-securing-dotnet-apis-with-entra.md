---
layout: post
title: "Securing .NET APIs with Entra ID"
date: 2026-12-06 07:00:00.000000000 +00:00
description: "Learn how to secure ASP.NET Core APIs using Microsoft Entra ID, Microsoft.Identity.Web, OAuth 2.0 access tokens, scopes and application roles."
layout: post
authors: ["Martyn Coupland"]
categories: [".NET Development", "Development"]
thumbnail: "https://images.unsplash.com/photo-1768839722988-91767bb82b10?q=80&w=640"
image: "https://images.unsplash.com/photo-1768839722988-91767bb82b10?q=80&w=1600"
---

# Securing .NET APIs with Microsoft Entra ID

An API that exposes business functionality also exposes business data. Authentication and authorisation are therefore fundamental parts of any production API, not something to bolt on once development is complete.

Microsoft Entra ID provides an identity platform for securing applications and APIs. Combined with `Microsoft.Identity.Web`, it gives ASP.NET Core developers a straightforward way to validate access tokens and enforce permissions without implementing token validation themselves.

In today's post, we'll protect an ASP.NET Core API using Microsoft Entra ID and explore how delegated permissions and application roles control access to individual operations.

## Understanding the authentication flow

Before looking at the implementation, it's worth understanding the responsibilities of each component.

A typical API authentication flow looks like this:

1. A client application authenticates with Microsoft Entra ID.
2. The client requests an access token for the API.
3. Microsoft Entra ID issues an access token containing identity and permission claims.
4. The client sends the token in the HTTP Authorization header.
5. ASP.NET Core validates the token.
6. The API checks whether the caller has permission to perform the requested operation.

The important distinction is that authentication establishes who or what is calling the API, while authorisation determines what that caller is permitted to do.

## 1. Register the API in Microsoft Entra ID

Start by creating an application registration in the Microsoft Entra admin centre.

Navigate to:

**Microsoft Entra ID → App registrations → New registration**

For this example, we'll create an API called `Orders API`.

Once registered, record the following values:

- Application (client) ID
- Directory (tenant) ID

Next, navigate to **Expose an API**.

Set the Application ID URI, typically:

`api://{application-client-id}`

Create a delegated permission scope:

| Setting         | Value            |
| --------------- | ---------------- |
| Scope name      | orders.read      |
| Who can consent | Admins and users |
| State           | Enabled          |

This exposes a permission that client applications can request when calling the API on behalf of an authenticated user.

For application-to-application communication, we'll also look at application roles later in this post.

## 2. Add Microsoft.Identity.Web

Microsoft provides the `Microsoft.Identity.Web` library to simplify integration between ASP.NET Core and the Microsoft identity platform.

Install the NuGet package:

```bash
dotnet add package Microsoft.Identity.Web
```

This package provides the authentication integration needed to validate Microsoft Entra access tokens.

It also provides authorisation helpers for checking scopes and other permission claims.

## 3. Configure the API

Add the Microsoft Entra configuration to `appsettings.json`:

```json
{
  "AzureAd": {
    "Instance": "https://login.microsoftonline.com/",
    "TenantId": "YOUR_TENANT_ID",
    "ClientId": "YOUR_API_CLIENT_ID"
  }
}
```

For production environments, keep environment-specific configuration and any sensitive values in an appropriate configuration provider, such as Azure Key Vault.

Next, configure authentication and authorisation in `Program.cs`:

```csharp
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Identity.Web;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(
        builder.Configuration.GetSection("AzureAd"));

builder.Services.AddAuthorization();

builder.Services.AddControllers();

var app = builder.Build();

app.UseHttpsRedirection();

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
```

There are two important middleware components here:

- `UseAuthentication()` validates the incoming bearer token and establishes the caller's identity.
- `UseAuthorization()` evaluates the permissions and policies associated with the requested endpoint.

The order matters: authentication must run before authorisation.

## 4. Protect API endpoints

With authentication configured, we can start protecting individual endpoints.

For controller-based APIs, the `[Authorize]` attribute ensures that only authenticated callers can access the endpoint.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    [HttpGet]
    public IActionResult GetOrders()
    {
        return Ok(new[]
        {
            new { Id = 1, Description = "Order One" },
            new { Id = 2, Description = "Order Two" }
        });
    }
}
```

An unauthenticated request will receive an HTTP 401 response.

However, authentication alone isn't sufficient. We also need to establish what an authenticated caller is allowed to do.

## 5. Enforce permissions using scopes

Delegated permissions are particularly useful when a user interacts with an API through a client application.

For example, a user might have permission to read orders but not modify them.

Microsoft.Identity.Web provides the `[RequiredScope]` attribute to enforce this requirement.

```csharp
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Identity.Web;

[ApiController]
[Route("api/orders")]
[Authorize]
public class OrdersController : ControllerBase
{
    [HttpGet]
    [RequiredScope("orders.read")]
    public IActionResult GetOrders()
    {
        return Ok("Orders returned successfully");
    }
}
```

The API now requires both:

- A valid access token.
- An access token containing the `orders.read` delegated permission.

This is an important distinction. A valid token doesn't automatically mean that the caller has permission to perform every operation.

## 6. Use application roles for service-to-service communication

Not every API request originates from an interactive user.

Background services, scheduled jobs and other APIs frequently communicate directly with your services.

For these scenarios, application permissions are represented by application roles.

In the API's app registration, navigate to **App roles** and create an application role:

| Setting              | Value           |
| -------------------- | --------------- |
| Display name         | Read Orders     |
| Allowed member types | Applications    |
| Value                | Orders.Read.All |
| Enabled              | Yes             |

An administrator can then assign this application permission to the calling application's service principal and grant the required consent.

In your API, enforce the role using the standard ASP.NET Core authorisation attribute:

```csharp
[HttpGet("integration")]
[Authorize(Roles = "Orders.Read.All")]
public IActionResult GetIntegrationOrders()
{
    return Ok("Orders returned to an authorised application");
}
```

When the API receives an application access token, the role claim is evaluated against the configured role requirement.

This gives us two distinct authorisation approaches:

- **Delegated scopes (`scp`)** – permissions granted to an application acting on behalf of a user.
- **Application roles (`roles`)** – permissions assigned to an application acting independently.

Understanding this distinction is particularly important when designing APIs that support both user-facing applications and background integrations.

## 7. Consider production requirements

Getting authentication working locally is only the beginning. There are several considerations when deploying protected APIs into production.

**Token validation**

Allow the authentication middleware to validate tokens, including their signature, issuer, audience and lifetime. Avoid implementing your own JWT validation logic.

**Least privilege**

Only expose the scopes and application roles that clients actually need. Avoid giving every consuming application unrestricted access.

**Secrets and credentials**

Prefer managed identities, workload identity federation or certificates for confidential application authentication where appropriate. Avoid embedding client secrets in source code or deployment artefacts.

**Tenant restrictions**

Understand whether your API should accept tokens from a single tenant or multiple tenants. Configure and validate the intended issuer and audience accordingly.

**Logging and monitoring**

Capture authentication and authorisation failures through structured logging and Application Insights or OpenTelemetry. Never log bearer tokens or other sensitive credentials.

**API gateways**

If your API is exposed through Azure API Management, consider where token validation and authorisation should take place.

APIM can validate incoming JWTs using its `validate-jwt` policy, providing an additional gateway-level security boundary. The backend API should still enforce its own security requirements rather than relying solely on the gateway.

## Conclusion

Securing APIs with Microsoft Entra ID doesn't need to involve building a custom authentication framework.

Using `Microsoft.Identity.Web`, ASP.NET Core provides a well-integrated approach to validating access tokens and enforcing permissions.

The key is understanding the difference between authentication, delegated scopes and application roles, and applying each appropriately to the integration scenario.

As we continue this Advent series, we'll build on these foundations as we move towards Azure Integration PaaS, API management and more advanced integration patterns.

A secure API is not simply one that requires a token. It's one that understands who is calling, why they're calling and precisely what they're allowed to do.

---

## Further reading

- [Quickstart: Protect an ASP.NET Core Web API](https://learn.microsoft.com/en-us/entra/msidweb/getting-started/quickstart-webapi?wt.mc_id=AZ-MVP-5004020)
- [Overview of Microsoft Identity Web](https://learn.microsoft.com/en-us/entra/msidweb/overview?wt.mc_id=AZ-MVP-5004020)
- [Build and secure an ASP.NET Core Web API](https://learn.microsoft.com/en-us/entra/identity-platform/tutorial-web-api-dotnet-core-build-app?wt.mc_id=AZ-MVP-5004020)
- [Verify scopes and app roles in protected APIs](https://learn.microsoft.com/en-us/entra/identity-platform/scenario-protected-web-api-verification-scope-app-roles?wt.mc_id=AZ-MVP-5004020)
- [Azure API Management validate-jwt policy](https://learn.microsoft.com/en-us/azure/api-management/validate-jwt-policy?wt.mc_id=AZ-MVP-5004020)
