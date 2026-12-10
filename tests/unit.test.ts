import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  POPAYAN_CENTER,
  haversineDistanceKm,
  isPointInGeoJsonPolygon,
  isWithinPopayanArea,
} from '../src/lib/geo.ts';
import {
  hashPassword,
  isSafeHttpUrl,
  signLocalSessionToken,
  verifyLocalSessionToken,
  verifyPassword,
} from '../src/lib/security.ts';
import {
  csvImportRowSchema,
  scheduleSchema,
  sourceSchema,
  usabilityEvaluationSchema,
} from '../src/lib/validation.ts';

const originalSessionSecret = process.env.SESSION_SECRET;
beforeAll(() => {
  process.env.SESSION_SECRET = randomBytes(48).toString('base64url');
});
afterAll(() => {
  if (originalSessionSecret === undefined) delete process.env.SESSION_SECRET;
  else process.env.SESSION_SECRET = originalSessionSecret;
});

describe('Geospatial utilities (Popayán GIS)', () => {
  it('accepts coordinates inside Popayán urban bounds', () => {
    expect(isWithinPopayanArea(POPAYAN_CENTER.lat, POPAYAN_CENTER.lng)).toBe(true);
    expect(isWithinPopayanArea(2.458, -76.61)).toBe(true);
  });

  it('rejects coordinates outside Popayán urban bounds', () => {
    expect(isWithinPopayanArea(4.711, -74.0721)).toBe(false); // Bogotá
    expect(isWithinPopayanArea(Number.NaN, -76.61)).toBe(false);
  });

  it('computes accurate Haversine distance', () => {
    const d = haversineDistanceKm(2.4448, -76.6147, 2.4548, -76.6147);
    expect(d).toBeGreaterThan(1.0);
    expect(d).toBeLessThan(1.2);
  });

  it('detects point inside and outside GeoJSON polygon', () => {
    const square = [
      [
        [-76.618, 2.44],
        [-76.609, 2.44],
        [-76.609, 2.448],
        [-76.618, 2.448],
        [-76.618, 2.44],
      ],
    ];
    expect(isPointInGeoJsonPolygon(2.444, -76.613, square)).toBe(true);
    expect(isPointInGeoJsonPolygon(2.46, -76.613, square)).toBe(false);
  });
});

describe('Security utilities (scrypt, HMAC session, URL sanitization)', () => {
  it('hashes and verifies passwords with scrypt', () => {
    const hash = hashPassword('ClaveSegura2026!');
    expect(hash).toContain(':');
    expect(verifyPassword('ClaveSegura2026!', hash)).toBe(true);
    expect(verifyPassword('ClaveIncorrecta', hash)).toBe(false);
  });

  it('signs and verifies local HMAC session tokens', () => {
    const token = signLocalSessionToken({
      userId: 10,
      uid: 'local-admin-test',
      email: 'admin@popayan.local',
    });
    expect(token.startsWith('local.')).toBe(true);
    const decoded = verifyLocalSessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.email).toBe('admin@popayan.local');

    // Token manipulado debe fallar
    const tampered = `${token.slice(0, -4)}aaaa`;
    expect(verifyLocalSessionToken(tampered)).toBeNull();
  });

  it('blocks unsafe URL schemes (XSS prevention)', () => {
    expect(isSafeHttpUrl('https://popayan.gov.co/documento.pdf')).toBe(true);
    expect(isSafeHttpUrl('http://ejemplo.org')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });
});

describe('Zod validation schemas (Fuentes, Horarios, CSV, Usabilidad)', () => {
  it('validates valid schedule and rejects malformed time formats', () => {
    const ok = scheduleSchema.safeParse({
      sectorId: 1,
      routeId: 2,
      sourceId: 3,
      daysOfWeek: ['Lunes', 'Miércoles'],
      timeStart: '06:00',
      timeEnd: '10:00',
      recommendations: 'Sacar bolsas cerradas antes del paso del camión.',
      published: false,
      isDemo: true,
    });
    expect(ok.success).toBe(true);

    const badTime = scheduleSchema.safeParse({
      sectorId: 1,
      routeId: 2,
      sourceId: 3,
      daysOfWeek: ['Lunes'],
      timeStart: '25:99',
      timeEnd: '10:00',
      recommendations: 'Texto válido',
    });
    expect(badTime.success).toBe(false);
  });

  it('rejects javascript: URLs in sources', () => {
    const res = sourceSchema.safeParse({
      entityName: 'Entidad Demo',
      documentTitle: 'Documento Demo',
      referenceUrl: 'javascript:alert(1)',
      consultedAt: '2026-12-01',
    });
    expect(res.success).toBe(false);
  });

  it('validates CSV import rows and usability evaluation scores', () => {
    const csvOk = csvImportRowSchema.safeParse({
      communeCode: 'COM-1',
      communeName: 'Comuna Demo',
      sectorCode: 'SEC-1',
      sectorName: 'Sector Demo',
      neighborhoodName: 'Barrio Demo',
      wasteType: 'ordinarios',
    });
    expect(csvOk.success).toBe(true);

    const badScore = usabilityEvaluationSchema.safeParse({
      participantCode: 'P-01',
      task1FindSector: true,
      task2CheckSchedule: true,
      task3IdentifySource: true,
      task4InterpretMap: true,
      task5UnderstandMissingInfo: true,
      errorsCount: 0,
      durationSeconds: 45,
      easeScore: 9, // máximo permitido 5
    });
    expect(badScore.success).toBe(false);
  });
});
