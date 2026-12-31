# FreshBasket — Repository Metadata Audit Report

**Repository:** [https://github.com/kalyankumarnaik/FRESHBASKET](https://github.com/kalyankumarnaik/FRESHBASKET)  
**Branch:** `main`  
**Generated:** `2026-12-30T05:53:58.3016176Z`  

## 1. Target Scorecard

| Metric | Target | Verified Actual | Status |
| --- | --- | --- | --- |
| Meaningful Code LOC | 5,000+ | **12388** | Achieved |
| Docs & CI Lines | — | **697** | Documented |
| Git Commits on `main` | 100+ | **129** | Achieved |
| Merged Pull Requests | 100+ | **128** | Achieved |
| External Metadata Repo Rating | 6.0+ | **Not measured** | External tool not installed in environment |

> **Honesty note:** No synthetic or estimated Metadata Repo rating is claimed here. Run your external evaluator against this repository to obtain the official score.

## 2. Package & App Breakdown

| Package / Folder | Tracked Files | Non-Empty LOC | Size (KB) |
| --- | --- | --- | --- |
| `apps/backend` | 61 | 6458 | 232.5 |
| `apps/customer-web` | 51 | 3816 | 14664.3 |
| `apps/admin-dashboard` | 12 | 651 | 26.1 |
| `docs` | 13 | 532 | 46.5 |
| `apps/warehouse-dashboard` | 9 | 480 | 19.4 |
| `apps/rider-dashboard` | 10 | 461 | 17.6 |
| `packages/ui` | 6 | 417 | 10.9 |
| `packages/types` | 3 | 310 | 7.7 |
| `root` | 9 | 268 | 281.1 |
| `packages/validation` | 3 | 141 | 5.5 |
| `packages/config` | 4 | 54 | 1.2 |
| `infra` | 2 | 38 | 1.1 |
| `.github` | 1 | 30 | 0.8 |

## 3. File Breakdown by Extension

| Extension | Files | Non-Empty LOC |
| --- | --- | --- |
| `.ts` | 71 | 6133 |
| `.tsx` | 30 | 5346 |
| `.prisma` | 1 | 794 |
| `.md` | 14 | 623 |
| `.json` | 23 | 454 |
| `.css` | 4 | 82 |
| `.yml` | 2 | 65 |
| `.example` | 1 | 51 |
| `.gitignore` | 1 | 33 |
| `.mjs` | 5 | 30 |
| `(no-ext)` | 1 | 17 |
| `.webmanifest` | 1 | 9 |
| `.yaml` | 2 | 9 |
| `.prettierrc` | 1 | 7 |
| `.sql` | 1 | 3 |
| `.jpg` | 26 | 0 |

## 4. Architecture Summary

- **Tracked repository files:** 184
- **Prisma models:** 36
- **Prisma enums:** 14
- **REST API endpoints:** 73 (see [api-endpoints.md](./api-endpoints.md))
- **Local image asset files:** 26
- **Backend unit test specs:** 7 (last run: 7/7 suites, 20/20 tests passed)
- **E2E test specs:** 2 (Supertest + Playwright)

## 5. Contributors & Git Range

- **First commit:** `24ea0f3|2026-12-28 11:58:42 +0530|chore(workspace): initialize pnpm monorepo and shared tsconfig presets`
- **Latest commit:** `2be5fc0|2026-12-28 17:11:36 +0530|docs: add atomic PR and commit roadmap (#128)`
- **Contributors:** 128	Kalyan Kumar Naik Ramavath, 1	Ramavath kalyan kumar naik

## 6. Generated Output Files

- [repo-metadata.json](./repo-metadata.json) — Machine-readable snapshot
- [pr-history.json](./pr-history.json) & [pr-history.md](./pr-history.md) — All merged GitHub PRs
- [file-inventory.csv](./file-inventory.csv) — Per-file path, package, size, and LOC inventory
- [api-endpoints.md](./api-endpoints.md) — Extracted REST endpoint catalog

## 7. Known Remaining Items Before Production Launch

- Configure real `.env` credentials (`DATABASE_URL`, Razorpay, Redis/BullMQ, Cloudinary, SMTP/SMS/WhatsApp, Google Maps).
- Run `pnpm db:push` / `prisma migrate deploy` and `pnpm db:seed` against target PostgreSQL database.
- Replace shared fallback basket/category photos on secondary SKUs with unique licensed produce photos.
- Install `eslint` devDependency if lint rules should run during `next build`.
