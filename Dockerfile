# ---------- Stage 1: Build the React app ----------
FROM node:22-alpine AS builder

WORKDIR /app

# Copy lockfile first so npm install layer is cached
COPY package.json package-lock.json ./
RUN npm ci

# Copy source and build production bundle into /app/dist
COPY . .
RUN npm run build

# ---------- Stage 2: Serve static files with Nginx ----------
FROM nginx:1.27-alpine

# Remove default Nginx config and install ours
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy only the compiled static assets from Stage 1
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

