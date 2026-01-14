import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';

interface TranslationData {
  [key: string]: string | TranslationData;
}

@Injectable()
export class I18nService {
  private translations: Map<string, TranslationData> = new Map();
  private currentLocale: string;
  private readonly defaultLocale: string;
  private readonly supportedLocales: string[];

  constructor(private configService: ConfigService) {
    this.defaultLocale = this.configService.get(
      'numerology.locale.default',
      'en',
    );
    this.supportedLocales = this.configService.get(
      'numerology.locale.supported',
      ['en', 'ru', 'uk'],
    );
    this.currentLocale = this.defaultLocale;
    this.loadTranslations();
  }

  private loadTranslations(): void {
    const localesDir = path.join(__dirname, 'locales');

    for (const locale of this.supportedLocales) {
      const filePath = path.join(localesDir, `${locale}.json`);
      try {
        if (fs.existsSync(filePath)) {
          const content = fs.readFileSync(filePath, 'utf-8');
          this.translations.set(locale, JSON.parse(content));
        }
      } catch {
        console.warn(`Failed to load translations for locale: ${locale}`);
      }
    }
  }

  setLocale(locale: string): void {
    if (this.supportedLocales.includes(locale)) {
      this.currentLocale = locale;
    }
  }

  getLocale(): string {
    return this.currentLocale;
  }

  getSupportedLocales(): string[] {
    return this.supportedLocales;
  }

  trans(
    key: string,
    replacements?: Record<string, string | number>,
    locale?: string,
  ): string {
    const targetLocale = locale || this.currentLocale;
    const value = this.getNestedValue(key, targetLocale);

    if (value === null) {
      if (targetLocale !== this.defaultLocale) {
        return this.trans(key, replacements, this.defaultLocale);
      }
      return key;
    }

    if (replacements) {
      return this.applyReplacements(value, replacements);
    }

    return value;
  }

  private getNestedValue(key: string, locale: string): string | null {
    const data = this.translations.get(locale);
    if (!data) return null;

    const keys = key.split('.');
    let current: TranslationData | string | undefined = data;

    for (const k of keys) {
      if (typeof current !== 'object' || current === null) {
        return null;
      }
      current = current[k];
    }

    return typeof current === 'string' ? current : null;
  }

  private applyReplacements(
    value: string,
    replacements: Record<string, string | number>,
  ): string {
    let result = value;

    for (const [placeholder, replacement] of Object.entries(replacements)) {
      result = result.replace(
        new RegExp(`:${placeholder}`, 'g'),
        String(replacement),
      );
    }

    return result;
  }

  getSection(key: string, locale?: string): TranslationData | null {
    const targetLocale = locale || this.currentLocale;
    const data = this.translations.get(targetLocale);
    if (!data) return null;

    const keys = key.split('.');
    let current: TranslationData | string | undefined = data;

    for (const k of keys) {
      if (typeof current !== 'object' || current === null) {
        return null;
      }
      current = current[k];
    }

    return typeof current === 'object' ? current : null;
  }
}
