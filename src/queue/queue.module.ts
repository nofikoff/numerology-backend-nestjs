import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PdfGenerationProcessor } from './processors/pdf-generation.processor';
import { EmailProcessor } from './processors/email.processor';
import { PaymentWebhookProcessor } from './processors/payment-webhook.processor';
import { PrismaModule } from '../prisma/prisma.module';
import { PdfModule } from '../pdf';
import { MailModule } from '../mail';
import { NumerologyModule } from '../numerology';

export const QUEUE_NAMES = {
  PDF_GENERATION: 'pdf-generation',
  EMAIL: 'email',
  PAYMENT_WEBHOOK: 'payment-webhook',
} as const;

@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        redis: {
          host: configService.get<string>('REDIS_HOST', 'localhost'),
          port: configService.get<number>('REDIS_PORT', 6379),
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.PDF_GENERATION },
      { name: QUEUE_NAMES.EMAIL },
      { name: QUEUE_NAMES.PAYMENT_WEBHOOK },
    ),
    PrismaModule,
    forwardRef(() => PdfModule),
    forwardRef(() => MailModule),
    NumerologyModule,
  ],
  providers: [PdfGenerationProcessor, EmailProcessor, PaymentWebhookProcessor],
  exports: [BullModule],
})
export class QueueModule {}
