#!/bin/bash

DB_HOST="${PGHOST:?Set PGHOST}"
DB_PORT="${PGPORT:-5432}"
DB_USER="${PGUSER:-postgres}"
DB_NAME="${PGDATABASE:-railway}"
: "${PGPASSWORD:?Set PGPASSWORD}"

export PGPASSWORD

cd /workspaces/naioshfit/saas/migrations/central

echo "Applying central database migrations..."
echo ""

for file in *.sql; do
  echo "=== Applying $file ==="
  psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$file" 2>&1
  if [ $? -eq 0 ]; then
    echo "✓ $file applied successfully"
  else
    echo "✗ $file failed (may already exist)"
  fi
  echo ""
done

echo "Migration complete!"
echo ""
echo "Verifying tables..."
psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -c "\dt" 2>&1
