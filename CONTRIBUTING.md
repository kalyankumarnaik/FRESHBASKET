# Contributing to FreshBasket

Thank you for contributing to FreshBasket! Please review our full contributor workflow in [`docs/contribution.md`](./docs/contribution.md).

## Quick Summary
1. Branch from `main` using `feat/`, `fix/`, `test/`, `docs/`, or `chore/`.
2. Use Conventional Commits (e.g., `feat(orders): prevent overselling with FEFO guard`).
3. Keep PRs focused, well-tested, and free of secrets or `.env` files.
4. Run before opening a PR:
   ```bash
   pnpm build:packages
   pnpm typecheck
   pnpm test
   pnpm build
   ```
