import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { I18nModule } from '../i18n';

@Module({
  imports: [I18nModule],
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}
