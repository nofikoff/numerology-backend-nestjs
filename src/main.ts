import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create(AppModule, {
    rawBody: true,
  });

  const configService = app.get(ConfigService);
  const appUrl = configService.get<string>('app.url', 'http://localhost:3000');
  const frontendUrl = configService.get<string>('app.frontendUrl', 'http://localhost:8080');
  const allowedDomains = configService.get<string[]>('app.allowedFrontendDomains', ['localhost']);

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      try {
        const originHost = new URL(origin).hostname;
        const isAllowed = allowedDomains.some(
          (domain) => originHost === domain || originHost.endsWith(`.${domain}`),
        );

        if (isAllowed) {
          callback(null, true);
        } else {
          logger.warn(`CORS blocked request from: ${origin}`);
          callback(new Error('Not allowed by CORS'), false);
        }
      } catch {
        callback(new Error('Invalid origin'), false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'Accept-Language'],
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Numerology Compatibility API')
    .setDescription('API for calculating numerology compatibility between two people')
    .setVersion('1.0')
    .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'X-API-Key')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  app.enableShutdownHooks();

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`Application is running on: ${appUrl}`);
  logger.log(`Frontend URL: ${frontendUrl}`);
  logger.log(`Swagger documentation: ${appUrl}/api/docs`);
}
bootstrap();
