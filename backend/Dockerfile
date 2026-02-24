FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache curl
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json tsconfig.json ./
COPY src ./src
RUN npm install -g tsx
EXPOSE 3001
CMD ["tsx", "src/server.ts"]
