# Numerology Compatibility API

A high-performance REST API built with NestJS for calculating numerological compatibility between two people based on their birth dates. The system generates detailed PDF reports with personalized interpretations in multiple languages.

## Project Overview

This project demonstrates a complete migration from Laravel to NestJS, maintaining 100% API compatibility while modernizing the architecture. It showcases advanced backend development skills including:

- Complex algorithmic calculations (numerology matrix generation)
- PDF generation with Puppeteer/Chromium
- Multi-language support (i18n)
- Payment gateway integrations (Stripe, Monobank)
- Asynchronous job processing with Bull queues
- Production-ready Docker deployment

## Key Features

### Numerological Calculation Engine

The core algorithm generates a **compatibility matrix** consisting of 4 composites, each containing 13 positions derived from the birth dates:

1. **General Composite** - Overall compatibility assessment
2. **Physical Composite** - Physical and intimate compatibility
3. **Emotional Composite** - Emotional resonance between partners
4. **Spiritual Composite** - Spiritual and intellectual harmony

Each position is calculated through a proprietary algorithm that:
- Converts dates to numerical values using digit collapse
- Generates position values through cross-multiplication
- Collapses results to the 1-22 range (Tarot arcana mapping)
- Detects "reversed" positions for nuanced interpretations

### Report Tiers

| Tier | Positions | Description |
|------|-----------|-------------|
| Free | 3 | General composite overview |
| Standard | 8 | All composites, basic interpretation |
| Premium | 13 | Full analysis with detailed descriptions |

### PDF Generation

The system generates beautiful PDF reports using:
- **Puppeteer** with headless Chromium for HTML-to-PDF conversion
- Custom **HTML templates** with embedded CSS styling
- **Variable fonts** (Noto Sans) for consistent cross-platform rendering
- **Emoji support** (Twemoji Mozilla) for decorative elements

### Multi-language Support

Full i18n implementation supporting:
- English (en)
- Ukrainian (uk)
- Russian (ru)

Translations cover:
- API messages and errors
- PDF report content
- Position titles and descriptions (78 unique entries per language)

## Technical Architecture

```
src/
├── calculations/      # Main API module
├── numerology/        # Core calculation algorithm
├── payments/          # Payment processing
│   └── gateways/      # Stripe, Monobank implementations
├── pdf/               # PDF generation service
├── queue/             # Bull job processors
├── i18n/              # Translation service
├── partner/           # Partner API (X-API-Key auth)
├── webhooks/          # Payment webhook handlers
├── prisma/            # Database service
├── common/            # Guards, interceptors, validators
└── config/            # Configuration modules
```

## API Endpoints

### Public API (`/api/v1`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/calculate/free` | Create free calculation |
| POST | `/calculate/paid` | Create paid calculation |
| GET | `/calculations/:id` | Get calculation details |
| GET | `/calculations/:secretCode/pdf` | Download PDF report |
| GET | `/calculations/:secretCode/preview` | HTML preview |
| POST | `/calculations/send-email` | Send report via email |
| GET | `/payments/:id/status` | Check payment status |
| POST | `/webhooks/:gateway` | Payment webhook handler |

### Partner API (`/api/partner`)

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/calculate` | Create partner calculation |
| GET | `/usage` | Get API key usage statistics |

### Documentation

- **Swagger UI**: `/api/docs` - Interactive API documentation

## Technology Stack

### Core
- **NestJS** - Progressive Node.js framework
- **TypeScript** - Strict mode enabled
- **Prisma 7** - Next-generation ORM with MariaDB adapter

### Infrastructure
- **Docker** - Containerized deployment
- **Redis** - Caching and queue backend
- **MariaDB** - Primary database
- **Nginx** - Reverse proxy

### Processing
- **Bull** - Redis-based job queues
- **Puppeteer** - Headless browser automation
- **Nodemailer** - Email delivery

### Payments
- **Stripe** - International payments
- **Monobank** - Ukrainian payment gateway with ECDSA signature verification

### Quality
- **Jest** - Unit and integration testing
- **Swagger/OpenAPI** - API documentation
- **class-validator** - DTO validation

## Most Challenging Aspects

### 1. Prisma 7 Migration

Prisma 7 introduced breaking changes requiring:
- Driver adapter pattern (`@prisma/adapter-mariadb`) instead of direct URL configuration
- New configuration approach via `prisma.config.ts`
- Updated client initialization patterns

### 2. Numerology Algorithm

The compatibility calculation algorithm required careful implementation:
- Precise date-to-number conversion with proper digit collapse
- Cross-multiplication matrix generation
- Position reversal detection logic
- Edge case handling for "master numbers" (11, 22)

### 3. PDF Generation in Docker

Chromium PDF generation in Alpine Linux containers required:
- Custom font installation for consistent rendering
- Memory configuration (`shm_size: 2gb`) for Chromium
- Sandbox disabling for container environments
- COLR/CPAL emoji font format (Twemoji Mozilla) for correct PDF emoji rendering

### 4. Payment Gateway Integration

Monobank integration includes:
- ECDSA signature verification using Monobank's public key
- Invoice creation and status tracking
- Webhook processing with cryptographic validation

## Local Development

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Start development server
npm run start:dev

# Run tests
npm run test
```

## Docker Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker logs app.numerology-nestjs

# Push database schema
npx prisma db push
```

## Environment Variables

```env
# Database
DATABASE_URL=mysql://user:password@host:3306/database

# Application
APP_URL=http://localhost:3000
FRONTEND_URL=http://localhost:8080
ALLOWED_FRONTEND_DOMAINS=localhost

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Payments
PAYMENT_GATEWAY=monobank
STRIPE_SECRET=sk_test_xxx
MONOBANK_TOKEN=xxx
```

## Performance Considerations

- **Connection pooling** via MariaDB adapter (10 connections default)
- **Queue-based PDF generation** to avoid blocking requests
- **HTML caching** for repeated PDF generations
- **Efficient database queries** with Prisma's query optimization

## Security Features

- Input validation with class-validator
- SQL injection prevention via Prisma ORM
- CORS configuration with domain whitelisting
- API key authentication for partner endpoints
- Webhook signature verification for payments

## License

MIT
