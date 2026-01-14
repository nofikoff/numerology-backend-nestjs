import { Module, forwardRef } from '@nestjs/common';
import { CalculationsController } from './calculations.controller';
import { CalculationsService } from './calculations.service';
import { PaymentsModule } from '../payments/payments.module';
import { PdfModule } from '../pdf';
import { QueueModule } from '../queue/queue.module';
import { NumerologyModule } from '../numerology/numerology.module';

@Module({
  imports: [
    forwardRef(() => PaymentsModule),
    forwardRef(() => PdfModule),
    QueueModule,
    NumerologyModule,
  ],
  controllers: [CalculationsController],
  providers: [CalculationsService],
  exports: [CalculationsService],
})
export class CalculationsModule {}
