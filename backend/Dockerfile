# syntax=docker/dockerfile:1.7
# =============================================================================
# Image de l'API Laravel 11 (PHP 8.3) + cible nginx pour le service web.
# =============================================================================

FROM php:8.3-fpm-alpine AS app

# Dependances systeme necessaires aux extensions PHP et aux clients PostgreSQL.
RUN apk add --no-cache --virtual .build-deps \
        $PHPIZE_DEPS \
        postgresql-dev \
        icu-dev \
        libzip-dev \
        oniguruma-dev \
        freetype-dev \
        libjpeg-turbo-dev \
        libpng-dev \
        linux-headers \
    && apk add --no-cache \
        bash \
        git \
        curl \
        unzip \
        postgresql-client \
        icu-libs \
        libzip \
        libpng \
        freetype \
        libjpeg-turbo \
        oniguruma \
        netcat-openbsd \
    && docker-php-ext-configure gd --with-freetype --with-jpeg \
    && docker-php-ext-install -j"$(nproc)" \
        bcmath \
        gd \
        intl \
        opcache \
        pcntl \
        pdo_pgsql \
        pgsql \
        sockets \
        zip \
    && pecl install redis \
    && docker-php-ext-enable redis \
    && apk del .build-deps

# Composer officiel.
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Configuration PHP de production (securite et performances).
COPY docker/php.ini /usr/local/etc/php/conf.d/99-ntemcloud.ini

# Installation des dependances PHP sans les scripts (le code n'est pas encore copie).
COPY composer.json composer.lock ./
RUN composer install \
        --no-dev \
        --no-interaction \
        --no-scripts \
        --no-autoloader \
        --prefer-dist

# Code applicatif.
COPY . .

RUN composer dump-autoload --optimize --no-dev --no-scripts \
    && php artisan storage:link --no-interaction \
    && mkdir -p storage/app/public storage/framework/cache storage/framework/sessions \
        storage/framework/views storage/logs bootstrap/cache \
    && chown -R www-data:www-data storage bootstrap/cache

# Point d'entree commun (attente de la base, migrations, puis commande).
COPY docker/entrypoint.sh /usr/local/bin/ntemcloud-entrypoint
RUN chmod +x /usr/local/bin/ntemcloud-entrypoint

FROM app AS api

EXPOSE 9000

HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --retries=5 \
    CMD nc -z 127.0.0.1 9000 || exit 1

ENTRYPOINT ["ntemcloud-entrypoint"]
CMD ["php-fpm"]

# Cible nginx : sert le dossier public de Laravel et transmet le PHP a l'API.
FROM nginx:1.27-alpine AS web

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=app /var/www/html/public /var/www/html/public

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
    CMD wget -qO- http://127.0.0.1/up >/dev/null 2>&1 || exit 1
