# Database ER Overview

```mermaid
erDiagram
  User ||--o| CustomerProfile : has
  User ||--o| Rider : has
  User ||--o{ Address : owns
  User ||--o| Cart : owns
  User ||--o{ Order : places
  City ||--o{ DeliveryZone : defines
  City ||--o{ Warehouse : hosts
  Warehouse ||--o{ InventoryBatch : stores
  ProductCategory ||--o{ Product : groups
  Product ||--o{ ProductVariant : has
  ProductVariant ||--o{ InventoryBatch : tracked_in
  Supplier ||--o{ InventoryBatch : supplies
  InventoryBatch ||--o{ InventoryMovement : audited_by
  Order ||--o{ OrderItem : contains
  Order ||--o{ OrderStatusHistory : logs
  Order ||--o{ Payment : paid_via
  Order ||--o| Delivery : fulfilled_by
  Rider ||--o{ Delivery : executes
```

Schema source: [`apps/backend/prisma/schema.prisma`](../apps/backend/prisma/schema.prisma).
