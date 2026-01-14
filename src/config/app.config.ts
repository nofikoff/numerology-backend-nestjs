import { registerAs } from '@nestjs/config';

export interface AppConfig {
  env: string;
  url: string;
  frontendUrl: string;
  allowedFrontendDomains: string[];
  storagePath: string;
  chromiumPath: string;
  redis: {
    host: string;
    port: number;
  };
  mail: {
    host: string;
    port: number;
    user: string;
    pass: string;
    from: string;
  };
  openai: {
    apiKey: string;
  };
}

export default registerAs(
  'app',
  (): AppConfig => ({
    env: process.env.NODE_ENV || 'development',
    url: process.env.APP_URL || 'http://localhost:3000',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:8080',
    allowedFrontendDomains: (
      process.env.ALLOWED_FRONTEND_DOMAINS || 'localhost'
    ).split(','),
    storagePath: process.env.STORAGE_PATH || 'storage',
    chromiumPath: process.env.CHROMIUM_PATH || '/usr/bin/chromium-browser',

    redis: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
    },

    mail: {
      host: process.env.MAIL_HOST || 'smtp.mailtrap.io',
      port: parseInt(process.env.MAIL_PORT || '587', 10),
      user: process.env.MAIL_USER || '',
      pass: process.env.MAIL_PASS || '',
      from: process.env.MAIL_FROM || 'noreply@numerology-api.com',
    },

    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
    },
  }),
);
