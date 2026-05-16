# Stage 1: build
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

COPY . .
RUN npm run build

# Stage 2: serve
FROM nginx:1.27.0-alpine

COPY --from=builder /app/build /usr/share/nginx/html
COPY .env.example /usr/share/nginx/html/.env
COPY nginx-custom.conf /etc/nginx/conf.d/default.conf

RUN apk add --no-cache nodejs npm && npm i -g runtime-env-cra

WORKDIR /usr/share/nginx/html
EXPOSE 3000

CMD ["/bin/sh", "-c", "runtime-env-cra && nginx -g \"daemon off;\""]
