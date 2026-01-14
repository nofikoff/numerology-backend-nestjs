import { Module } from '@nestjs/common';
import { CompatibilityCalculatorService } from './compatibility-calculator.service';

@Module({
  providers: [CompatibilityCalculatorService],
  exports: [CompatibilityCalculatorService],
})
export class NumerologyModule {}
