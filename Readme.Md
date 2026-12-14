# Concert Ticket Booking System

A full stack concert ticket booking application built with React, TypeScript, Node.js, Express and PostgresSQL.

The application allows users to browser concert ticket tiers, check availability, reserve tickets and complete a simulated payment process.

The primary engineering focus is **transactional consistency and prevent double-booking under concurrent requests**.

## Frontend 
- React
- TypeScript
- Vite

### Backend
- Node.js 
- Express.js
- Typescript
- Awilix for dependency injection 

### Database
- PostgreSQL

## 2. Features

- Concert event and ticket catalog.
- Three ticket tiers:
  - VIP: $100
  - Front Row: $50
  - General Admission (GA): $10
- View ticket availability by tier.
- Book one or more tickets across multiple tiers.
- Reservation-based inventory management.
- Reservation expiration.
- Simulated payment success and failure.
- Idempotent booking creation.
- Booking history.
- Protection against overselling through database-level concurrency control.

All prices are displayed in USD.

Authentication is intentionally mocked, as permitted by the assignment.

## 3. Database Design

The main database tables are:

### events
Stores concert event information.

### ticket_tiers
Stores ticket tier information, including names and prices.

### ticket_inventory
Stores the total quantity available for each ticket tier.

Importantly, this table does not maintain a mutable available quantity.

### bookings
Stores booking information, including:

- User ID (mocked).
- Idempotency key.
- Booking status(pending, processing, confirmed, failed, expired)
- Total amount.
- Creation and update timestamps.

### ticket_reservations
Stores inventory reservations associated with bookings.


## 4. Inventory Management Strategy

I chose a reservation based inventory model rather than directly dirementing and restoring available stock.

The ticket_inventory table stores only the total quantity

Available quantity is calculated dynamically:

available_quantity = total_quantity - confirmed_reservations-counted_active_reservations

1. confirmed is after payment is succcesfull
2. active is booked but payment is pending or currently processing

### Why this approach ? 

Another approach i considered was using queue based inventory management where on each booking the inventory is decreased on background processes increases the stock for each expired booking.

However this would introduce additional complexity around background jobs , retries jobs and making sure the inventory isnt incremented more than once. 

Instead, I decided to keep the total ticket quantity unchanged and calculate the available quantity based on reservations.

This approach makes availability queries expensive because we need to aggregate reservation records, but in  a high traffic system I would consider optimizing the queries or using precomputed availabilities


## 5. Concurrenty control and prevention of double booking 

Booking flow

1. Collect the requested ticket tier ids 
2. Remove duplicate ids 
3. Sort the ids in ascending order to prevent deadlock when trying to acquire lock
4. Acquire locks on corresponding inventory rows
5. Calculate availablity
6. Validate the requested quantities
7. Create booking and reservations withing same transaction

### Why lock inventory rows?

Consider a ticket tier with only 5 tickets remaining.

Two users simultaneously request 5 tickets each.

Without row-level locking:

1. The first user checks availability and sees 5 tickets remaining.
2. The second user also checks availability and sees 5 tickets remaining because the first user's booking hasn't been completed yet.
3. The first user successfully books 5 tickets.
4. The second user also successfully books 5 tickets.

Now we have booked 10 tickets even though only 5 were available. This is an overselling problem.

To prevent this, I use row-level locking with `SELECT ... FOR UPDATE`.

The first user locks the inventory row, so the second user's request has to wait until the first transaction completes and releases the lock.

Once the second user gets the lock, it checks availability again and sees that there are no tickets remaining. Therefore, the second booking is rejected.

## 6. Payment Processing

Payment processing is deliberately separated from the database transaction.

Holding database locks while waiting for an external payment operation would increase lock duration and reduce database throughput.

The payment flow uses two database transactions.

### Transaction A: Start payment

1. Lock the booking row.
2. Verify that the booking is pending.
3. Lock its reservation rows.
4. Validate that all reservations exist, are active, have not expired, and match the booking items.
5. Update the booking status to `processing`.
6. Commit the transaction.

### Payment execution

The simulated payment processor runs outside the database transaction.

During this period, active reservations belonging to processing bookings continue counting against availability, even if their original expiration time passes.

This prevents another user from reserving tickets that are currently involved in payment processing.

## Transaction B: Finalize payment

After receiving the payment result:

**On success:**
- Confirm the reservations.
- Update the booking status to `confirmed`.

**On failure:**
- Release the active reservations.
- Update the booking status to `failed`.

Both outcomes are finalized transactionally.

## 7. Idempotency 

Booking creating supports idempotency keys.

Frontend supplies an idempotency key with its booking request.

If the same user retries a request with same key, the application gets the existing booking rather than creating anohter one by fetching the rows based on user and idempotency key stored in the table.

This protects against duplicate bookings caused by retries or repeated submisssions

We also validate the idempotency response to prevent getting reponse from previously used idempotency keys

## 8. Reliability and availability 

The following describes how the architecture could evolve towards a 99.99% availability target.

#### Database Availability 

- PostgreSQL replicas
- Automated health checks 
- Backups 
- Automated failover
- Cross-region disaster recovery.

We can have PostgreSQL replicas so that if the primary database fails, a replica can take over.

We should also have automated health checks to monitor whether the primary database is working or not and trigger failover if it becomes unavailable.

Regular backups are also important to protect against data loss.

Automated failover allows us to promote the replicas primary when the primary database fails.

Data can be replicated to replicas either synchronously or asynchronously, depending on the trade-off between consistency and performance.

With asynchronous replication, there might be a small delay before the data is replicated. If the primary database crashes before the latest changes reach the replica, we might lose some recently committed transactions.

With synchronous replication, the primary waits for confirmation from the replica before committing the transaction. This reduces the risk of data loss but can increase write latency.

### Application Availability 

The application could run multiple instances behind a load balancer.

Instances could be deployed across multiple availability zones

Health checks and automated replacement would help recover from instance failures.

### Global Availability

- Deploy application instances closer to users.
- Use global load balancing to route users to the nearest available region.
- Keep one source of truth for ticket inventory for each event.

For this booking system, preventing overselling is more important than allowing multiple regions to update the same inventory independently.

## 9. Scalibility

The assignment assumes approximately:

1,000,000 daily active users.

50,000 peak concurrent users.

To handle this amount of traffic, we could scale the application horizontally by running multiple application instances behind a load balancer.


### Application Scaling

- Run multiple application instances behind a load balancer.

- Add more instances when traffic increases.

### Database Scaling

- Use PostgreSQL read replicas to handle read-heavy operations.

- Keep booking and inventory-changing operations on the primary database to prevent consistency issues.

- Add appropriate indexes to improve query performance.

### Caching

- Use Redis to cache event details, ticket tiers and other frequently accessed data.

This reduces the number of read requests reaching PostgreSQL.

Inventory availability should still be checked against the primary database when creating a booking.

## 10. Performance Consideration 

The target is to keep booking request p95 latency below 500 ms.

To achieve this, we can:

- Keep database transactions short and avoid unnecessary queries.

- Add proper database indexes to improve query performance.

- Use connection pooling to manage database connections efficiently.

- Cache frequently accessed data such as event details and ticket tiers using Redis.

- Move non-critical tasks like sending emails and processing analytics to background workers.

- Avoid making external API calls while holding database transactions open.

- We should also use load testing to identify bottlenecks and measure whether the application can meet the 500 ms p95 target.

## Installation

For detailed installation and setup instructions, see the [Installation Guide](./installation.md).