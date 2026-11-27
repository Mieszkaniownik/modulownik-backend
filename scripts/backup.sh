#!/usr/bin/env bash
#
# Back up the Modułownik database and the uploads volume.
#
# Requires a pg_dump client whose major version matches the Postgres server
# (pg_dump refuses to run against a newer server).
#
# Usage:   ./scripts/backup.sh [output-dir]
# Restore: see scripts/restore.sh and docs/BACKUP.md
#
set -euo pipefail

OUT_DIR="${1:-./backups}"
STAMP="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT_DIR"

: "${DATABASE_URL:?DATABASE_URL must be set}"

DB_FILE="$OUT_DIR/modulownik-db-$STAMP.sql.gz"
UPLOADS_FILE="$OUT_DIR/modulownik-uploads-$STAMP.tar.gz"
DB_TMP="$DB_FILE.partial"
UPLOADS_TMP="$UPLOADS_FILE.partial"

cleanup() {
  rm -f "$DB_TMP" "$UPLOADS_TMP"
}
trap cleanup EXIT

echo "→ Dumping database…"
pg_dump --no-owner --no-privileges "$DATABASE_URL" | gzip > "$DB_TMP"

echo "→ Verifying database dump…"
gunzip -t "$DB_TMP"
mv "$DB_TMP" "$DB_FILE"

if [ -d "uploads" ]; then
  echo "→ Archiving uploads…"
  tar -czf "$UPLOADS_TMP" uploads
  mv "$UPLOADS_TMP" "$UPLOADS_FILE"
else
  echo "→ No uploads directory, skipping."
  UPLOADS_FILE=""
fi

echo "✓ Backup complete:"
echo "   $DB_FILE ($(du -h "$DB_FILE" | cut -f1))"
if [ -n "$UPLOADS_FILE" ]; then
  echo "   $UPLOADS_FILE ($(du -h "$UPLOADS_FILE" | cut -f1))"
fi

# Keep only the 7 most recent database dumps.
ls -1t "$OUT_DIR"/modulownik-db-*.sql.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
ls -1t "$OUT_DIR"/modulownik-uploads-*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
