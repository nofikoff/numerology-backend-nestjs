import { Module, forwardRef } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';
import { StripeGateway } from './gateways/stripe.gateway';
import { MonobankGateway } from './gateways/monobank.gateway';
import { PrismaModule } from '../prisma/prisma.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [PrismaModule, forwardRef(() => QueueModule)],
  controllers: [PaymentsController],
  providers: [PaymentsService, StripeGateway, MonobankGateway],
  exports: [PaymentsService],
})
export class PaymentsModule {}
