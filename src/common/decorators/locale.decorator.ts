import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

export const Locale = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return (
      (request.query.locale as string) ||
      (request.body?.locale as string) ||
      'en'
    );
  },
);
