import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../server.ts';

const app = createApp();
const hasDbEnv = Boolean(process.env.SQL_HOST && process.env.SQL_DB_NAME);

describe('API REST Security & Validation (always runnable)', () => {
  it('GET /api/public/health returns healthy status without exposing secrets', async () => {
    const res = await request(app).get('/api/public/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, service: 'recolecta-popayan' });
  });

  it('GET /api/admin/dashboard blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/admin/dashboard');
    expect(res.status).toBe(401);
  });

  it('POST /api/admin/schedules blocks unauthenticated requests with 401', async () => {
    const res = await request(app)
      .post('/api/admin/schedules')
      .send({ sectorId: 1 });
    expect(res.status).toBe(401);
  });

  it('GET /api/admin/dashboard blocks forged Bearer token with 401', async () => {
    const res = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', 'Bearer local.ZmFrZQ.invalidsig');
    expect(res.status).toBe(401);
  });

  it('POST /api/public/locate rejects invalid coordinates with 400', async () => {
    const res = await request(app)
      .post('/api/public/locate')
      .send({ lat: 'no-es-numero', lng: -76.61 });
    expect(res.status).toBe(400);
  });

  it('POST /api/public/locate reports outsideArea for coordinates outside Popayán', async () => {
    const res = await request(app)
      .post('/api/public/locate')
      .send({ lat: 4.711, lng: -74.0721 });
    expect(res.status).toBe(200);
    expect(res.body.matched).toBe(false);
    expect(res.body.outsideArea).toBe(true);
  });

  it('GET /api/usability/evaluations blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/usability/evaluations');
    expect(res.status).toBe(401);
  });

  it('POST /api/usability/evaluations validates payload bounds', async () => {
    const res = await request(app)
      .post('/api/usability/evaluations')
      .send({
        participantCode: 'CIU-01',
        task1FindSector: true,
        task2CheckSchedule: true,
        task3IdentifySource: true,
        task4InterpretMap: true,
        task5UnderstandMissingInfo: true,
        errorsCount: 0,
        durationSeconds: 30,
        easeScore: 99,
      });
    expect(res.status).toBe(400);
  });
});

describe.runIf(hasDbEnv)('API Integration against Cloud SQL PostgreSQL', () => {
  it('GET /api/public/sectors returns official Popayán PPSA sectors (Comunas 1-9, Plazas, Rural)', async () => {
    const res = await request(app).get('/api/public/sectors');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.sectors)).toBe(true);
    expect(res.body.sectors.length).toBeGreaterThanOrEqual(11);
    const officialComuna4 = res.body.sectors.find(
      (s: { code: string; isDemo: boolean }) => s.code === 'SEC-COM-04' && !s.isDemo
    );
    expect(officialComuna4).toBeDefined();
    expect(officialComuna4.verifiedScheduleCount).toBeGreaterThan(0);
  });

  it('GET /api/public/search returns matching Popayán neighborhoods and sectors', async () => {
    const res = await request(app).get('/api/public/search?q=Parque%20Caldas');
    expect(res.status).toBe(200);
    expect(
      res.body.neighborhoods.length + res.body.sectors.length
    ).toBeGreaterThan(0);
  });

  it('GET /api/public/sectors/:id hides unconfirmed schedules from citizens (Comuna 9)', async () => {
    const listRes = await request(app).get('/api/public/sectors');
    const pendingSector = listRes.body.sectors.find(
      (s: { code: string }) => s.code === 'SEC-COM-09'
    );
    expect(pendingSector).toBeDefined();

    const detailRes = await request(app).get(`/api/public/sectors/${pendingSector.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.schedules).toEqual([]);
    expect(detailRes.body.hasUnverifiedPending).toBe(true);
  });

  it('GET /api/public/sectors/:id handles rural sector without GIS geometry or confirmed schedule', async () => {
    const listRes = await request(app).get('/api/public/sectors');
    const ruralSector = listRes.body.sectors.find(
      (s: { code: string }) => s.code === 'SEC-RURAL-VEREDAS'
    );
    expect(ruralSector).toBeDefined();

    const detailRes = await request(app).get(`/api/public/sectors/${ruralSector.id}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.schedules).toEqual([]);
    expect(detailRes.body.geometry).toBeNull();
  });

  it('POST /api/public/locate matches Comuna 4 (Centro Histórico) coordinates without persisting PII', async () => {
    const res = await request(app)
      .post('/api/public/locate')
      .send({ lat: 2.4419, lng: -76.6063 });
    expect(res.status).toBe(200);
    expect(res.body.matched).toBe(true);
    expect(res.body.sectorName).toContain('Comuna 4');
  });
});
