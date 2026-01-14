import { Module } from '@nestjs/common';
import { PdfService } from './pdf.service';
import { NumerologyModule } from '../numerology';
import { I18nModule } from '../i18n';

@Module({
  imports: [NumerologyModule, I18nModule],
  providers: [PdfService],
  exports: [PdfService],
})
export class PdfModule {}
