# Real-Time Database Updates System

## Overview

This project demonstrates a real-time data propagation system where clients automatically receive updates whenever the `orders` table changes.

The solution is event-driven and does not rely on client-side polling. Database changes are detected directly within PostgreSQL and pushed to connected clients through Server-Sent Events (SSE).

The goal of this implementation is to show how database changes can be propagated efficiently to connected clients in real time while keeping the architecture simple, clean, and scalable.

---

## Architecture

```text
┌─────────────┐
│ PostgreSQL  │
│ orders      │
└──────┬──────┘
       │
       │ INSERT / UPDATE / DELETE
       ▼
┌─────────────┐
│ Trigger     │
│ pg_notify() │
└──────┬──────┘
       │
       │ NOTIFY order_changed
       ▼
┌─────────────┐
│ Node.js     │
│ LISTEN      │
└──────┬──────┘
       │
       │ Broadcast
       ▼
┌─────────────┐
│ SSE Stream  │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ Browser     │
│ Dashboard   │
└─────────────┘
```

---

## Why This Approach?

### 1. PostgreSQL Triggers

Instead of generating events from application code, database triggers are used.

This guarantees that every INSERT, UPDATE, or DELETE operation on the `orders` table generates an event regardless of where the change originated.

Examples:

* Node.js API
* SQL Client
* Admin Tool
* Future Services

All database mutations are captured consistently.

---

### 2. PostgreSQL LISTEN / NOTIFY

PostgreSQL provides a lightweight publish-subscribe mechanism through `LISTEN` and `NOTIFY`.

When the trigger executes, it publishes an event to the `order_changed` channel.

The Node.js backend subscribes to this channel and receives notifications immediately after the transaction commits.

Benefits:

* No polling
* Low latency
* Simple architecture
* Native PostgreSQL functionality

---

### 3. Server-Sent Events (SSE)

SSE was chosen instead of WebSockets.

Reasoning:

The requirement only involves server-to-client communication.

Clients never need to send real-time messages back to the server.

SSE provides:

* Simpler implementation
* Standard HTTP transport
* Automatic browser reconnection
* Lower complexity than WebSockets

Since the use case is one-way event delivery, SSE is a natural fit.

---

## Project Structure

```text
project/
│
├── database/
│   └── init.sql
│
├── backend/
│   ├── server.js
│   ├── db.js
│   └── sse.js
│
├── client/
│   └── index.html
│
├── docker-compose.yml
│
└── README.md
```

---

## Database Schema

### orders

| Column        | Type                          |
| ------------- | ----------------------------- |
| id            | SERIAL PRIMARY KEY            |
| customer_name | VARCHAR(255)                  |
| product_name  | VARCHAR(255)                  |
| status        | pending / shipped / delivered |
| updated_at    | TIMESTAMP                     |

The database contains triggers that:

1. Update the `updated_at` timestamp.
2. Publish notifications whenever rows are inserted, updated, or deleted.

---

## API Endpoints

### Create Order

```http
POST /api/orders
```

Request:

```json
{
  "customer_name": "Alice",
  "product_name": "Mechanical Keyboard",
  "status": "pending"
}
```

---

### Update Order

```http
PATCH /api/orders/:id
```

Request:

```json
{
  "status": "shipped"
}
```

---

### Delete Order

```http
DELETE /api/orders/:id
```

Example:

```http
DELETE /api/orders/1
```

---

### Realtime Stream

```http
GET /api/stream
```

Creates a persistent SSE connection.

Example event:

```json
{
  "operation": "UPDATE",
  "record": {
    "id": 1,
    "customer_name": "Alice",
    "product_name": "Mechanical Keyboard",
    "status": "delivered",
    "updated_at": "2026-06-06T10:15:00.000Z"
  }
}
```

---

## Running the Project
Make sure you have `Docker, NodeJS(Yarn)` installed on your machine.
### Start PostgreSQL

```bash
docker compose up -d
```

---

### Install Backend Dependencies
To install *YARN* `npm i -g yarn`
```bash
cd backend
yarn install
```

---

### Start Backend

```bash
yarn start
```

---

### Open Client

Open: `client/index.html` in a browser.

---

## Testing Real-Time Updates

### Create Order

```http
POST /api/orders
```

Observe:

* Database row created
* Trigger executes
* Notification emitted
* Browser updates automatically

---

### Update Order

```http
PATCH /api/orders/:id
```

Observe:

* Row updated
* Notification emitted
* Browser updates automatically

---

### Delete Order

```http
DELETE /api/orders/:id
```

Observe:

* Row deleted
* Notification emitted
* Browser updates automatically

---

## Transaction Safety

PostgreSQL notifications are transactional.

If a transaction rolls back:

```sql
BEGIN;

UPDATE orders
SET status='shipped'
WHERE id=1;

ROLLBACK;
```

No notification is delivered.

Clients only receive updates for successfully committed transactions.

---

## Limitations

This implementation is designed for simplicity and demonstration purposes.

Current limitations:

* SSE clients do not replay missed events after reconnecting.
* LISTEN/NOTIFY is not a durable message queue.
* Notifications may be lost if the listener is unavailable.
* The client focuses on real-time events rather than historical event replay.

---

## Future Improvements

For larger-scale systems, the architecture could evolve to:

```text
PostgreSQL
     │
     ▼
 CDC (Debezium)
     │
     ▼
 Kafka
     │
     ▼
 Multiple Realtime Servers
     │
     ▼
 SSE / WebSocket Clients
```

Benefits:

* Durable event storage
* Event replay
* Horizontal scaling
* Better fault tolerance

---

## Design Decisions Summary

* PostgreSQL chosen for native LISTEN/NOTIFY support.
* Database triggers ensure all mutations are captured.
* Node.js chosen for its event-driven model.
* SSE chosen because communication is strictly server-to-client.
* Polling was intentionally avoided to satisfy the assignment requirements.
* Architecture favors simplicity while remaining extensible for larger systems.