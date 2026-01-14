import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { ApiKeysService } from './api-keys.service';

export const API_KEY_PERMISSION = 'api_key_permission';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private apiKeysService: ApiKeysService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKeyHeader = request.headers['x-api-key'] as string | undefined;

    if (!apiKeyHeader) {
      throw new UnauthorizedException({
        success: false,
        message: 'API key required',
      });
    }

    const apiKey = await this.apiKeysService.findByKey(apiKeyHeader);

    if (!apiKey || !this.apiKeysService.isValid(apiKey)) {
      throw new UnauthorizedException({
        success: false,
        message: 'Invalid API key',
      });
    }

    const requiredPermission = this.reflector.get<string>(
      API_KEY_PERMISSION,
      context.getHandler(),
    );

    if (
      requiredPermission &&
      !this.apiKeysService.hasPermission(apiKey, requiredPermission)
    ) {
      throw new ForbiddenException({
        success: false,
        message: 'Insufficient permissions',
      });
    }

    await this.apiKeysService.updateUsage(apiKey, request.ip);

    // Attach api key to request for use in controllers
    (request as Request & { apiKey: typeof apiKey }).apiKey = apiKey;

    return true;
  }
}
