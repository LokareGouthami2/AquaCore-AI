#!/bin/sh
set -e

# Applies any pending migrations before the app starts serving traffic.
# Safe to run on every container start — a no-op if the schema is already
# up to date. If this ever needs to be skipped (e.g. a read-replica
# container), set SKIP_MIGRATIONS=1.
if [ "$SKIP_MIGRATIONS" != "1" ]; then
  echo "Applying database migrations..."
  ./node_modules/.bin/prisma migrate deploy
fi

exec "$@"
