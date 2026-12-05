#!/bin/sh
# =============================================================================
# Point d'entree des conteneurs PHP de NtemCloud.
# - attend PostgreSQL lorsque WAIT_FOR_DB=true ;
# - applique les migrations lorsque RUN_MIGRATIONS=true ;
# - transmet ensuite la main a la commande demandee (php-fpm, horizon, etc.).
# =============================================================================
set -eu

if [ "${WAIT_FOR_DB:-false}" = "true" ]; then
    echo "Attente de PostgreSQL sur ${DB_HOST}:${DB_PORT}..."
    until pg_isready -h "${DB_HOST}" -p "${DB_PORT}" -U "${DB_USERNAME}" -d "${DB_DATABASE}" >/dev/null 2>&1; do
        sleep 2
    done
    echo "PostgreSQL est pret."
fi

if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
    echo "Application des migrations..."
    php artisan migrate --force --no-interaction
fi

exec "$@"
