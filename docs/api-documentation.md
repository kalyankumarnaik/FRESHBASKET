# API Documentation

All REST endpoints are prefixed with `/api/v1`. Interactive OpenAPI documentation is available at `http://localhost:4000/api/docs` when the backend is running.

## Endpoint Groups
- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- **Cities:** `GET /cities`, `GET /cities/serviceability?pincode=`, `GET /cities/:slug/zones`
- **Catalogue:** `GET /categories`, `GET /banners`, `GET /products`, `GET /products/suggestions?q=`, `GET /products/:slug`
- **Cart:** `GET /cart`, `POST /cart/items`, `PATCH /cart/items/:id`, `DELETE /cart/items/:id`, `POST /cart/coupon`, `DELETE /cart/coupon`
- **Orders:** `POST /orders/checkout`, `GET /orders/my`, `GET /orders/:id`, `POST /orders/:id/cancel`, `GET /orders`, `PATCH /orders/:id/status`
- **Payments:** `POST /payments/razorpay/:orderId/create`, `POST /payments/razorpay/verify`, `POST /payments/razorpay/webhook`
- **Inventory & Procurement:** `GET /inventory/batches`, `GET /inventory/movements`, `GET /inventory/suppliers`, `POST /inventory/suppliers`, `GET /inventory/purchase-orders`, `POST /inventory/receive`, `POST /inventory/adjust`
- **Warehouse:** `GET /warehouse/warehouses`, `GET /warehouse/queue`, `POST /warehouse/orders/:orderId/start-picking`, `PATCH /warehouse/order-items/:itemId/pick`, `POST /warehouse/orders/:orderId/pack`, `POST /warehouse/orders/:orderId/assign-rider`
- **Riders:** `GET /riders/list`, `GET /riders/me`, `PATCH /riders/availability`, `PATCH /riders/location`, `POST /riders/deliveries/:deliveryId/pickup`, `POST /riders/deliveries/:deliveryId/complete`, `POST /riders/deliveries/:deliveryId/fail`
- **Customer:** `/addresses`, `/wishlist`, `/reviews`, `/notifications`, `/support/tickets`, `/subscriptions/*`, `/coupons/active`
- **Admin:** `GET /admin/overview`, `GET /admin/forecast`, `GET /admin/customers`, `GET /admin/audit-logs`, `POST /admin/products`, `PATCH /admin/products/:id/toggle`, `GET/POST /admin/coupons`
- **Assistant:** `POST /assistant/suggest`
- **Health:** `GET /health`
