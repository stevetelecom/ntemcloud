# syntax=docker/dockerfile:1.7
# =============================================================================
# Console Angular 18 : build de production puis service statique nginx.
# =============================================================================

FROM node:20-alpine AS build

WORKDIR /app

# Installation deterministe des dependances.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# Code source puis build Angular de production.
COPY . .
RUN npm run build -- --configuration production

# Image finale : nginx non privilegie, sans Node.
FROM nginx:1.27-alpine AS runtime

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/frontend/browser /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
    CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1
