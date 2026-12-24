# Build stage
FROM oven/bun:1 AS builder

WORKDIR /app

# Copy package files
COPY package.json bun.lock ./

# Install dependencies
RUN bun install --frozen-lockfile

# Copy source files
COPY . .

# Build args for Vite environment variables
ARG VITE_BLOG_API_URL
ARG VITE_BUCKET_URL
ARG VITE_API_URL
ENV VITE_BLOG_API_URL=$VITE_BLOG_API_URL
ENV VITE_BUCKET_URL=$VITE_BUCKET_URL
ENV VITE_API_URL=$VITE_API_URL

# Check bundled meshes and interaction geometry before publishing the build
RUN bun test tests && bun run build

# Production stage
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Tabs opened before a deploy may still request the previous warehouse
# assets and vinyl when the visitor reaches them. Keep the aliases private.
RUN cd /usr/share/nginx/html/assets && mkdir -p /srv/warehouse && \
    ln -s "$PWD"/warehouse-*.glb /srv/warehouse/warehouse.glb && \
    ln -s "$PWD"/footprint-*.png /srv/warehouse/footprint.png && \
    ln -s "$PWD"/temple-*.mp3 /srv/warehouse/temple.mp3 && \
    test -s /srv/warehouse/warehouse.glb && test -s /srv/warehouse/footprint.png && test -s /srv/warehouse/temple.mp3

# Copy custom nginx config for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
