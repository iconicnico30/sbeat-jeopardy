#!/bin/sh
set -e

cd /var/www/html

# Use APP_KEY from the environment when set (recommended on Render).
# Otherwise make one for this run. Pages opened before a restart will need a refresh.
if [ -z "$APP_KEY" ]; then
    APP_KEY="$(php artisan key:generate --show)"
    export APP_KEY
fi

mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
