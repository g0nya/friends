import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

// End-to-end smoke test: the app boots and public endpoints behave.
// Requires DATABASE_URL + REDIS_URL (provided by CI services).
describe('Events (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('GET /api/v1/health -> 200 ok', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/v1/events -> 200 paginated', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/events');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body).toHaveProperty('total');
  });

  it('POST /api/v1/events -> 401 without auth', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/events')
      .send({ title: 'x' });
    expect(res.status).toBe(401);
  });

  it('rejects invalid query params (validation pipe)', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/events?pageSize=9999');
    expect(res.status).toBe(400);
  });
});
