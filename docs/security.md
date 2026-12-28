# Security Policy & Controls

- **Password hashing:** `bcryptjs` (salt rounds: 10) for all accounts.
- **Tokens:** Short-lived JWT access tokens (`15m`) + rotating DB-backed SHA-256 hashed refresh tokens (`7d`) with revocation on logout/refresh.
- **RBAC:** `@Roles()` + `RolesGuard` enforce strict role checks across admin, warehouse, procurement, and rider endpoints.
- **Validation:** Shared Zod schemas validate API request bodies before DB writes; Prisma parameterizes all SQL queries.
- **HTTP hardening:** `helmet`, strict CORS origins from `CORS_ORIGINS`, and global rate limiting (`@nestjs/throttler`: 120 req/min).
- **Payments:** Razorpay payment verification & webhooks use HMAC-SHA256 against server-only secrets.
- **Rider Privacy:** Location updates fail unless both `isOnline` and explicit `locationOptIn` are true.
- **Secrets:** Never commit `.env`; `.env.example` holds placeholder values only.
