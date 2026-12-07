import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(),
    email: text('email').notNull().unique(),
    fullName: text('full_name').notNull(),
    passwordHash: text('password_hash'),
    roleId: integer('role_id')
      .references(() => roles.id, { onDelete: 'restrict' })
      .notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_users_role').on(table.roleId)]
);

export const communes = pgTable('communes', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sectors = pgTable(
  'sectors',
  {
    id: serial('id').primaryKey(),
    code: text('code').notNull().unique(),
    name: text('name').notNull(),
    description: text('description'),
    isActive: boolean('is_active').default(true).notNull(),
    isDemo: boolean('is_demo').default(false).notNull(),
    coverageStatus: text('coverage_status').default('parcial').notNull(), // 'completa' | 'parcial' | 'sin_cartografia'
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_sectors_active').on(table.isActive)]
);

export const neighborhoods = pgTable(
  'neighborhoods',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    communeId: integer('commune_id')
      .references(() => communes.id, { onDelete: 'restrict' })
      .notNull(),
    sectorId: integer('sector_id').references(() => sectors.id, {
      onDelete: 'set null',
    }),
    isDemo: boolean('is_demo').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_neighborhoods_name').on(table.name),
    index('idx_neighborhoods_commune').on(table.communeId),
    index('idx_neighborhoods_sector').on(table.sectorId),
    uniqueIndex('uq_neighborhood_commune_name').on(table.communeId, table.name),
  ]
);

export interface GeoJsonGeometry {
  type: 'Polygon' | 'Point';
  coordinates: number[] | number[][][];
}

export const sectorGeometries = pgTable('sector_geometries', {
  id: serial('id').primaryKey(),
  sectorId: integer('sector_id')
    .references(() => sectors.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  geometryType: text('geometry_type').notNull(), // 'Polygon' | 'Point'
  geojson: jsonb('geojson').$type<GeoJsonGeometry>().notNull(),
  centroidLat: doublePrecision('centroid_lat').notNull(),
  centroidLng: doublePrecision('centroid_lng').notNull(),
  sourceNote: text('source_note').notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const routes = pgTable('routes', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  wasteType: text('waste_type').notNull(), // 'ordinarios' | 'aprovechables' | 'organicos' | 'especial'
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sources = pgTable('sources', {
  id: serial('id').primaryKey(),
  entityName: text('entity_name').notNull(),
  documentTitle: text('document_title').notNull(),
  referenceUrl: text('reference_url'),
  consultedAt: timestamp('consulted_at').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  recordedByUserId: integer('recorded_by_user_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  recordedByName: text('recorded_by_name').notNull(),
  notes: text('notes'),
  isDemo: boolean('is_demo').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const schedules = pgTable(
  'schedules',
  {
    id: serial('id').primaryKey(),
    sectorId: integer('sector_id')
      .references(() => sectors.id, { onDelete: 'cascade' })
      .notNull(),
    routeId: integer('route_id')
      .references(() => routes.id, { onDelete: 'restrict' })
      .notNull(),
    sourceId: integer('source_id')
      .references(() => sources.id, { onDelete: 'restrict' })
      .notNull(),
    daysOfWeek: jsonb('days_of_week').$type<string[]>().notNull(),
    daysDisplay: text('days_display').notNull(),
    timeStart: text('time_start').notNull(),
    timeEnd: text('time_end').notNull(),
    recommendations: text('recommendations').notNull(),
    published: boolean('published').default(false).notNull(),
    isDemo: boolean('is_demo').default(false).notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_schedules_sector').on(table.sectorId),
    index('idx_schedules_published').on(table.published),
  ]
);

export const verifications = pgTable(
  'verifications',
  {
    id: serial('id').primaryKey(),
    scheduleId: integer('schedule_id')
      .references(() => schedules.id, { onDelete: 'cascade' })
      .notNull()
      .unique(),
    status: text('status').default('pendiente').notNull(), // 'pendiente' | 'verificado' | 'vencido' | 'rechazado'
    verifiedByUserId: integer('verified_by_user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    verifiedByName: text('verified_by_name'),
    verifiedAt: timestamp('verified_at'),
    observations: text('observations'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('idx_verifications_status').on(table.status)]
);

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, {
      onDelete: 'set null',
    }),
    userEmail: text('user_email').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id').notNull(),
    summary: text('summary').notNull(),
    previousData: jsonb('previous_data'),
    newData: jsonb('new_data'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_audit_logs_entity').on(table.entityType, table.entityId),
    index('idx_audit_logs_created').on(table.createdAt),
  ]
);

export const usabilityEvaluations = pgTable('usability_evaluations', {
  id: serial('id').primaryKey(),
  participantCode: text('participant_code').notNull(),
  sectorTested: text('sector_tested'),
  task1FindSector: boolean('task1_find_sector').notNull(),
  task2CheckSchedule: boolean('task2_check_schedule').notNull(),
  task3IdentifySource: boolean('task3_identify_source').notNull(),
  task4InterpretMap: boolean('task4_interpret_map').notNull(),
  task5UnderstandMissingInfo: boolean('task5_understand_missing_info').notNull(),
  errorsCount: integer('errors_count').default(0).notNull(),
  durationSeconds: integer('duration_seconds').notNull(),
  easeScore: integer('ease_score').notNull(),
  comments: text('comments'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Drizzle Relations
export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

export const usersRelations = relations(users, ({ one }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.id],
  }),
}));

export const communesRelations = relations(communes, ({ many }) => ({
  neighborhoods: many(neighborhoods),
}));

export const sectorsRelations = relations(sectors, ({ many, one }) => ({
  neighborhoods: many(neighborhoods),
  geometry: one(sectorGeometries, {
    fields: [sectors.id],
    references: [sectorGeometries.sectorId],
  }),
  schedules: many(schedules),
}));

export const neighborhoodsRelations = relations(neighborhoods, ({ one }) => ({
  commune: one(communes, {
    fields: [neighborhoods.communeId],
    references: [communes.id],
  }),
  sector: one(sectors, {
    fields: [neighborhoods.sectorId],
    references: [sectors.id],
  }),
}));

export const schedulesRelations = relations(schedules, ({ one }) => ({
  sector: one(sectors, {
    fields: [schedules.sectorId],
    references: [sectors.id],
  }),
  route: one(routes, {
    fields: [schedules.routeId],
    references: [routes.id],
  }),
  source: one(sources, {
    fields: [schedules.sourceId],
    references: [sources.id],
  }),
  verification: one(verifications, {
    fields: [schedules.id],
    references: [verifications.scheduleId],
  }),
}));
