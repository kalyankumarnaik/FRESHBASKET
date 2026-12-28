# FreshBasket Architecture

```mermaid
flowchart LR
  C["Customer Web (Next.js :3000)"] --> API["NestJS REST API (/api/v1 :4000)"]
  A["Admin Console (Next.js :3001)"] --> API
  W["Warehouse Hub (Next.js :3002)"] --> API
  R["Rider PWA (Next.js :3003)"] --> API
  API <--> WS["Socket.IO Gateway (/realtime)"]
  WS --> C
  WS --> W
  WS --> R
  API --> PG[("PostgreSQL (Prisma ORM)")]
  API --> Q["BullMQ / Redis (Optional)"]
```

## Design Principles
1. **Inventory-Owned Quick Commerce:** All orders route to a serviceable FreshBasket-owned fulfilment hub resolved from city + pincode.
2. **Transaction-Safe FEFO Ledger:** Order checkout runs inside `prisma.$transaction`, selecting active batches sorted by `expiryDate ASC, receivedAt ASC`, decrementing `availableQty` with a conditional `gte` guard to prevent overselling, and appending an immutable `InventoryMovement` row.
3. **Graceful External Integrations:** Redis/BullMQ, Razorpay, SMTP, SMS, and WhatsApp activate automatically when credentials are supplied in `.env`; local dev runs cleanly with PostgreSQL alone.
4. **Honest UX:** Delivery ETAs are presented as target windows (10–30 min), demand forecasts include explicit confidence caveats, and order tracking never fabricates rider GPS locations.
