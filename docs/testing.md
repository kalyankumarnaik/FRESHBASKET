# FreshBasket Testing Guide

## Test Layers
1. **Unit Tests (Jest — `apps/backend/src/**/*.spec.ts`)**  
   Tests core business invariants in isolation with mocked Prisma/config dependencies:
   - `auth.service.spec.ts` — duplicate email rejection, password validation, refresh token revocation
   - `catalog.service.spec.ts` — discount calculations, stock aggregation, filtering & sorting
   - `cart.service.spec.ts` — oversell prevention, coupon eligibility thresholds, free-delivery math
   - `orders.service.spec.ts` — empty cart guard, FEFO insufficient-stock rollback, cancellation RBAC & status locks
   - `payments.service.spec.ts` — HMAC-SHA256 Razorpay payment verification, tampered signature rejection, webhook verification
   - `inventory.service.spec.ts` — negative stock prevention, damage write-off accounting, ledger balance recording
   - `assistant.controller.spec.ts` — budget clamping and live inventory grounding

2. **API Integration Tests (Supertest — `apps/backend/test/app.e2e-spec.ts`)**  
   Validates NestJS HTTP pipeline wiring (global prefix `/api/v1`, health endpoint, public vs guarded routes, validation errors).

3. **Browser E2E Smoke Tests (Playwright — `apps/customer-web/e2e/storefront.spec.ts`)**  
   Exercises homepage rendering, navigation to `/products`, search bar interaction, `/assistant`, `/subscriptions`, and mobile viewport layout.

## Commands
```bash
# Backend unit tests
pnpm test

# Backend coverage report
pnpm --filter @freshbasket/backend test:cov

# Backend Supertest E2E suite
pnpm test:e2e

# Playwright customer storefront smoke tests (start customer-web on :3000 first)
pnpm --filter @freshbasket/customer-web exec playwright test
```

## Critical Acceptance Criteria
- No overselling when requested quantity exceeds available batch stock.
- Invalid Razorpay signatures never mark an order `PAYMENT_CONFIRMED`.
- Customers cannot view or cancel another customer's order.
- Warehouse stock adjustments never drive `availableQty` below `0`.
- Rider location updates require both `isOnline=true` and `locationOptIn=true`.
- All 5 apps compile cleanly via `tsc` and `next build` / `nest build`.
