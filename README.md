# FreshBasket — Fresh from Farm. Fast to Home.

[![FreshBasket CI](https://github.com/kalyankumarnaik/FRESHBASKET/actions/workflows/ci.yml/badge.svg)](https://github.com/kalyankumarnaik/FRESHBASKET/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-218C4B.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-8BC34A.svg)](./CONTRIBUTING.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg)](https://www.typescriptlang.org/)

A complete, inventory-owned **fresh fruits and vegetables quick-commerce platform** built for **Guntur** and **Vijayawada, Andhra Pradesh**, architected for multi-city expansion.

> **Business model:** FreshBasket purchases produce directly from partner farmers, wholesalers, and local agricultural markets, stores & inspects inventory inside its own fulfilment hubs, and delivers directly to customers via authorised riders (target **10–30 minutes**, depending on hub distance, stock availability, and rider capacity). It is **not** a third-party seller marketplace.

---

## Monorepo Architecture

```
freshbasket/
├── apps/
│   ├── backend/              # NestJS 11 + Prisma 6 + PostgreSQL + Socket.IO + BullMQ + Swagger (port 4000)
│   ├── customer-web/         # Next.js 15 App Router + React 19 + Tailwind v4 + Motion (port 3000)
│   ├── admin-dashboard/      # Next.js 15 Ops, Analytics, Inventory & Audit Console (port 3001)
│   ├── warehouse-dashboard/  # Next.js 15 Picking, Weighing, QC & Packing Hub UI (port 3002)
│   └── rider-dashboard/      # Next.js 15 Mobile-First Rider PWA (port 3003)
├── packages/
│   ├── types/                # Shared domain enums, DTOs, order lifecycle & socket event types
│   ├── validation/           # Shared Zod validation schemas
│   ├── ui/                   # Brand logo, format helpers & Motion animation primitives
│   └── config/               # Shared TypeScript configs
├── infra/                    # Docker Compose (PostgreSQL + Redis)
├── docs/                     # Architecture, ERD, API, deployment, security & manual Git PR roadmap
└── .github/workflows/ci.yml  # CI pipeline (typecheck, test, build)
```

---

## Quick Start

### 1. Prerequisites
- Node.js >= 20 (`v24.16.0` verified in dev)
- `pnpm` >= 9
- PostgreSQL 16+ (local or via Docker Compose)
- Redis 7+ (optional; set `REDIS_ENABLED=true` to activate BullMQ background queues)

### 2. Configure Environment
```bash
cp .env.example .env
# Update DATABASE_URL, JWT secrets, and optional provider keys in .env
```

### 3. Start PostgreSQL & Redis (optional Docker)
```bash
docker compose -f infra/docker-compose.yml up -d
```

### 4. Install, Migrate & Seed
```bash
pnpm install
pnpm db:generate
pnpm db:push      # or pnpm db:migrate
pnpm db:seed
```

### 5. Run Applications
```bash
pnpm build:packages
pnpm dev:backend     # http://localhost:4000/api/v1  (Swagger: /api/docs)
pnpm dev:customer    # http://localhost:3000
pnpm dev:admin       # http://localhost:3001
pnpm dev:warehouse   # http://localhost:3002
pnpm dev:rider       # http://localhost:3003
```

---

## Development Seed Accounts

Created **only** by `prisma/seed.ts` for local testing. Password comes from `SEED_DEFAULT_PASSWORD` (default: `FreshBasket@123`).

| Role | Email | App |
| --- | --- | --- |
| `SUPER_ADMIN` | `admin@freshbasket.dev` | Admin Console (`:3001`) |
| `WAREHOUSE_MANAGER` | `warehouse@freshbasket.dev` | Warehouse Hub (`:3002`) |
| `RIDER` | `rider@freshbasket.dev` | Rider PWA (`:3003`) |
| `CUSTOMER` | `customer@freshbasket.dev` | Customer Storefront (`:3000`) |

---

## Key Features Implemented

- **Inventory-Owned Multi-City Engine:** Cities (`Guntur`, `Vijayawada`), pincode delivery zones, warehouses, city-specific delivery fee & min-order rules.
- **FEFO Batch Inventory & Ledger:** Every stock reservation, release, receive, damage write-off, and deduction writes an immutable `InventoryMovement` entry. Atomic conditional batch updates inside PostgreSQL transactions prevent overselling.
- **Freshness Passport:** Product pages display real batch metadata from the database (supplier, batch number, inspection grade, receiving date, fulfilment hub).
- **Live Order Tracking (No Fake Maps):** Real Socket.IO events update the 9-stage fulfilment timeline across customer, warehouse, and rider apps.
- **Server-Verified Payments:** Razorpay order creation & HMAC-SHA256 payment/webhook verification + optional COD.
- **AI Basket Helper:** Grounded strictly in live DB catalogue & stock—never invents prices or availability.
- **Opt-In Rider Privacy Controls:** GPS updates are gated behind both `isOnline` and explicit `locationOptIn`.
- **Full Documentation:** See [`docs/`](./docs/) for architecture, ERD, API reference, security policy, and manual PR roadmap.

---

## External Integrations Requiring Credentials

The platform runs end-to-end against PostgreSQL locally without external keys. To enable live third-party services, configure these keys in `.env`:
- **Razorpay:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- **Redis / BullMQ:** `REDIS_ENABLED=true`, `REDIS_URL`
- **Cloudinary:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Email / SMS / WhatsApp:** `SMTP_*`, `SMS_*`, `WHATSAPP_*`
- **Google Maps:** `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
- **AI Provider (optional LLM upgrade):** `AI_ASSISTANT_API_KEY`

---

## Testing
```bash
pnpm typecheck
pnpm test
pnpm build
```

## License
MIT — see [LICENSE](./LICENSE).
