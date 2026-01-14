import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { CalculationsService } from './calculations.service';
import { PrismaService } from '../prisma/prisma.service';
import { CompatibilityCalculatorService } from '../numerology';
import { I18nService } from '../i18n';

describe('CalculationsService', () => {
  let service: CalculationsService;
  let prismaService: PrismaService;

  const mockCalculation = {
    id: BigInt(1),
    type: 'free',
    person1Date: new Date('1990-05-15'),
    person2Date: new Date('1992-08-20'),
    result: { composite1: {}, composite2: {}, composite3: {}, composite4: {} },
    locale: 'en',
    secretCode: 'abc123def456',
    pdfPath: null,
    email: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    apiKeyId: null,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CalculationsService,
        {
          provide: PrismaService,
          useValue: {
            calculation: {
              create: jest.fn().mockResolvedValue(mockCalculation),
              findUnique: jest.fn().mockResolvedValue(mockCalculation),
              update: jest.fn().mockResolvedValue(mockCalculation),
            },
          },
        },
        {
          provide: CompatibilityCalculatorService,
          useValue: {
            calculateCompatibility: jest.fn().mockReturnValue({
              composite1: {},
              composite2: {},
              composite3: {},
              composite4: {},
            }),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('http://localhost:3000'),
          },
        },
        {
          provide: I18nService,
          useValue: {
            trans: jest.fn((key: string) => key),
            setLocale: jest.fn(),
            getLocale: jest.fn().mockReturnValue('en'),
          },
        },
      ],
    }).compile();

    service = module.get<CalculationsService>(CalculationsService);
    prismaService = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateSecretCode', () => {
    it('should generate a 32-character hex string', () => {
      const code = service.generateSecretCode();
      expect(code).toHaveLength(32);
      expect(/^[a-f0-9]{32}$/.test(code)).toBe(true);
    });

    it('should generate unique codes', () => {
      const code1 = service.generateSecretCode();
      const code2 = service.generateSecretCode();
      expect(code1).not.toBe(code2);
    });
  });

  describe('createFreeCalculation', () => {
    it('should create a free calculation', async () => {
      const result = await service.createFreeCalculation(
        '1990-05-15',
        '1992-08-20',
        'en',
      );

      expect(prismaService.calculation.create).toHaveBeenCalled();
      expect(result).toEqual(mockCalculation);
    });
  });

  describe('findById', () => {
    it('should find calculation by ID', async () => {
      const result = await service.findById(BigInt(1));

      expect(prismaService.calculation.findUnique).toHaveBeenCalledWith({
        where: { id: BigInt(1) },
        include: { payment: true },
      });
      expect(result).toEqual(mockCalculation);
    });
  });

  describe('findBySecretCode', () => {
    it('should find calculation by secret code', async () => {
      const result = await service.findBySecretCode('abc123def456');

      expect(prismaService.calculation.findUnique).toHaveBeenCalledWith({
        where: { secretCode: 'abc123def456' },
        include: { payment: true },
      });
      expect(result).toEqual(mockCalculation);
    });
  });

  describe('hasPdf', () => {
    it('should return false when no pdfPath', () => {
      const result = service.hasPdf({ ...mockCalculation, pdfPath: null });
      expect(result).toBe(false);
    });

    it('should return true when pdfPath exists', () => {
      const result = service.hasPdf({ ...mockCalculation, pdfPath: '/path/to/pdf' });
      expect(result).toBe(true);
    });
  });

  describe('getPdfUrl', () => {
    it('should return correct PDF URL', () => {
      const result = service.getPdfUrl({ ...mockCalculation, secretCode: 'abc123' });
      expect(result).toBe('http://localhost:3000/api/v1/calculations/abc123/pdf');
    });
  });
});
