#!/usr/bin/env bash
#
# Restore a Modułownik backup created by scripts/backup.sh.
#
# Usage: ./scripts/restore.sh <db-dump.sql.gz> [uploads.tar.gz]
#
# WARNING: this replaces the current data in the target database.
set -euo pipefail

DB_FILE="${1:?Usage: restore.sh <db-dump.sql.gz> [uploads.tar.gz]}"
UPLOADS_FILE="${2:-}"

: "${DATABASE_URL:?DATABASE_URL must be set}"

if [ ! -f "$DB_FILE" ]; then
  echo "Database dump not found: $DB_FILE" >&2
  exit 1
fi

echo "→ Restoring database from $DB_FILE…"
gunzip -c "$DB_FILE" | psql "$DATABASE_URL"

if [ -n "$UPLOADS_FILE" ] && [ -f "$UPLOADS_FILE" ]; then
  echo "→ Restoring uploads from $UPLOADS_FILE…"
  tar -xzf "$UPLOADS_FILE"
fi

echo "✓ Restore complete."
