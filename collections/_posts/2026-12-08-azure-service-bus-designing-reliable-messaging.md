---
layout: post
title: "Azure Service Bus: Designing Reliable Messaging Between Systems"
date: 2026-12-08 07:00:00.000000000 +00:00
description: "Explore how Azure Service Bus enables reliable asynchronous communication between distributed applications, with practical .NET examples covering queues, topics, message settlement and dead-letter handling."
layout: post
authors: ["Martyn Coupland"]
categories: ["Azure Architecture"]
thumbnail: "https://images.unsplash.com/photo-1756723701257-46513cd36fc1?q=80&w=640"
image: "https://images.unsplash.com/photo-1756723701257-46513cd36fc1?q=80&w=1600"
---

# Azure Service Bus: Designing Reliable Messaging Between Systems

As applications become more distributed, synchronous communication between services can introduce unnecessary dependencies.

Consider an order-processing platform. When a customer places an order, several things might need to happen:

- Validate and persist the order.
- Reserve inventory.
- Process payment.
- Notify the fulfilment team.
- Send a confirmation email.

Should the order API wait for every downstream system to complete before responding?

In most cases, probably not.

This is where asynchronous messaging becomes valuable, and **Azure Service Bus** provides a managed message broker designed for reliable communication between distributed applications.

In this article, we'll look at the core messaging patterns, how to implement them using .NET, and some of the architectural decisions that matter when moving beyond a simple queue.

## Understanding queues and topics

Azure Service Bus provides two primary messaging patterns: queues and topics.

### Queues: Point-to-point messaging

A queue is useful when a message should be processed by one consumer.

For example, an order-processing service can publish an order message to a queue. Multiple instances of the processing service can compete for messages, allowing the workload to scale horizontally.

```text
Order API
    |
    v
Service Bus Queue
    |
    +----> Worker 1
    |
    +----> Worker 2
    |
    +----> Worker 3
```

Each message is delivered to one competing consumer rather than broadcast to every worker.

This provides useful characteristics:

- Temporal decoupling between producers and consumers.
- Load levelling during periods of high demand.
- Independent scaling of processing workloads.
- Durable message storage while consumers are unavailable.

### Topics and subscriptions: Publish-subscribe

Sometimes a message needs to be consumed by multiple independent systems.

For example, when an order is placed, inventory, reporting and customer communications might all need to react.

A topic provides this publish-subscribe model.

```text
                 Order API
                     |
                     v
                Service Bus
                   Topic
                     |
          +----------+----------+
          |          |          |
          v          v          v
      Inventory   Reporting   Notifications
      Subscription Subscription Subscription
```

Each subscription receives its own copy of the published message.

Subscriptions can also use filters, allowing consumers to receive only messages relevant to their responsibilities.

The distinction is important: queues distribute work between consumers, whereas topics distribute messages to independent subscribers.

## Implementing a message producer with .NET

The Azure.Messaging.ServiceBus NuGet package provides the .NET client.

Install it using:

```bash
dotnet add package Azure.Messaging.ServiceBus
```

For authentication, use Microsoft Entra ID through `DefaultAzureCredential` rather than embedding connection strings or credentials in application code.

The following example publishes an order message.

```csharp
using Azure.Messaging.ServiceBus;
using Azure.Identity;
using System.Text.Json;

var fullyQualifiedNamespace =
    "my-namespace.servicebus.windows.net";

await using var client = new ServiceBusClient(
    fullyQualifiedNamespace,
    new DefaultAzureCredential());

var sender = client.CreateSender("orders");

var order = new
{
    OrderId = Guid.NewGuid(),
    CustomerId = "customer-123",
    Total = 149.99m,
    CreatedAt = DateTimeOffset.UtcNow
};

var message = new ServiceBusMessage(
    BinaryData.FromObjectAsJson(order))
{
    ContentType = "application/json",
    Subject = "OrderCreated",
    MessageId = order.OrderId.ToString()
};

await sender.SendMessageAsync(message);
```

A few details are worth highlighting.

**MessageId** provides a stable identifier for the message. It can also be used with Service Bus duplicate detection when that capability is enabled and configured on the entity.

**Subject** provides useful context about the message type.

**ContentType** allows consumers to understand the payload format.

In a production application, I would also consider defining an explicit message contract rather than publishing anonymous objects.

For example:

```csharp
public sealed record OrderCreated(
    Guid OrderId,
    string CustomerId,
    decimal Total,
    DateTimeOffset CreatedAt);
```

This gives you a clearer contract between independently deployed services.

## Building a message consumer

Publishing messages is only half the implementation.

Consumers need to process messages reliably and acknowledge them when processing has completed successfully.

The .NET SDK provides `ServiceBusProcessor` for this purpose.

```csharp
var processor = client.CreateProcessor(
    "orders",
    new ServiceBusProcessorOptions
    {
        AutoCompleteMessages = false,
        MaxConcurrentCalls = 10
    });

processor.ProcessMessageAsync += async args =>
{
    try
    {
        var order = args.Message.Body
            .ToObjectFromJson<OrderCreated>();

        if (order is null)
        {
            throw new InvalidOperationException(
                "Invalid order message.");
        }

        // Perform business processing.
        Console.WriteLine(
            $"Processing order {order.OrderId}");

        await ProcessOrderAsync(order);

        // Acknowledge successful processing.
        await args.CompleteMessageAsync(args.Message);
    }
    catch (Exception ex)
    {
        Console.WriteLine(ex);

        // Allow Service Bus to redeliver the message.
        await args.AbandonMessageAsync(args.Message);
    }
};

processor.ProcessErrorAsync += args =>
{
    Console.WriteLine(args.Exception);

    return Task.CompletedTask;
};

await processor.StartProcessingAsync();
```

