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
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser \
    NODE_ENV=production

# Create app user
RUN addgroup -g 1000 -S app && \
    adduser -u 1000 -S app -G app

WORKDIR /app

# Copy package files
COPY --chown=app:app package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY --chown=app:app . .

# Build TypeScript
RUN npm run build

# Generate Prisma client
RUN npx prisma generate

# Change ownership of storage directories
RUN mkdir -p storage/app/pdfs storage/app/html && \
    chown -R app:app storage

USER app

EXPOSE 3000

CMD ["node", "dist/main"]
