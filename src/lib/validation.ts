import { z } from 'zod';
import { isSafeHttpUrl } from './security.ts';

export const COVERAGE_STATUSES = ['completa', 'parcial', 'sin_cartografia'] as const;
export const WASTE_TYPES = ['ordinarios', 'aprovechables', 'organicos', 'especial'] as const;
export const VERIFICATION_STATUSES = ['pendiente', 'verificado', 'vencido', 'rechazado'] as const;
export const ROLE_NAMES = ['superadmin', 'editor', 'verificador', 'consulta'] as const;

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .nullable()
  .refine((val) => isSafeHttpUrl(val), {
    message: 'La URL debe comenzar con http:// o https://',
  });

export const communeSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(120),
  isDemo: z.boolean().default(false),
});

export const sectorSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
  coverageStatus: z.enum(COVERAGE_STATUSES).default('parcial'),
});

export const neighborhoodSchema = z.object({
  name: z.string().trim().min(2).max(160),
  communeId: z.coerce.number().int().positive(),
  sectorId: z.coerce.number().int().positive().optional().nullable(),
  isDemo: z.boolean().default(false),
});

export const routeSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  wasteType: z.enum(WASTE_TYPES),
  description: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().default(true),
  isDemo: z.boolean().default(false),
});

export const sourceSchema = z.object({
  entityName: z.string().trim().min(2).max(180),
  documentTitle: z.string().trim().min(2).max(200),
  referenceUrl: safeUrlSchema,
  consultedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), {
    message: 'Fecha de consulta inválida',
  }),
  notes: z.string().trim().max(600).optional().nullable(),
  isDemo: z.boolean().default(false),
});

export const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const scheduleSchema = z.object({
  sectorId: z.coerce.number().int().positive(),
  routeId: z.coerce.number().int().positive(),
  sourceId: z.coerce.number().int().positive(),
  daysOfWeek: z.array(z.string().trim().min(3).max(20)).min(1).max(7),
  timeStart: z.string().regex(timeRegex, 'Formato HH:MM inválido'),
  timeEnd: z.string().regex(timeRegex, 'Formato HH:MM inválido'),
  recommendations: z.string().trim().min(5).max(800),
  published: z.boolean().default(false),
  isDemo: z.boolean().default(false),
});

export const verificationUpdateSchema = z.object({
  status: z.enum(VERIFICATION_STATUSES),
  observations: z.string().trim().max(600).optional().nullable(),
  publish: z.boolean().optional(),
});

export const geometrySchema = z.object({
  sectorId: z.coerce.number().int().positive(),
  geometryType: z.enum(['Polygon', 'Point']),
  geojson: z.union([
    z.object({
      type: z.literal('Point'),
      coordinates: z.tuple([z.number().min(-77).max(-76), z.number().min(2).max(3)]),
    }),
    z.object({
      type: z.literal('Polygon'),
      coordinates: z.array(
        z.array(z.tuple([z.number().min(-77).max(-76), z.number().min(2).max(3)])).min(4)
      ).min(1),
    }),
  ]),
  centroidLat: z.number().min(2.3).max(2.6),
  centroidLng: z.number().min(-76.75).max(-76.5),
  sourceNote: z.string().trim().min(5).max(400),
  isDemo: z.boolean().default(false),
});

export const csvImportRowSchema = z.object({
  communeCode: z.string().trim().min(2).max(32),
  communeName: z.string().trim().min(2).max(120),
  sectorCode: z.string().trim().min(2).max(40),
  sectorName: z.string().trim().min(2).max(160),
  neighborhoodName: z.string().trim().min(2).max(160),
  routeCode: z.string().trim().min(2).max(40).optional(),
  routeName: z.string().trim().min(2).max(160).optional(),
  wasteType: z.enum(WASTE_TYPES).optional(),
  days: z.string().trim().optional(),
  timeStart: z.string().regex(timeRegex).optional(),
  timeEnd: z.string().regex(timeRegex).optional(),
  recommendations: z.string().trim().optional(),
  sourceEntity: z.string().trim().optional(),
  sourceDocument: z.string().trim().optional(),
  sourceUrl: safeUrlSchema,
  isDemo: z.boolean().default(true),
});

export const usabilityEvaluationSchema = z.object({
  participantCode: z.string().trim().min(2).max(40).regex(/^[A-Za-z0-9_-]+$/, 'Utiliza un código anónimo sin correo ni teléfono.'),
  sectorTested: z.string().trim().max(160).optional().nullable(),
  task1FindSector: z.boolean(),
  task2CheckSchedule: z.boolean(),
  task3IdentifySource: z.boolean(),
  task4InterpretMap: z.boolean(),
  task5UnderstandMissingInfo: z.boolean(),
  errorsCount: z.coerce.number().int().min(0).max(100),
  durationSeconds: z.coerce.number().int().min(1).max(7200),
  easeScore: z.coerce.number().int().min(1).max(5),
  comments: z.string().trim().max(800).optional().nullable(),
});

export const claimAdminSchema = z.object({
  email: z.string().trim().email().max(180),
  fullName: z.string().trim().min(2).max(120),
  password: z.string().min(8).max(128),
});

export const localLoginSchema = z.object({
  email: z.string().trim().email().max(180),
  password: z.string().min(1).max(128),
});
