import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { Request } from 'express';
import { I18nService } from '../../i18n';

@Injectable()
export class LocaleInterceptor implements NestInterceptor {
  constructor(private i18n: I18nService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();

    // Check locale from query, body, or header
    const locale =
      (request.query.locale as string) ||
      (request.body?.locale as string) ||
      (request.headers['accept-language'] as string)?.split(',')[0]?.trim();

    if (locale && this.i18n.getSupportedLocales().includes(locale)) {
      this.i18n.setLocale(locale);
    }

    return next.handle();
  }
}
