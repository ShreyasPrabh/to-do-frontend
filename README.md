# To-Do Frontend (React + Vite + Nginx)

Standalone frontend repository for the To-Do app. Pairs with [`to-do-backend`](https://github.com/ShreyasPrabh/to-do-backend).

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to `http://127.0.0.1:8000` (start `to-do-backend` locally first).

## Local Checks (same as CI)

```bash
npm run lint
npm run build
```

## Docker Image (CI/CD)

This repo uses a multi-stage `Dockerfile`:
1. Stage 1 (`node:22-alpine`) builds the production React bundle (`dist/`).
2. Stage 2 (`nginx:1.27-alpine`) serves `dist/` and proxies `/api/` to `http://backend:8000`.

On every push to `main`, `.github/workflows/ci-cd.yml`:
1. Runs `npm ci`, `npm run lint`, and `npm run build`.
2. Builds and pushes `ghcr.io/shreyasprabh/to-do-frontend:latest` (and `:<commit-sha>`).
3. *(Optional)* Updates only the `frontend` container on AWS EC2 when the `deploy:` job is uncommented.

