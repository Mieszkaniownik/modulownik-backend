# Backups, restore and monitoring

## Backups (C14)

`scripts/backup.sh` dumps the Postgres database (gzip) and archives the
`uploads/` volume. It keeps the 7 most recent copies of each.

> The `pg_dump` client must be the **same major version as the server** (it
> refuses to dump a newer server). On Ubuntu install `postgresql-client-17`
> from the PGDG apt repository when the server is Postgres 17.

```bash
DATABASE_URL=postgresql://... ./scripts/backup.sh /var/backups/modulownik
```

Schedule it with cron (daily at 03:15):

```cron
15 3 * * * cd /srv/modulownik-backend && DATABASE_URL=postgresql://... ./scripts/backup.sh /var/backups/modulownik >> /var/log/modulownik-backup.log 2>&1
```

Store backups on a different disk/host than the database. The dump is gzipped
and integrity-checked (`gunzip -t`) by the script.

## Restore (tested)

Restore into a **fresh, empty** database (the dump recreates the schema; it does
not drop existing objects). Verified in the workspace: backup → restore into a
scratch database → row counts match the source, with no errors.

```bash
# 1. Stop the backend to avoid writes during restore.
# 2. Restore into an empty database (or a scratch one first):
DATABASE_URL=postgresql://... ./scripts/restore.sh \
  /var/backups/modulownik/modulownik-db-YYYYMMDD-HHMMSS.sql.gz \
  /var/backups/modulownik/modulownik-uploads-YYYYMMDD-HHMMSS.tar.gz
# 3. Run migrations to be safe, then start the backend:
npx prisma migrate deploy
```

If you must restore over a live database, drop and recreate it first, or dump
with `pg_dump --clean --if-exists`.

Always test a restore on a scratch database before relying on a backup.

## Monitoring (C16)

The backend exposes an unauthenticated health probe:

```
GET /api/health
→ 200 {"status":"ok","db":"up","timestamp":"..."}
→ 503 if the database is unreachable
```

Point an external blackbox probe (e.g. Grafana Synthetic Monitoring / blackbox
exporter) at `https://<domain>/api/health`, and alert on non-200 for 2 minutes.
The backend is behind `trust proxy 1`, so logs should record the real client IP
from `CF-Connecting-IP` / `X-Forwarded-For`.
