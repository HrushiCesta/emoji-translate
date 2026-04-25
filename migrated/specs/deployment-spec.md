# Deployment Spec

## Local Run
```bash
cd migrated && npm install && npm run dev
```

## Dockerfile
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
RUN npm install -g serve
COPY --from=builder /app/dist ./dist
EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
```

## docker-compose.yml
```yaml
version: "3.9"
services:
  emoji-translate:
    build: .
    ports:
      - "5173:5173"
    environment: []
```

## Build Steps
1. `npm install` — install all dependencies (React, Vite, Vitest, Testing Library)
2. `npm run build` — Vite bundles the React app into `dist/`
3. The `dist/` folder is served statically by `serve` in the container

## CI/CD Guidance
- Trigger: on push to `main` / on pull request
- Build command: `cd migrated && npm install && npm run build`
- Test command: `cd migrated && npm install && npx vitest run`
- Deploy command: Build the Docker image and push to your registry, then deploy the container. No automated deploy target is configured — manual step.
