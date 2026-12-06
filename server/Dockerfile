# Stage 1: Build the project
FROM node:20-alpine AS builder

WORKDIR /build

# Copy package files and install dependencies
COPY package*.json ./

RUN npm ci

# Copy the rest of the source code and build the project
COPY . .

RUN npm run build
RUN npm prune --omit=dev

# Stage 2: Production runtime with non-root user and language toolchains
FROM node:20-alpine AS runner

RUN apk add --no-cache python3 openjdk17-jdk

WORKDIR /app

# Copy compiled app, assets, and production dependencies
COPY --from=builder --chown=node:node /build/dist dist/
COPY --from=builder --chown=node:node /build/public public/
COPY --from=builder --chown=node:node /build/data data/
COPY --from=builder --chown=node:node /build/node_modules ./node_modules
COPY --from=builder --chown=node:node /build/package*.json ./

ENV NODE_ENV=production
USER node

EXPOSE 3000

CMD ["npm", "run", "start"]
