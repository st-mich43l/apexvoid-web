FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
ARG SITE_ENV=preview
ARG SITE_URL
ARG APP_VERSION
ARG REVISION
ARG CREATED
# package.json is the version authority; a label that disagrees fails the build.
RUN [ -z "$APP_VERSION" ] || [ "$APP_VERSION" = "$(node -p 'require("./package.json").version')" ] \
  || { echo "APP_VERSION=$APP_VERSION does not match package.json" >&2; exit 1; }
RUN SITE_ENV="$SITE_ENV" SITE_URL="$SITE_URL" REVISION="$REVISION" CREATED="$CREATED" pnpm build

FROM nginxinc/nginx-unprivileged:alpine AS runtime
USER root
RUN apk upgrade --no-cache
USER 101
ARG APP_VERSION
ARG REVISION
ARG CREATED
LABEL org.opencontainers.image.title="ApexVoid Web" org.opencontainers.image.version="$APP_VERSION" \
  org.opencontainers.image.revision="$REVISION" org.opencontainers.image.created="$CREATED"
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
STOPSIGNAL SIGQUIT
