import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import { Request } from 'express';
import type { ApiKey } from '../../generated/prisma';
import { API_KEY_PERMISSION } from './api-key.guard';

export const CurrentApiKey = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): ApiKey | undefined => {
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { apiKey?: ApiKey }>();
    return request.apiKey;
  },
);

export const RequirePermission = (permission: string) =>
  SetMetadata(API_KEY_PERMISSION, permission);
