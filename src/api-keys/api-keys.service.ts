import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { ApiKey } from '../../generated/prisma';

@Injectable()
export class ApiKeysService {
  constructor(private prisma: PrismaService) {}

  async findByKey(key: string): Promise<ApiKey | null> {
    return this.prisma.apiKey.findUnique({
      where: { key },
    });
  }

  async findActive(): Promise<ApiKey[]> {
    return this.prisma.apiKey.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
      },
    });
  }

  isValid(apiKey: ApiKey): boolean {
    if (!apiKey.isActive) {
      return false;
    }

    if (apiKey.expiresAt && apiKey.expiresAt < new Date()) {
      return false;
    }

    return true;
  }

  hasPermission(apiKey: ApiKey, permission: string): boolean {
    if (!this.isValid(apiKey)) {
      return false;
    }

    const permissions = (apiKey.permissions as string[]) ?? [];
    return permissions.includes(permission) || permissions.includes('*');
  }

  async updateUsage(apiKey: ApiKey, ip?: string): Promise<void> {
    await this.prisma.apiKey.update({
      where: { id: apiKey.id },
      data: {
        usageCount: { increment: 1 },
        lastUsedAt: new Date(),
        lastUsedIp: ip ?? null,
      },
    });
  }
}