The example deliberately disables automatic message completion.

This means the application controls when a message is acknowledged.

There are three important settlement operations:

- **Complete:** The message has been successfully processed and can be removed.
- **Abandon:** Processing failed and the message becomes available for another delivery.
- **Dead-letter:** The message cannot be processed and should be moved to the dead-letter queue.

One important consideration: abandoning a message indefinitely isn't a recovery strategy. Repeated failures eventually reach the entity's configured maximum delivery count, after which Service Bus moves the message to the dead-letter queue.

Also, if processing succeeds but the application fails before completing the message, Service Bus can deliver it again.

Your business operation therefore needs to be idempotent.

## Understanding dead-letter queues

Dead-letter queues (DLQs) are one of the most useful features of Azure Service Bus.

They provide a place for messages that cannot be successfully processed.

Typical reasons include:

- Exceeding the maximum delivery count.
- An expired message when dead-lettering on expiration is enabled.
- An application explicitly rejecting a message.
- Certain message processing or routing failures.

Rather than silently discarding problematic messages, the DLQ gives operations teams an opportunity to investigate.

A production implementation should consider:

1. Monitoring dead-letter message counts.
2. Capturing the dead-letter reason and description.
3. Providing a controlled process for inspecting messages.
4. Correcting the underlying issue before replaying messages.
5. Avoiding automatic replay of permanently invalid messages.

A DLQ without an operational process is simply another place for messages to accumulate.

## Designing for reliability

Using a message broker doesn't automatically make an application reliable.

There are several architectural considerations worth addressing.

### Idempotency

Assume that messages can be delivered more than once.

A consumer should be able to process the same business operation again without creating duplicate orders, payments or other side effects.

This is particularly important when dealing with external systems.

### Duplicate detection

Azure Service Bus supports duplicate detection in Standard and Premium tiers.

It uses the message identifier to identify duplicates within a configured detection window.

This helps protect against certain producer retry scenarios, but it doesn't replace idempotency in consumers.

### Sessions and ordering

If messages need to be processed in order for a particular business entity, Service Bus sessions can help.

For example, all messages relating to a particular order could use the order ID as their `SessionId`.

Sessions provide ordered processing within a session, rather than a global ordering guarantee across the entire queue.

### Retry strategies

Not every failure should be treated equally.

A temporary database connectivity issue might justify retrying. An invalid customer identifier probably won't.

Use retry policies for transient failures, and move permanently invalid messages towards an appropriate failure-handling process.

## Security and operational considerations

For production deployments, consider the following:

- Use Microsoft Entra ID authentication and managed identities.
- Apply least-privilege Azure Service Bus Data Sender and Data Receiver roles.
- Use private networking where required by your security architecture.
- Monitor active messages, dead-letter counts and message processing latency.
- Consider Premium tier when predictable performance and isolation are important.
- Configure appropriate message TTL and maximum delivery counts.

Avoid granting broad namespace-level permissions when access can be restricted to individual entities.

## When should you use Azure Service Bus?

Service Bus is particularly useful when you need:

- Reliable asynchronous communication.
- Enterprise messaging between distributed services.
- Message sessions and ordered processing.
- Transactional messaging capabilities.
- Duplicate detection.
- Dead-letter handling.
- Publish-subscribe messaging with filtering.

It isn't necessarily the right solution for every event-driven architecture. Azure Event Grid and Event Hubs address different requirements, which we'll explore in tomorrow's article.

## Final thoughts

Azure Service Bus is more than a queue that allows applications to communicate asynchronously.

Its value comes from the messaging capabilities surrounding the queue itself: settlement, sessions, duplicate detection, transactions and dead-letter handling.

The important architectural decision isn't simply whether to introduce messaging. It's understanding the delivery guarantees your business processes require and designing consumers to handle failure gracefully.

As always, reliability needs to be designed into the application, not assumed because a managed service is involved.

---

## Further reading

- [Azure Service Bus queues, topics and subscriptions](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-queues-topics-subscriptions?wt.mc_id=AZ-MVP-5004020)
- [Azure Service Bus dead-letter queues](https://learn.microsoft.com/azure/service-bus-messaging/service-bus-dead-letter-queues?wt.mc_id=AZ-MVP-5004020)
- [Azure Service Bus duplicate detection](https://learn.microsoft.com/azure/service-bus-messaging/duplicate-detection?wt.mc_id=AZ-MVP-5004020)
- [Azure Service Bus architecture best practices](https://learn.microsoft.com/azure/well-architected/service-guides/azure-service-bus?wt.mc_id=AZ-MVP-5004020)
- [Azure.Messaging.ServiceBus for .NET](https://learn.microsoft.com/dotnet/api/overview/azure/messaging.servicebus-readme?wt.mc_id=AZ-MVP-5004020)
