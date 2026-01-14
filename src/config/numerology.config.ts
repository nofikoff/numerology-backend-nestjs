import { registerAs } from '@nestjs/config';

export enum CalculationType {
  FREE = 'free',
  STANDARD = 'standard',
  PREMIUM = 'premium',
  PARTNER = 'partner',
}

export interface PackageConfig {
  name: string;
  positionsCount: number;
  price: number;
  priceDisplay: string;
  features: {
    basicAnalysis: boolean;
    premiumInsights: boolean;
    extendedInterpretations: boolean;
    charts: boolean;
  };
  description: Record<string, string>;
}

export interface AnalysisLevel {
  name: string;
  description: string;
  positionsIncluded: number;
  features: string[];
}

export interface UnsuitablePatterns {
  composite: Record<number, number[]>;
  personal: Record<number, number[]>;
}

export interface NumerologyConfig {
  project: {
    name: string;
    description: {
      short: string;
      standard: string;
      premium: string;
    };
  };
  packages: {
    standard: PackageConfig;
    premium: PackageConfig;
  };
  analysisLevels: Record<CalculationType, AnalysisLevel>;
  locale: {
    default: string;
    fallback: string;
    supported: string[];
  };
  analysis: {
    standardPositions: number;
    premiumPositions: number;
    freePositions: number;
  };
  unsuitablePatterns: UnsuitablePatterns;
}

export default registerAs(
  'numerology',
  (): NumerologyConfig => ({
    project: {
      name: process.env.NUMEROLOGY_PROJECT_NAME || 'Numerology Report',
      description: {
        short:
          process.env.NUMEROLOGY_PROJECT_DESC_SHORT ||
          'Numerology compatibility report',
        standard:
          'Detailed numerology compatibility report with %d positions analysis',
        premium:
          'Premium numerology compatibility report with full %d positions analysis',
      },
    },

    packages: {
      standard: {
        name: 'Standard',
        positionsCount: 7,
        price: parseInt(process.env.CALCULATION_PRICE_STANDARD || '1900', 10),
        priceDisplay: process.env.CALCULATION_PRICE_STANDARD_DISPLAY || '$19',
        features: {
          basicAnalysis: true,
          premiumInsights: false,
          extendedInterpretations: false,
          charts: false,
        },
        description: {
          en: 'Standard Analysis (7 positions)',
          ru: 'Стандартный анализ (7 позиций)',
          uk: 'Стандартний аналіз (7 позицій)',
        },
      },
      premium: {
        name: 'Premium',
        positionsCount: 12,
        price: parseInt(process.env.CALCULATION_PRICE_PREMIUM || '4900', 10),
        priceDisplay: process.env.CALCULATION_PRICE_PREMIUM_DISPLAY || '$49',
        features: {
          basicAnalysis: true,
          premiumInsights: true,
          extendedInterpretations: true,
          charts: true,
        },
        description: {
          en: 'Premium Analysis (9 positions + additional data)',
          ru: 'Премиум анализ (9 позиций + дополнительные данные)',
          uk: 'Преміум аналіз (9 позицій + додаткові дані)',
        },
      },
    },

    analysisLevels: {
      [CalculationType.FREE]: {
        name: 'Free Analysis',
        description: 'Basic compatibility numbers and simple interpretation',
        positionsIncluded: 3,
        features: [
          'Basic compatibility score',
          'Simple number meanings',
          'Limited insights',
        ],
      },
      [CalculationType.STANDARD]: {
        name: 'Standard Analysis',
        description: 'Comprehensive analysis with relationship insights',
        positionsIncluded: 7,
        features: [
          'Full compatibility matrix',
          'Personal analysis for both individuals',
          'Relationship dynamics',
          'Professional insights',
          'Advanced PDF reports',
        ],
      },
      [CalculationType.PREMIUM]: {
        name: 'Premium Analysis',
        description: 'Complete numerological analysis with advanced features',
        positionsIncluded: 12,
        features: [
          'Complete numerological breakdown',
          'Color therapy recommendations',
          'Detailed relationship advice',
          'Timeline predictions',
          'Compatibility scoring',
          'Premium PDF with charts',
        ],
      },
      [CalculationType.PARTNER]: {
        name: 'Partner Analysis',
        description: 'Full partner access with complete analysis',
        positionsIncluded: 12,
        features: [
          'Complete numerological breakdown',
          'API access',
          'White-label options',
          'Priority support',
          'All premium features',
        ],
      },
    },

    locale: {
      default: process.env.NUMEROLOGY_LOCALE || 'en',
      fallback: process.env.NUMEROLOGY_FALLBACK_LOCALE || 'en',
      supported: ['en', 'ru', 'uk'],
    },

    analysis: {
      standardPositions: 7,
      premiumPositions: 9,
      freePositions: 3,
    },

    unsuitablePatterns: {
      composite: {
        1: [4, 6, 10, 13, 20, 22],
        2: [2, 5, 6, 7, 12, 13, 15, 22],
        3: [4, 5, 12, 15, 20],
        4: [5, 10, 12, 16, 19],
        5: [4, 12, 15, 20],
        6: [2, 12, 13, 16],
      },
      personal: {
        1: [6, 10, 13, 16, 19],
        2: [16],
        3: [6, 7, 10, 12, 13, 15, 16, 18, 20],
        4: [1, 4, 11, 16, 20, 22],
        5: [6, 7, 8, 10, 12, 13, 15, 16, 18, 20, 22],
        6: [4, 7, 13, 20],
      },
    },
  }),
);
