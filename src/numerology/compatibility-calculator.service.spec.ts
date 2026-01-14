import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { CompatibilityCalculatorService } from './compatibility-calculator.service';
import { I18nService } from '../i18n';

describe('CompatibilityCalculatorService', () => {
  let service: CompatibilityCalculatorService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CompatibilityCalculatorService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, defaultValue?: unknown) => {
              if (key === 'numerology.unsuitablePatterns') {
                return {
                  singleComposite: [],
                  twoComposites: [],
                  threeComposites: [],
                  fourComposites: [],
                };
              }
              return defaultValue;
            }),
          },
        },
        {
          provide: I18nService,
          useValue: {
            trans: jest.fn((key: string) => key),
            setLocale: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CompatibilityCalculatorService>(CompatibilityCalculatorService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getDateNumber', () => {
    it('should convert date to DateNumber', () => {
      const result = service.getDateNumber('1990-05-15');
      expect(result).toHaveProperty('d');
      expect(result).toHaveProperty('m');
      expect(result).toHaveProperty('y');
    });

    it('should collapse day number correctly', () => {
      const result = service.getDateNumber('1990-01-25');
      // Day 25 is already <= 22, no collapse needed except first sum
      expect(result.d).toBeGreaterThanOrEqual(1);
      expect(result.d).toBeLessThanOrEqual(22);
    });

    it('should handle single digit days', () => {
      const result = service.getDateNumber('1990-01-05');
      expect(result.d).toBe(5);
    });
  });

  describe('collapseNumbers', () => {
    it('should return numbers 1-22 unchanged', () => {
      expect(service.collapseNumbers(1)).toBe(1);
      expect(service.collapseNumbers(11)).toBe(11);
      expect(service.collapseNumbers(22)).toBe(22);
    });

    it('should collapse numbers above 22', () => {
      // Algorithm collapses until number is 1-22
      const result23 = service.collapseNumbers(23);
      const result44 = service.collapseNumbers(44);
      expect(result23).toBeGreaterThanOrEqual(1);
      expect(result23).toBeLessThanOrEqual(22);
      expect(result44).toBeGreaterThanOrEqual(1);
      expect(result44).toBeLessThanOrEqual(22);
    });

    it('should handle large numbers', () => {
      const result = service.collapseNumbers(99);
      expect(result).toBeGreaterThanOrEqual(1);
      expect(result).toBeLessThanOrEqual(22);
    });
  });

  describe('getComposite', () => {
    it('should generate all 12 positions', () => {
      const x = { d: 5, m: 1, y: 10 };
      const y = { d: 3, m: 6, y: 12 };

      const composite = service.getComposite(x, y);

      // Check all 12 positions exist
      for (let i = 1; i <= 12; i++) {
        expect(composite[i]).toBeDefined();
        expect(composite[i].number).toBeGreaterThanOrEqual(1);
        expect(composite[i].number).toBeLessThanOrEqual(22);
      }
    });

    it('should calculate position 1 correctly (d1 + d2)', () => {
      const x = { d: 5, m: 1, y: 10 };
      const y = { d: 3, m: 6, y: 12 };

      const composite = service.getComposite(x, y);

      expect(composite[1].number).toBe(8); // 5+3 = 8
    });
  });

  describe('calculateCompatibility', () => {
    it('should return 4 composites', () => {
      const result = service.calculateCompatibility('1990-05-15', '1992-08-20');

      expect(result).toHaveProperty('composite1');
      expect(result).toHaveProperty('composite2');
      expect(result).toHaveProperty('composite3');
      expect(result).toHaveProperty('composite4');
    });

    it('should return date information', () => {
      const result = service.calculateCompatibility('1990-05-15', '1992-08-20');

      expect(result.person1Date).toBe('1990-05-15');
      expect(result.person2Date).toBe('1992-08-20');
      expect(result.person1Number).toBeDefined();
      expect(result.person2Number).toBeDefined();
    });

    it('should be deterministic', () => {
      const result1 = service.calculateCompatibility('1990-05-15', '1992-08-20');
      const result2 = service.calculateCompatibility('1990-05-15', '1992-08-20');

      expect(result1.composite1[1].number).toBe(result2.composite1[1].number);
      expect(result1.composite2[1].number).toBe(result2.composite2[1].number);
    });
  });
});
