---
layout: post
title: "Infrastructure as Code for Azure API Management"
date: 2026-12-17 07:00:00.000000000 +00:00
description: "Explore how to manage Azure API Management configuration through infrastructure as code, using Bicep, version control and CI/CD pipelines."
layout: post
authors: ["Martyn Coupland"]
categories: ["API Management and Integration"]
thumbnail: "https://images.unsplash.com/photo-1759300642292-ffe3cb347548?q=80&w=640"
image: "https://images.unsplash.com/photo-1759300642292-ffe3cb347548?q=80&w=1600"
---

# Infrastructure as Code for Azure API Management

Azure API Management can become a critical component of an organisation's integration platform.

As the number of APIs, products, policies and environments grows, managing configuration manually through the Azure portal becomes increasingly difficult.

Changes become harder to track, environments drift apart and reproducing an existing configuration becomes a challenge.

Infrastructure as Code (IaC) provides a better approach.

By defining API Management infrastructure and configuration declaratively, we can introduce repeatability, version control and automated deployment.

## Why use Infrastructure as Code?

There are several benefits to managing APIM through code:

- Consistent configuration across environments.
- Repeatable deployments.
- Version-controlled changes.
- Peer review through pull requests.
- Automated deployment pipelines.
- Reduced configuration drift.
- Easier disaster recovery and environment recreation.

The objective is to treat API Management configuration as part of the application delivery process.

## Choosing an IaC approach

There are several approaches available when working with Azure API Management.

| Technology               | Typical use                                |
| ------------------------ | ------------------------------------------ |
| Bicep                    | Declarative Azure resource deployment      |
| ARM templates            | Azure resource deployment                  |
| Terraform                | Multi-cloud and Azure infrastructure       |
| Azure CLI                | Automation and scripting                   |
| APIM DevOps Resource Kit | Managing and extracting APIM configuration |

For Azure-native deployments, Bicep is a particularly useful option.

It provides a concise declarative language that compiles into ARM templates and integrates directly with Azure Resource Manager.

## Example: Deploying an APIM instance with Bicep

The following example defines a basic API Management instance.

```bicep
@description('Name of the API Management instance')
param serviceName string

@description('Azure region')
param location string = resourceGroup().location

@description('Publisher name')
param publisherName string

@description('Publisher email')
param publisherEmail string

resource apim 'Microsoft.ApiManagement/service@2024-05-01' = {
  name: serviceName
  location: location
  sku: {
    name: 'Consumption'
    capacity: 0
  }
  properties: {
    publisherName: publisherName
    publisherEmail: publisherEmail
  }
}
```

This example demonstrates the basic resource declaration.

The SKU and resource API version should be selected according to the target environment and the capabilities required. Not all APIM features are available across every tier.

In a production implementation, you would also consider networking, identity, diagnostics, security and other service-specific configuration.

## Managing APIs as code

Deploying the APIM instance is only the beginning.

The APIs, operations, products, backends and policies also need to be managed.

For example, an API resource can be declared as a child resource of the APIM service:

```bicep
resource api 'Microsoft.ApiManagement/service/apis@2024-05-01' = {
  parent: apim
  name: 'customers-api'
  properties: {
    displayName: 'Customers API'
    path: 'customers'
    protocols: [
      'https'
    ]
    subscriptionRequired: true
  }
}
```

This establishes an API configuration within the service.

A complete implementation would also define the API contract, operations, backend configuration and associated policies.

For larger implementations, separating these resources into reusable Bicep modules helps maintain a manageable deployment structure.

## Separating infrastructure and API configuration

One design consideration is how to organise the repository.

I generally favour separating the underlying platform infrastructure from the API definitions and configuration.

For example:

```text
api-platform/
|
+-- infrastructure/
|   |
|   +-- main.bicep
|   +-- modules/
|       +-- apim.bicep
|       +-- networking.bicep
|       +-- monitoring.bicep
|
+-- apis/
|   |
|   +-- customers/
|   |   +-- openapi.yaml
|   |   +-- api.bicep
|   |   +-- policies/
|   |
|   +-- orders/
|       +-- openapi.yaml
|       +-- api.bicep
|       +-- policies/
|
+-- pipelines/
    +-- deploy-platform.yml
    +-- deploy-apis.yml
```

This is an example repository structure rather than a required APIM convention.

The benefit is that platform infrastructure and individual API changes can be managed independently.

## Introducing CI/CD

Once configuration is stored in source control, it can be deployed through Azure DevOps or GitHub Actions.

A typical deployment process might look like this:

```text
Pull Request
     |
     v
Code Review
     |
     v
Bicep Validation
     |
     v
What-if Deployment
     |
     v
Infrastructure Deployment
     |
     v
API Configuration Deployment
     |
     v
Integration Tests
     |
     v
Production
```

A deployment pipeline should validate changes before applying them.

For Bicep, this can include:

- Bicep compilation and linting.
- ARM template validation.
- Deployment what-if analysis.
- Environment-specific parameter validation.
- Automated API tests.

The deployment should also account for dependencies between infrastructure and API configuration.

For example, an API deployment cannot succeed if the target APIM service does not yet exist.

## Configuration and secrets

One important consideration is the separation of configuration and secrets.

Sensitive values should not be committed to source control.

Where APIM requires credentials or certificates, use appropriate secret-management mechanisms such as Azure Key Vault.

Managed identities can also reduce the need for long-lived credentials when accessing supported Azure resources.

## Avoiding configuration drift

IaC is most effective when it becomes the authoritative source for managed configuration.

If engineers continue making manual changes through the portal, the deployed configuration can gradually diverge from the repository.

There will always be situations where operational intervention is necessary, but those changes should be reconciled back into source control.

The objective is to maintain a reliable and repeatable representation of the platform.

## Final thoughts

API Management is infrastructure, and its configuration deserves the same engineering discipline as the applications it supports.

By introducing Bicep, version control and automated deployments, organisations can make APIM changes more predictable and easier to govern.

Start with the service infrastructure, then progressively bring APIs, policies, products and other configuration into the deployment process.

---

## Further reading

- [What is Bicep?](https://learn.microsoft.com/en-us/azure/azure-resource-manager/bicep/overview?wt.mc_id=AZ-MVP-5004020)
- [Quickstart: Create an APIM instance using an ARM template](https://learn.microsoft.com/en-us/azure/api-management/quickstart-arm-template?wt.mc_id=AZ-MVP-5004020)
- [Use DevOps and CI/CD to publish APIs](https://learn.microsoft.com/en-us/azure/api-management/devops-api-development-templates?wt.mc_id=AZ-MVP-5004020)
- [Azure Well-Architected Framework: Infrastructure as Code](https://learn.microsoft.com/en-us/azure/well-architected/operational-excellence/infrastructure-as-code-design?wt.mc_id=AZ-MVP-5004020)
