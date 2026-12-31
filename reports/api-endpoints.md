# FreshBasket Auto-Generated API Endpoint Catalog

Generated from NestJS controllers on `2026-12-30T05:53:58.3016176Z`.
Total REST endpoints: **73**

| Method | Endpoint | Controller |
| --- | --- | --- |
| `GET` | `/api/v1/addresses` | `customer.controller.ts` |
| `POST` | `/api/v1/addresses` | `customer.controller.ts` |
| `DELETE` | `/api/v1/addresses/:id` | `customer.controller.ts` |
| `GET` | `/api/v1/admin audit-logs` | `admin.controller.ts` |
| `GET` | `/api/v1/admin coupons` | `admin.controller.ts` |
| `POST` | `/api/v1/admin coupons` | `admin.controller.ts` |
| `GET` | `/api/v1/admin customers` | `admin.controller.ts` |
| `GET` | `/api/v1/admin forecast` | `admin.controller.ts` |
| `GET` | `/api/v1/admin overview` | `admin.controller.ts` |
| `POST` | `/api/v1/admin products` | `admin.controller.ts` |
| `PATCH` | `/api/v1/admin products/:id/toggle` | `admin.controller.ts` |
| `POST` | `/api/v1/assistant suggest` | `assistant.controller.ts` |
| `POST` | `/api/v1/auth login` | `auth.controller.ts` |
| `POST` | `/api/v1/auth logout` | `auth.controller.ts` |
| `GET` | `/api/v1/auth me` | `auth.controller.ts` |
| `POST` | `/api/v1/auth refresh` | `auth.controller.ts` |
| `POST` | `/api/v1/auth register` | `auth.controller.ts` |
| `GET` | `/api/v1/banners` | `catalog.controller.ts` |
| `GET` | `/api/v1/cart` | `cart.controller.ts` |
| `DELETE` | `/api/v1/cart coupon` | `cart.controller.ts` |
| `POST` | `/api/v1/cart coupon` | `cart.controller.ts` |
| `POST` | `/api/v1/cart items` | `cart.controller.ts` |
| `DELETE` | `/api/v1/cart items/:id` | `cart.controller.ts` |
| `PATCH` | `/api/v1/cart items/:id` | `cart.controller.ts` |
| `GET` | `/api/v1/categories` | `catalog.controller.ts` |
| `GET` | `/api/v1/cities` | `cities.controller.ts` |
| `GET` | `/api/v1/cities :slug/zones` | `cities.controller.ts` |
| `GET` | `/api/v1/cities serviceability` | `cities.controller.ts` |
| `GET` | `/api/v1/coupons/active` | `customer.controller.ts` |
| `GET` | `/api/v1/health` | `health.controller.ts` |
| `POST` | `/api/v1/inventory adjust` | `inventory.controller.ts` |
| `GET` | `/api/v1/inventory batches` | `inventory.controller.ts` |
| `GET` | `/api/v1/inventory movements` | `inventory.controller.ts` |
| `GET` | `/api/v1/inventory purchase-orders` | `inventory.controller.ts` |
| `POST` | `/api/v1/inventory receive` | `inventory.controller.ts` |
| `GET` | `/api/v1/inventory suppliers` | `inventory.controller.ts` |
| `POST` | `/api/v1/inventory suppliers` | `inventory.controller.ts` |
| `GET` | `/api/v1/notifications` | `customer.controller.ts` |
| `PATCH` | `/api/v1/notifications/:id/read` | `customer.controller.ts` |
| `GET` | `/api/v1/orders` | `orders.controller.ts` |
| `GET` | `/api/v1/orders :id` | `orders.controller.ts` |
| `POST` | `/api/v1/orders :id/cancel` | `orders.controller.ts` |
| `PATCH` | `/api/v1/orders :id/status` | `orders.controller.ts` |
| `POST` | `/api/v1/orders checkout` | `orders.controller.ts` |
| `GET` | `/api/v1/orders my` | `orders.controller.ts` |
| `POST` | `/api/v1/payments razorpay/:orderId/create` | `payments.controller.ts` |
| `POST` | `/api/v1/payments razorpay/verify` | `payments.controller.ts` |
| `POST` | `/api/v1/payments razorpay/webhook` | `payments.controller.ts` |
| `GET` | `/api/v1/products` | `catalog.controller.ts` |
| `GET` | `/api/v1/products/:slug` | `catalog.controller.ts` |
| `GET` | `/api/v1/products/suggestions` | `catalog.controller.ts` |
| `POST` | `/api/v1/reviews` | `customer.controller.ts` |
| `PATCH` | `/api/v1/riders availability` | `riders.controller.ts` |
| `POST` | `/api/v1/riders deliveries/:deliveryId/complete` | `riders.controller.ts` |
| `POST` | `/api/v1/riders deliveries/:deliveryId/fail` | `riders.controller.ts` |
| `POST` | `/api/v1/riders deliveries/:deliveryId/pickup` | `riders.controller.ts` |
| `GET` | `/api/v1/riders list` | `riders.controller.ts` |
| `PATCH` | `/api/v1/riders location` | `riders.controller.ts` |
| `GET` | `/api/v1/riders me` | `riders.controller.ts` |
| `POST` | `/api/v1/subscriptions` | `customer.controller.ts` |
| `PATCH` | `/api/v1/subscriptions/:id/status` | `customer.controller.ts` |
| `GET` | `/api/v1/subscriptions/my` | `customer.controller.ts` |
| `GET` | `/api/v1/subscriptions/plans` | `customer.controller.ts` |
| `GET` | `/api/v1/support/tickets` | `customer.controller.ts` |
| `POST` | `/api/v1/support/tickets` | `customer.controller.ts` |
| `PATCH` | `/api/v1/warehouse order-items/:itemId/pick` | `warehouse.controller.ts` |
| `POST` | `/api/v1/warehouse orders/:orderId/assign-rider` | `warehouse.controller.ts` |
| `POST` | `/api/v1/warehouse orders/:orderId/pack` | `warehouse.controller.ts` |
| `POST` | `/api/v1/warehouse orders/:orderId/start-picking` | `warehouse.controller.ts` |
| `GET` | `/api/v1/warehouse queue` | `warehouse.controller.ts` |
| `GET` | `/api/v1/warehouse warehouses` | `warehouse.controller.ts` |
| `GET` | `/api/v1/wishlist` | `customer.controller.ts` |
| `POST` | `/api/v1/wishlist/toggle/:productId` | `customer.controller.ts` |
