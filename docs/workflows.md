# Operational Workflows

FreshBasket owns its inventory end-to-end across procurement, dark-store warehousing, order fulfilment, and last-mile delivery.

## 1. Order Lifecycle (9 Stages)
```mermaid
stateDiagram-v2
  [*] --> ORDER_PLACED
  ORDER_PLACED --> PAYMENT_CONFIRMED: Razorpay HMAC verified
  ORDER_PLACED --> ORDER_ACCEPTED: COD enabled
  PAYMENT_CONFIRMED --> ORDER_ACCEPTED: Hub assigned
  ORDER_ACCEPTED --> PICKING_IN_PROGRESS: Picker starts task
  PICKING_IN_PROGRESS --> QUALITY_CHECK: Items weighed & inspected
  QUALITY_CHECK --> PACKED: Sealed & reserved stock deducted
  PACKED --> RIDER_ASSIGNED: Online rider assigned
  RIDER_ASSIGNED --> OUT_FOR_DELIVERY: Rider confirms pickup
  OUT_FOR_DELIVERY --> DELIVERED: Customer OTP verified
  ORDER_PLACED --> CANCELLED: Released reserved stock
  ORDER_ACCEPTED --> CANCELLED: Released reserved stock
```

## 2. Inventory & FEFO Ledger Workflow
Every change to stock creates an immutable `InventoryMovement` entry referencing the actor, warehouse, variant, batch, quantity delta, balance after, and reason code:
- `PURCHASE_RECEIVE` — Receiving supplier lots into a new `InventoryBatch` with quality grade & optional expiry date.
- `ORDER_RESERVE` — Atomic conditional decrement (`availableQty >= qty`) inside `prisma.$transaction`, choosing earliest-expiring active batch first (**FEFO**).
- `ORDER_RELEASE` — Restores reserved quantity when an order is cancelled before packing.
- `ORDER_DEDUCT` — Clears `reservedQty` once an order is sealed and packed.
- `DAMAGE_WRITE_OFF` / `EXPIRED_WRITE_OFF` — Removes unsellable produce while tracking shrinkage counters.
- `MANUAL_ADJUSTMENT` — Auditable correction requiring a human-readable reason.

## 3. Warehouse Picking & Weighted Produce
1. Hub manager sees incoming orders in real time over Socket.IO (`warehouse:new-order`).
2. Picker starts picking (`POST /warehouse/orders/:id/start-picking`).
3. Each line item is checked for visual quality, confirmed picked, and weighed (`actualWeightGrams`).
4. Packing (`POST /warehouse/orders/:id/pack`) clamps weight-adjustment price deltas to ±15% for customer protection and deducts reserved inventory.
5. An online available rider at the same hub is assigned (`POST /warehouse/orders/:id/assign-rider`).

## 4. Rider Delivery & OTP Verification
1. Rider toggles **Online** status (and optionally enables explicit **Location Opt-In** for GPS updates).
2. Rider views assigned delivery address, customer phone, payout, and payment mode (COD vs prepaid).
3. At hub pickup, rider marks the order **Out for Delivery**.
4. At the customer doorstep, rider enters the 4-digit **Delivery OTP** shown on the customer's tracking screen (`POST /riders/deliveries/:id/complete`).
5. Verification marks the order `DELIVERED`, captures COD payment status, increments rider completed deliveries, and credits rider payout.

## 5. Multi-City Expansion
Adding a new city (e.g., Visakhapatnam or Tirupati) requires **zero code changes**:
1. Insert a `City` row with pricing, min order value, and ETA target range.
2. Create one or more `Warehouse` fulfilment hubs.
3. Map serviceable pincodes via `DeliveryZone` rows pointing to the city and warehouse.
4. Receive initial `InventoryBatch` stock into the new hub.
