import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { I18nModule } from './i18n';
import { NumerologyModule } from './numerology';
import { ApiKeysModule } from './api-keys';
import { appConfig, numerologyConfig, paymentConfig } from './config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, numerologyConfig, paymentConfig],
    }),
    PrismaModule,
    I18nModule,
    NumerologyModule,
    ApiKeysModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
