# GODI 2.0 — production image (local / self-hosted). On Vercel the app deploys without Docker.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci || npm install

FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3001 GODI_AUTO_SETUP=true
COPY --from=build /app ./
EXPOSE 3001
CMD ["npx", "next", "start", "-p", "3001"]
