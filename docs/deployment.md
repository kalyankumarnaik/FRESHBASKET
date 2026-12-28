# FreshBasket Deployment Guide

Recommended production topology uses separate managed services for the frontend apps, backend API, PostgreSQL, and Redis.

## Topology
| Component | Platform | Root Directory | Build Command |
| --- | --- | --- | --- |
| Customer Web | Vercel | `apps/customer-web` | `pnpm --filter @freshbasket/customer-web build` |
| Admin Dashboard | Vercel | `apps/admin-dashboard` | `pnpm --filter @freshbasket/admin-dashboard build` |
| Warehouse Dashboard | Vercel | `apps/warehouse-dashboard` | `pnpm --filter @freshbasket/warehouse-dashboard build` |
| Rider PWA | Vercel | `apps/rider-dashboard` | `pnpm --filter @freshbasket/rider-dashboard build` |
| Backend API + Socket.IO | Render / Railway / Fly.io | `apps/backend` | `pnpm build:packages && pnpm --filter @freshbasket/backend db:generate && pnpm --filter @freshbasket/backend build` |
| PostgreSQL | Managed Postgres (Neon / Supabase / Render) | — | — |
| Redis | Managed Redis (Upstash / Render Redis) | — | — |

## Backend Environment Checklist
Set these variables in your hosting platform (never in source control):
- `NODE_ENV=production`
- `PORT=4000`
- `DATABASE_URL` (pooled/SSL PostgreSQL URI)
- `REDIS_ENABLED=true` & `REDIS_URL` (for BullMQ background queues)
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET` (64-byte random hex each)
- `COOKIE_SECURE=true`
- `CORS_ORIGINS` (comma-separated exact HTTPS frontend origins)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Notification providers (`SMTP_*`, `SMS_*`, `WHATSAPP_*`) as activated

## Frontend Environment Checklist
For each Next.js app:
- `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api/v1`
- `NEXT_PUBLIC_SOCKET_URL=https://api.yourdomain.com`
- `NEXT_PUBLIC_SITE_URL=https://yourdomain.com` (customer-web)
- `NEXT_PUBLIC_RAZORPAY_KEY_ID` (public key ID only — never secret!)

## Database Migration Rollout
1. Run `pnpm --filter @freshbasket/backend exec prisma migrate deploy` as a release/pre-deploy command.
2. Never run `prisma db push --force-reset` in production.
3. Schedule automated daily PostgreSQL backups with point-in-time recovery.

## Post-Deploy Smoke Checks
1. `GET /api/v1/health` returns `{ status: "ok", database: "connected" }`.
2. Customer storefront loads `/products` with active city stock.
3. Login works across Customer, Admin, Warehouse, and Rider apps.
4. Razorpay webhook endpoint responds `200` on valid HMAC signature and `401` on invalid signature.
