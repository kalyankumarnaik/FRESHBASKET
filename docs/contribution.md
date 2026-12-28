# Contributing to FreshBasket

Thank you for helping improve FreshBasket!

## Development Workflow
1. Fork or branch from `main` using a descriptive prefix:
   - `feat/<scope>` — new feature
   - `fix/<scope>` — bug fix
   - `test/<scope>` — unit, integration, or E2E tests
   - `docs/<scope>` — documentation updates
   - `chore/<scope>` — tooling, config, CI
2. Keep pull requests focused and atomic — one logical change per PR.
3. Follow Conventional Commits (`feat(orders): ...`, `fix(cart): ...`, `test(payments): ...`).

## Code Quality Rules
- TypeScript `strict` mode must pass across all workspace packages and apps.
- Never commit secrets, `.env` files, API keys, or hardcoded production credentials.
- All inventory mutations must execute inside a Prisma transaction and emit an `InventoryMovement` ledger record.
- Never trust frontend-only payment responses; always verify gateway signatures server-side.
- Do not fabricate certifications, farm origins, live GPS tracks, or confidence claims.
- Respect `prefers-reduced-motion` for all UI animations.

## Before Opening a PR
```bash
pnpm build:packages
pnpm typecheck
pnpm test
pnpm build
```

## Review Checklist
- [ ] New API endpoints have Zod/DTO validation, Swagger tags, and RBAC guards where required.
- [ ] Frontend screens handle loading, empty, error, and success states.
- [ ] Mobile, tablet, and desktop layouts are responsive with zero horizontal overflow.
- [ ] Relevant tests and documentation are updated.
