import { Module } from '@nestjs/common';
import { PartnerController } from './partner.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { NumerologyModule } from '../numerology';
import { I18nModule } from '../i18n';
import { ApiKeysModule } from '../api-keys';

@Module({
  imports: [PrismaModule, NumerologyModule, I18nModule, ApiKeysModule],
  controllers: [PartnerController],
})
export class PartnerModule {}
