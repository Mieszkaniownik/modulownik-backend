# Modułownik: backend

NestJS + Prisma + PostgreSQL API for **Modułownik**, a community platform for
student dormitories (Campus → Dorm → Floor → Module → Room). The frontend lives
in the [`modulownik-frontend`](../modulownik-frontend) repository.

## Stack

- NestJS 11 (Express), Prisma 6, PostgreSQL, Socket.IO
- Auth: JWT (short-lived), email verification + password reset (nodemailer)
- Security: `helmet`, global rate limiting (`@nestjs/throttler`), module/group
  authorization guards, hardened image uploads (`sharp`)

## What it does

Around each floor's **module** (a group of rooms) it provides: a feed, events, a
marketplace, chat, chores, shopping lists, shared expenses / invoices /
settlements, food sharing, issue reports, reviews, groups and local alerts, plus
a points system and a moderation/admin area.

## Local setup

```bash
npm ci
cp .env.example .env         # fill in DATABASE_URL, JWT_SECRET, SMTP_*, APP_URL
npx prisma generate
npx prisma migrate deploy    # or `migrate dev` when changing the schema
npx prisma db seed           # demo campuses/dorms/users/content
npm run start:dev            # http://localhost:3000/api
```

Seed accounts (development only): `admin@modulownik.pl` / `password123` and
`jan.kowalski@student.pwr.edu.pl` / `password123`.

Email (verification, password reset) is sent over SMTP; in development point
`SMTP_HOST`/`SMTP_PORT` at Mailpit (or any local SMTP catcher).

## Scripts

```bash
npm run start:dev   # watch mode
npm run build       # compile to dist/
npm run lint        # eslint (must pass)
npm run typecheck   # tsc --noEmit
npm test            # unit tests (incl. money logic)
npm run test:e2e    # e2e tests (uses DATABASE_URL_TEST)
```

## Configuration

See `.env.example`. Notable variables:

| Variable              | Purpose                                                        |
| --------------------- | -------------------------------------------------------------- |
| `DATABASE_URL`        | Postgres connection string                                     |
| `JWT_SECRET`          | signing secret, **required**, ≥ 32 chars in production        |
| `JWT_EXPIRES_IN`      | access-token lifetime (default `15m`)                          |
| `CORS_ORIGIN`         | comma-separated allowed origins (falls back to `FRONTEND_URL`) |
| `APP_URL`             | public URL used in verification/reset emails                   |
| `SMTP_*`, `MAIL_FROM` | outgoing mail                                                  |
| `PORT`                | listen port (default `3000`)                                   |

## Security model (highlights)

- Email verification required before login; hashed, single-use reset tokens.
- Global + per-route rate limiting keyed on the real client IP
  (`CF-Connecting-IP` → `X-Forwarded-For` → `req.ip`, `trust proxy 1`).
- `helmet` security headers on every response.
- `MembershipService` / `ModuleMembershipGuard` restrict module-scoped resources;
  bans are enforced in the JWT strategy so active tokens stop working.
- Uploads: magic-byte check, re-encode to WebP (strips EXIF), per-user + global
  quota, ownership checks, served with `nosniff` + `default-src 'none'`.
- Account self-service: full data export and account deletion (`/account/*`).

## Operations

- Health probe: `GET /api/health` (200/503).
- Backups: `scripts/backup.sh` / `scripts/restore.sh`, see [`docs/BACKUP.md`](docs/BACKUP.md).
- Exposure (tunnel, firewall, Cloudflare Access): [`docs/EXPOSURE.md`](docs/EXPOSURE.md).

## Testing

Unit tests cover the finance money logic (expense splits, net balances, settlement
suggestions). E2E tests cover auth (unverified login) and cross-module
authorization (403). CI runs lint, typecheck, unit, e2e and build on every PR.
