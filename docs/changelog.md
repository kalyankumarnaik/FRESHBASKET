# Changelog

All notable changes to FreshBasket are documented here following [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [1.0.0] - 2026-12-28

### Added
- **Monorepo Foundation:** pnpm workspace (`apps/*`, `packages/*`), shared TypeScript configs, `.env.example`, Docker Compose (`infra/docker-compose.yml`), MIT License, and GitHub Actions CI workflow.
- **Shared Packages:** `@freshbasket/types`, `@freshbasket/validation` (Zod), `@freshbasket/ui` (brand logo, INR/weight helpers, Motion animation primitives), `@freshbasket/config`.
- **Database Layer:** Complete PostgreSQL Prisma schema (`34+` models) covering multi-city hubs (Guntur & Vijayawada), FEFO inventory batches, immutable `InventoryMovement` ledger, orders, payments, refunds, riders, coupons, subscriptions, reviews, notifications, support tickets, and audit logs + idempotent seed script.
- **NestJS Backend (`/api/v1`):** Auth (JWT + rotating hashed refresh tokens + RBAC), Cities, Catalogue, Cart, Transaction-safe Orders, Razorpay HMAC-verified Payments, Inventory & Procurement, Warehouse Operations, Rider OTP Delivery, Customer Portal, Admin Analytics & Forecast, Live-grounded AI Basket Helper, Socket.IO `/realtime` gateway, optional BullMQ/Redis queue, and Swagger `/api/docs`.
- **Customer Web Storefront (`:3000`):** Full responsive storefront with 13 original studio photos, animated hero & Farm-to-Home journey, live search suggestions, animated cart drawer, Freshness Passport, checkout, Socket.IO 9-stage order tracker, account portal, subscriptions, and AI Basket Helper.
- **Admin Dashboard (`:3001`):** RBAC-protected console with modular components, Recharts analytics, order controls, FEFO batches + low-stock indicators, suppliers, coupons, customers, demand forecasting, and audit logs.
- **Warehouse Dashboard (`:3002`):** Live Socket.IO picking queue, item weighing & QC confirmation, packing & stock deduction, auto-rider assignment, stock receiving, and damage/expiry write-offs.
- **Rider PWA (`:3003`):** Mobile-first installable PWA (`manifest.webmanifest`) with availability toggle, explicit opt-in GPS privacy toggle, pickup confirmation, OTP delivery verification, and earnings tracking.
- **Testing & Quality:** Jest unit tests across core backend services, Supertest API E2E scaffold, Playwright customer storefront smoke test, ESLint flat config, and full operational documentation.
