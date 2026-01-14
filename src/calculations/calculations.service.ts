import { Injectable, NotFoundException, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as path from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { CompatibilityCalculatorService } from '../numerology';
import { I18nService } from '../i18n';
import type { Calculation, Payment } from '../../generated/prisma';

@Injectable()
export class CalculationsService {
  constructor(
    private prisma: PrismaService,
    private calculator: CompatibilityCalculatorService,
    private configService: ConfigService,
    private i18n: I18nService,
  ) {}

  generateSecretCode(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  async createFreeCalculation(
    person1Date: string,
    person2Date: string,
    locale: string,
  ): Promise<Calculation> {
    const result = this.calculator.calculateCompatibility(
      person1Date,
      person2Date,
    );
    const secretCode = this.generateSecretCode();

    return this.prisma.calculation.create({
      data: {
        type: 'free',
        person1Date: new Date(person1Date),
        person2Date: new Date(person2Date),
        result: result as object,
        locale,
        secretCode,
      },
    });
  }

  async createPaidCalculation(
    person1Date: string,
    person2Date: string,
    tier: 'standard' | 'premium',
    locale: string,
  ): Promise<Calculation> {
    const result = this.calculator.calculateCompatibility(
      person1Date,
      person2Date,
    );
    const secretCode = this.generateSecretCode();

    return this.prisma.calculation.create({
      data: {
        type: tier,
        person1Date: new Date(person1Date),
        person2Date: new Date(person2Date),
        result: result as object,
        locale,
        secretCode,
      },
    });
  }

  async findById(id: bigint): Promise<Calculation | null> {
    return this.prisma.calculation.findUnique({
      where: { id },
      include: { payment: true },
    });
  }

  async findBySecretCode(secretCode: string): Promise<Calculation | null> {
    return this.prisma.calculation.findUnique({
      where: { secretCode },
      include: { payment: true },
    });
  }

  async updateEmail(id: bigint, email: string): Promise<Calculation> {
    return this.prisma.calculation.update({
      where: { id },
      data: { email },
    });
  }

  async updatePdfPath(id: bigint, pdfPath: string): Promise<Calculation> {
    return this.prisma.calculation.update({
      where: { id },
      data: { pdfPath },
    });
  }

  hasPdf(calculation: Calculation): boolean {
    return !!calculation.pdfPath;
  }

  getPdfUrl(calculation: Calculation): string {
    const appUrl = this.configService.get<string>(
      'app.url',
      'http://localhost:3000',
    );
    return `${appUrl}/api/v1/calculations/${calculation.secretCode}/pdf`;
  }

  getPdfFullPath(calculation: Calculation): string | null {
    if (!calculation.pdfPath) return null;
    const storagePath = this.configService.get<string>('app.storagePath', 'storage');
    return path.join(storagePath, 'app', calculation.pdfPath);
  }
}
