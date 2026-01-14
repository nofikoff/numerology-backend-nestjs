import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  describe('/api/v1/calculate/free (POST)', () => {
    it('should return validation error for missing dates', () => {
      return request(app.getHttpServer())
        .post('/api/v1/calculate/free')
        .send({})
        .expect(400);
    });

    it('should return validation error for invalid date format', () => {
      return request(app.getHttpServer())
        .post('/api/v1/calculate/free')
        .send({
          person1_date: 'invalid',
          person2_date: '1992-08-20',
        })
        .expect(400);
    });
  });

  describe('/api/v1/calculations/:secretCode/pdf (GET)', () => {
    it('should return 400 for invalid secret code format', () => {
      return request(app.getHttpServer())
        .get('/api/v1/calculations/invalid/pdf')
        .expect(400);
    });
  });

  describe('/api/partner/calculate (POST)', () => {
    it('should return 401 without API key', () => {
      return request(app.getHttpServer())
        .post('/api/partner/calculate')
        .send({
          person1_date: '1990-05-15',
          person2_date: '1992-08-20',
        })
        .expect(401);
    });

    it('should return 401 with invalid API key', () => {
      return request(app.getHttpServer())
        .post('/api/partner/calculate')
        .set('X-API-Key', 'invalid-key')
        .send({
          person1_date: '1990-05-15',
          person2_date: '1992-08-20',
        })
        .expect(401);
    });
  });

  describe('/api/partner/usage (GET)', () => {
    it('should return 401 without API key', () => {
      return request(app.getHttpServer())
        .get('/api/partner/usage')
        .expect(401);
    });
  });
});
