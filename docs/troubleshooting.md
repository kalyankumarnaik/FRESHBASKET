# Troubleshooting Guide

## Common Issues

### 1. `prisma generate` fails with certificate error on Windows
```
reason: unable to verify the first certificate; try running Node.js with --use-system-ca
```
**Fix:** Run with Node's system CA store enabled:
```powershell
$env:NODE_OPTIONS = "--use-system-ca"
pnpm --filter @freshbasket/backend db:generate
```

### 2. `ERR_PNPM_IGNORED_BUILDS` on `pnpm install`
**Fix:** Approve the required native/engine build scripts once:
```bash
pnpm approve-builds
```
Allow `@prisma/client`, `@prisma/engines`, `prisma`, `sharp`, and `msgpackr-extract`.

### 3. Backend starts with "PostgreSQL connection deferred"
**Fix:** Ensure PostgreSQL is running and `DATABASE_URL` in `.env` matches your host, port, username, password, and database name (`freshbasket`). Test via `GET /api/v1/health`.

### 4. Customer web shows empty deals or products
**Fix:** Start the NestJS backend (`pnpm dev:backend`), ensure PostgreSQL has been pushed & seeded (`pnpm db:push && pnpm db:seed`), and verify `NEXT_PUBLIC_API_URL` points to `http://localhost:4000/api/v1`.

### 5. Razorpay checkout reports "awaiting credentials"
**Fix:** Set real Razorpay test/live keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) in `.env` and restart the backend. Server-side HMAC verification is intentionally blocked when placeholder values remain.

### 6. `node` not recognized in a fresh Windows shell
**Fix:** Add Node.js to your shell session `PATH`:
```powershell
$env:Path = "C:\Program Files\nodejs;" + $env:Path
```

### 7. Redis queue warnings on local startup
**Info:** Expected when `REDIS_ENABLED=false`. Notifications persist directly to PostgreSQL without crashing. Set `REDIS_ENABLED=true` and start Redis via Docker Compose to activate BullMQ background queues.
