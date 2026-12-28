# FreshBasket Installation & Local Development Guide

This guide walks through setting up the complete FreshBasket monorepo locally on Windows, macOS, or Linux.

## Prerequisites
- **Node.js** `>= 20.0.0` (tested on `v24.16.0`)
- **pnpm** `>= 9.0.0` (tested on `12.15.0`)
- **PostgreSQL** `16+` (local PostgreSQL 18 or Docker Compose)
- **Redis** `7+` (optional — enables BullMQ background queues when `REDIS_ENABLED=true`)
- **Git** (optional for manual version control)

## 1. Install Dependencies
```bash
pnpm install
```
> **Windows / Corporate CA note:** If `prisma generate` fails with `unable to verify the first certificate`, set:
> ```powershell
> $env:NODE_OPTIONS = "--use-system-ca"
> ```

## 2. Configure Environment Variables
```bash
cp .env.example .env
```
Edit `.env` with your local `DATABASE_URL` and strong randomly generated `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` values. Never commit `.env` to Git.

## 3. Start PostgreSQL (and Optional Redis)
Using Docker Compose:
```bash
docker compose -f infra/docker-compose.yml up -d
```
Or point `DATABASE_URL` to your locally installed PostgreSQL service and create the `freshbasket` database:
```sql
CREATE DATABASE freshbasket;
```

## 4. Generate Prisma Client, Apply Schema & Seed
```bash
pnpm db:generate
pnpm db:push      # or `pnpm db:migrate` for versioned SQL migrations
pnpm db:seed
```

## 5. Build Shared Workspace Packages
```bash
pnpm build:packages
```

## 6. Start the Applications
Run each app in its own terminal (or run the subset you need):
```bash
pnpm dev:backend     # http://localhost:4000/api/v1  (Swagger: http://localhost:4000/api/docs)
pnpm dev:customer    # http://localhost:3000
pnpm dev:admin       # http://localhost:3001
pnpm dev:warehouse   # http://localhost:3002
pnpm dev:rider       # http://localhost:3003
```

## 7. Verify Everything Runs
- Backend health check: `GET http://localhost:4000/api/v1/health`
- Swagger OpenAPI explorer: `http://localhost:4000/api/docs`
- Customer homepage: `http://localhost:3000`
- Admin console: `http://localhost:3001`
- Warehouse hub: `http://localhost:3002`
- Rider PWA: `http://localhost:3003`

## Default Local Seed Accounts
Passwords come from `SEED_DEFAULT_PASSWORD` (default `FreshBasket@123`). Use these **only** in local development:
- `admin@freshbasket.dev` (`SUPER_ADMIN`)
- `warehouse@freshbasket.dev` (`WAREHOUSE_MANAGER`)
- `rider@freshbasket.dev` (`RIDER`)
- `customer@freshbasket.dev` (`CUSTOMER`)
