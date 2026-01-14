import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { StripeGateway } from './gateways/stripe.gateway';
import { MonobankGateway } from './gateways/monobank.gateway';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PaymentsController],
  providers: [PaymentsService, StripeGateway, MonobankGateway],
  exports: [PaymentsService],
})
export class PaymentsModule {}
