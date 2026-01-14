import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { I18nModule } from './i18n';
import { NumerologyModule } from './numerology';
import { ApiKeysModule } from './api-keys';
import { CommonModule } from './common';
import { CalculationsModule } from './calculations';
import { PaymentsModule } from './payments';
import { QueueModule } from './queue';
import { PdfModule } from './pdf';
import { MailModule } from './mail';
import { PartnerModule } from './partner';
import { appConfig, numerologyConfig, paymentConfig } from './config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, numerologyConfig, paymentConfig],
    }),
    PrismaModule,
    I18nModule,
    CommonModule,
    NumerologyModule,
    ApiKeysModule,
    CalculationsModule,
    PaymentsModule,
    QueueModule,
    PdfModule,
    MailModule,
    PartnerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
