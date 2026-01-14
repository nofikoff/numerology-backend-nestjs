# Node.js container for NestJS
FROM node:20-alpine

# Install system dependencies for Puppeteer/Chromium
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    fontconfig \
    ttf-freefont \
    font-noto \
    font-noto-emoji \
    ttf-dejavu \
    font-noto-cjk \
    curl

# Download and install custom fonts for beautiful PDF rendering
RUN mkdir -p /usr/share/fonts/truetype/custom && \
    curl -L "https://raw.githubusercontent.com/google/fonts/main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf" \
         -o /usr/share/fonts/truetype/custom/NotoSans-Variable.ttf && \
    curl -L "https://github.com/mozilla/twemoji-colr/releases/download/v0.7.0/Twemoji.Mozilla.ttf" \
         -o /usr/share/fonts/truetype/custom/TwemojiMozilla.ttf

# Copy fontconfig for emoji support
COPY ./docker/fonts/local.conf /etc/fonts/local.conf

# Update font cache
RUN fc-cache -f -v

# Set Puppeteer environment variables
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

WORKDIR /app

# Copy package files
COPY --chown=node:node package*.json ./
COPY --chown=node:node prisma ./prisma/

# Install all dependencies (including dev for build)
RUN npm ci

# Generate Prisma client
RUN npx prisma generate

# Copy application code
COPY --chown=node:node . .

# Build TypeScript
RUN npm run build

# Copy generated prisma client to dist for correct path resolution
RUN cp -r generated dist/

# Remove dev dependencies and set production mode
RUN npm prune --omit=dev
ENV NODE_ENV=production

# Change ownership of storage directories
RUN mkdir -p storage/app/pdfs storage/app/html && \
    chown -R node:node storage

USER node

EXPOSE 3000

CMD ["node", "dist/src/main"]
