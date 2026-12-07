import { Router } from 'express';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.ts';
import {
  communes,
  neighborhoods,
  roles,
  routes,
  schedules,
  sectorGeometries,
  sectors,
  sources,
  users,
  verifications,
} from '../db/schema.ts';
import { getAdminDashboardData, writeAuditLog } from '../db/repository.ts';
import {
  communeSchema,
  csvImportRowSchema,
  geometrySchema,
  neighborhoodSchema,
  routeSchema,
  scheduleSchema,
  sectorSchema,
  sourceSchema,
  verificationUpdateSchema,
} from '../lib/validation.ts';
import { type AuthRequest, requireAuth, requireRole } from '../middleware/auth.ts';

export const adminRouter = Router();

adminRouter.use(requireAuth);

adminRouter.get(
  '/dashboard',
  requireRole(['superadmin', 'editor', 'verificador', 'consulta']),
  async (_req, res) => {
    try {
      const data = await getAdminDashboardData();
      res.json(data);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Error interno';
      res.status(500).json({ error: message });
    }
  }
);

// --- COMUNAS ---
adminRouter.post(
  '/communes',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = communeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    try {
      const [created] = await db.insert(communes).values(parsed.data).returning();
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'commune',
        entityId: String(created.id),
        summary: `Creación de comuna ${created.name}`,
        newData: created,
      });
      res.status(201).json({ commune: created });
    } catch (err) {
      console.error(err);
      res.status(409).json({ error: 'Ya existe una comuna con ese código o datos inválidos.' });
    }
  }
);

adminRouter.delete(
  '/communes/:id',
  requireRole(['superadmin']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    try {
      const [existing] = await db.select().from(communes).where(eq(communes.id, id));
      if (!existing) return res.status(404).json({ error: 'Comuna no encontrada' });
      await db.delete(communes).where(eq(communes.id, id));
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'DELETE',
        entityType: 'commune',
        entityId: String(id),
        summary: `Eliminación de comuna ${existing.name}`,
        previousData: existing,
      });
      res.json({ deleted: true });
    } catch {
      res.status(409).json({
        error: 'No se puede eliminar la comuna porque tiene barrios asociados.',
      });
    }
  }
);

// --- SECTORES ---
adminRouter.post(
  '/sectors',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = sectorSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    try {
      const [created] = await db.insert(sectors).values(parsed.data).returning();
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'sector',
        entityId: String(created.id),
        summary: `Creación de sector ${created.name}`,
        newData: created,
      });
      res.status(201).json({ sector: created });
    } catch {
      res.status(409).json({ error: 'El código de sector ya existe.' });
    }
  }
);

adminRouter.put(
  '/sectors/:id',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const parsed = sectorSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Datos de sector inválidos.' });
    }
    try {
      const [prev] = await db.select().from(sectors).where(eq(sectors.id, id));
      if (!prev) return res.status(404).json({ error: 'Sector no encontrado' });

      const [updated] = await db
        .update(sectors)
        .set({ ...parsed.data, updatedAt: new Date() })
        .where(eq(sectors.id, id))
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'UPDATE',
        entityType: 'sector',
        entityId: String(id),
        summary: `Actualización de sector ${updated.name}`,
        previousData: prev,
        newData: updated,
      });
      res.json({ sector: updated });
    } catch {
      res.status(409).json({ error: 'No fue posible actualizar el sector.' });
    }
  }
);

adminRouter.patch(
  '/sectors/:id/status',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const bodySchema = z.object({ isActive: z.boolean() });
    const parsed = bodySchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Solicitud inválida.' });
    }
    try {
      const [prev] = await db.select().from(sectors).where(eq(sectors.id, id));
      if (!prev) return res.status(404).json({ error: 'Sector no encontrado' });

      const [updated] = await db
        .update(sectors)
        .set({ isActive: parsed.data.isActive, updatedAt: new Date() })
        .where(eq(sectors.id, id))
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: parsed.data.isActive ? 'ACTIVATE' : 'DEACTIVATE',
        entityType: 'sector',
        entityId: String(id),
        summary: `${parsed.data.isActive ? 'Activación' : 'Desactivación'} de sector ${updated.name}`,
        previousData: { isActive: prev.isActive },
        newData: { isActive: updated.isActive },
      });
      res.json({ sector: updated });
    } catch {
      res.status(500).json({ error: 'Error al cambiar el estado del sector.' });
    }
  }
);

// --- BARRIOS ---
adminRouter.post(
  '/neighborhoods',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = neighborhoodSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    try {
      const [created] = await db.insert(neighborhoods).values(parsed.data).returning();
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'neighborhood',
        entityId: String(created.id),
        summary: `Creación de barrio ${created.name}`,
        newData: created,
      });
      res.status(201).json({ neighborhood: created });
    } catch {
      res.status(409).json({ error: 'Barrio duplicado en la comuna o referencia inválida.' });
    }
  }
);

adminRouter.delete(
  '/neighborhoods/:id',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    try {
      const [prev] = await db.select().from(neighborhoods).where(eq(neighborhoods.id, id));
      if (!prev) return res.status(404).json({ error: 'Barrio no encontrado' });
      await db.delete(neighborhoods).where(eq(neighborhoods.id, id));
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'DELETE',
        entityType: 'neighborhood',
        entityId: String(id),
        summary: `Eliminación de barrio ${prev.name}`,
        previousData: prev,
      });
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'No fue posible eliminar el barrio.' });
    }
  }
);

// --- GEOMETRÍAS ---
adminRouter.put(
  '/geometries',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = geometrySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Geometría inválida' });
    }
    try {
      const [saved] = await db
        .insert(sectorGeometries)
        .values({
          sectorId: parsed.data.sectorId,
          geometryType: parsed.data.geometryType,
          geojson: parsed.data.geojson,
          centroidLat: parsed.data.centroidLat,
          centroidLng: parsed.data.centroidLng,
          sourceNote: parsed.data.sourceNote,
          isDemo: parsed.data.isDemo,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: sectorGeometries.sectorId,
          set: {
            geometryType: parsed.data.geometryType,
            geojson: parsed.data.geojson,
            centroidLat: parsed.data.centroidLat,
            centroidLng: parsed.data.centroidLng,
            sourceNote: parsed.data.sourceNote,
            isDemo: parsed.data.isDemo,
            updatedAt: new Date(),
          },
        })
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'UPSERT_GEOMETRY',
        entityType: 'sector_geometry',
        entityId: String(saved.id),
        summary: `Actualización cartográfica para sector #${saved.sectorId}`,
        newData: { geometryType: saved.geometryType, centroidLat: saved.centroidLat, centroidLng: saved.centroidLng },
      });

      res.json({ geometry: saved });
    } catch {
      res.status(400).json({ error: 'No se pudo guardar la geometría del sector.' });
    }
  }
);

// --- RUTAS ---
adminRouter.post(
  '/routes',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = routeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos' });
    }
    try {
      const [created] = await db.insert(routes).values(parsed.data).returning();
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'route',
        entityId: String(created.id),
        summary: `Creación de ruta ${created.code} (${created.name})`,
        newData: created,
      });
      res.status(201).json({ route: created });
    } catch {
      res.status(409).json({ error: 'Ya existe una ruta con ese código.' });
    }
  }
);

// --- FUENTES ---
adminRouter.post(
  '/sources',
  requireRole(['superadmin', 'editor', 'verificador']),
  async (req: AuthRequest, res) => {
    const parsed = sourceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos de fuente inválidos' });
    }
    try {
      const [created] = await db
        .insert(sources)
        .values({
          entityName: parsed.data.entityName,
          documentTitle: parsed.data.documentTitle,
          referenceUrl: parsed.data.referenceUrl || null,
          consultedAt: new Date(parsed.data.consultedAt),
          recordedByUserId: req.authUser?.id ?? null,
          recordedByName: req.authUser!.fullName,
          notes: parsed.data.notes || null,
          isDemo: parsed.data.isDemo,
        })
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'source',
        entityId: String(created.id),
        summary: `Registro de fuente: ${created.entityName} — ${created.documentTitle}`,
        newData: created,
      });

      res.status(201).json({ source: created });
    } catch {
      res.status(500).json({ error: 'No fue posible registrar la fuente.' });
    }
  }
);

// --- HORARIOS Y PUBLICACIÓN ---
adminRouter.post(
  '/schedules',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const parsed = scheduleSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos de horario inválidos' });
    }

    // Regla estricta: un horario nuevo siempre inicia en estado 'pendiente' y published=false
    // No se permite publicar sin fuente y estado de verificación 'verificado'.
    if (parsed.data.published) {
      return res.status(400).json({
        error:
          'No se puede publicar un horario nuevo directamente. Debe registrarse en estado pendiente y ser validado por un verificador.',
      });
    }

    try {
      const [sourceExists] = await db
        .select({ id: sources.id })
        .from(sources)
        .where(eq(sources.id, parsed.data.sourceId))
        .limit(1);

      if (!sourceExists) {
        return res.status(400).json({ error: 'Debe asociar una fuente de información válida.' });
      }

      const [created] = await db
        .insert(schedules)
        .values({
          sectorId: parsed.data.sectorId,
          routeId: parsed.data.routeId,
          sourceId: parsed.data.sourceId,
          daysOfWeek: parsed.data.daysOfWeek,
          daysDisplay: parsed.data.daysOfWeek.join(', '),
          timeStart: parsed.data.timeStart,
          timeEnd: parsed.data.timeEnd,
          recommendations: parsed.data.recommendations,
          published: false,
          isDemo: parsed.data.isDemo,
        })
        .returning();

      const [verification] = await db
        .insert(verifications)
        .values({
          scheduleId: created.id,
          status: 'pendiente',
          observations: 'Creado y pendiente de verificación documental.',
        })
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'CREATE',
        entityType: 'schedule',
        entityId: String(created.id),
        summary: `Creación de horario #${created.id} (${created.daysDisplay} ${created.timeStart}-${created.timeEnd})`,
        newData: { schedule: created, verification },
      });

      res.status(201).json({ schedule: created, verification });
    } catch {
      res.status(400).json({ error: 'Error al guardar el horario. Verifica sector, ruta y fuente.' });
    }
  }
);

adminRouter.put(
  '/schedules/:id',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const parsed = scheduleSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Datos de horario inválidos.' });
    }

    try {
      const [prev] = await db.select().from(schedules).where(eq(schedules.id, id));
      if (!prev) return res.status(404).json({ error: 'Horario no encontrado.' });

      const [verif] = await db
        .select()
        .from(verifications)
        .where(eq(verifications.scheduleId, id));

      if (parsed.data.published && (!verif || verif.status !== 'verificado')) {
        return res.status(400).json({
          error:
            'No se permite publicar un horario sin estado de verificación "verificado" y fuente asociada.',
        });
      }

      const [updated] = await db
        .update(schedules)
        .set({
          sectorId: parsed.data.sectorId,
          routeId: parsed.data.routeId,
          sourceId: parsed.data.sourceId,
          daysOfWeek: parsed.data.daysOfWeek,
          daysDisplay: parsed.data.daysOfWeek.join(', '),
          timeStart: parsed.data.timeStart,
          timeEnd: parsed.data.timeEnd,
          recommendations: parsed.data.recommendations,
          published: parsed.data.published,
          isDemo: parsed.data.isDemo,
          updatedAt: new Date(),
        })
        .where(eq(schedules.id, id))
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'UPDATE',
        entityType: 'schedule',
        entityId: String(id),
        summary: `Actualización de horario #${id}`,
        previousData: prev,
        newData: updated,
      });

      res.json({ schedule: updated });
    } catch {
      res.status(400).json({ error: 'No fue posible actualizar el horario.' });
    }
  }
);

adminRouter.patch(
  '/schedules/:id/verification',
  requireRole(['superadmin', 'verificador']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const parsed = verificationUpdateSchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Parámetros de verificación inválidos.' });
    }

    try {
      const [scheduleRow] = await db.select().from(schedules).where(eq(schedules.id, id));
      if (!scheduleRow) return res.status(404).json({ error: 'Horario no encontrado.' });

      if (parsed.data.publish && parsed.data.status !== 'verificado') {
        return res.status(400).json({
          error: 'Solo pueden publicarse horarios cuyo estado sea "verificado".',
        });
      }

      const [sourceRow] = await db
        .select()
        .from(sources)
        .where(eq(sources.id, scheduleRow.sourceId));

      if (parsed.data.publish && !sourceRow) {
        return res.status(400).json({
          error: 'No se puede publicar un horario sin fuente de información registrada.',
        });
      }

      const [prevVerif] = await db
        .select()
        .from(verifications)
        .where(eq(verifications.scheduleId, id));

      const [updatedVerif] = await db
        .insert(verifications)
        .values({
          scheduleId: id,
          status: parsed.data.status,
          verifiedByUserId: req.authUser?.id ?? null,
          verifiedByName: req.authUser!.fullName,
          verifiedAt: new Date(),
          observations: parsed.data.observations || null,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: verifications.scheduleId,
          set: {
            status: parsed.data.status,
            verifiedByUserId: req.authUser?.id ?? null,
            verifiedByName: req.authUser!.fullName,
            verifiedAt: new Date(),
            observations: parsed.data.observations || null,
            updatedAt: new Date(),
          },
        })
        .returning();

      const nextPublished =
        parsed.data.status === 'verificado'
          ? parsed.data.publish ?? scheduleRow.published
          : false;

      const [updatedSchedule] = await db
        .update(schedules)
        .set({ published: nextPublished, updatedAt: new Date() })
        .where(eq(schedules.id, id))
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'VERIFY_SCHEDULE',
        entityType: 'verification',
        entityId: String(id),
        summary: `Estado de horario #${id} cambiado a "${parsed.data.status}" (publicado: ${nextPublished})`,
        previousData: prevVerif,
        newData: { verification: updatedVerif, published: nextPublished },
      });

      res.json({ schedule: updatedSchedule, verification: updatedVerif });
    } catch {
      res.status(500).json({ error: 'No fue posible actualizar la verificación.' });
    }
  }
);

adminRouter.delete(
  '/schedules/:id',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'ID inválido.' });
    }
    try {
      const [prev] = await db.select().from(schedules).where(eq(schedules.id, id));
      if (!prev) return res.status(404).json({ error: 'Horario no encontrado.' });
      await db.delete(schedules).where(eq(schedules.id, id));
      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'DELETE',
        entityType: 'schedule',
        entityId: String(id),
        summary: `Eliminación de horario #${id}`,
        previousData: prev,
      });
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Error al eliminar el horario.' });
    }
  }
);

// --- IMPORTACIÓN CSV ---
adminRouter.post(
  '/import-csv',
  requireRole(['superadmin', 'editor']),
  async (req: AuthRequest, res) => {
    const bodySchema = z.object({
      csvContent: z.string().min(10).max(200000),
      markAsDemo: z.boolean().default(true),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Contenido CSV inválido o vacío.' });
    }

    const lines = parsed.data.csvContent
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return res.status(400).json({
        error: 'El CSV debe incluir fila de encabezados y al menos un registro.',
      });
    }

    const headers = lines[0].split(',').map((h) => h.trim());
    const results: Array<{ row: number; status: 'imported' | 'error'; message: string }> = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map((v) => v.trim());
      const rowObj: Record<string, unknown> = { isDemo: parsed.data.markAsDemo };
      headers.forEach((h, idx) => {
        if (values[idx] !== undefined && values[idx] !== '') {
          rowObj[h] = values[idx];
        }
      });

      const validRow = csvImportRowSchema.safeParse(rowObj);
      if (!validRow.success) {
        results.push({
          row: i + 1,
          status: 'error',
          message: validRow.error.issues[0]?.message || 'Fila con formato inválido',
        });
        continue;
      }

      const r = validRow.data;
      try {
        // 1. Comuna
        let [commune] = await db
          .select()
          .from(communes)
          .where(eq(communes.code, r.communeCode))
          .limit(1);
        if (!commune) {
          [commune] = await db
            .insert(communes)
            .values({ code: r.communeCode, name: r.communeName, isDemo: r.isDemo })
            .returning();
        }

        // 2. Sector
        let [sector] = await db
          .select()
          .from(sectors)
          .where(eq(sectors.code, r.sectorCode))
          .limit(1);
        if (!sector) {
          [sector] = await db
            .insert(sectors)
            .values({
              code: r.sectorCode,
              name: r.sectorName,
              isDemo: r.isDemo,
              coverageStatus: 'sin_cartografia',
            })
            .returning();
        }

        // 3. Barrio
        await db
          .insert(neighborhoods)
          .values({
            name: r.neighborhoodName,
            communeId: commune.id,
            sectorId: sector.id,
            isDemo: r.isDemo,
          })
          .onConflictDoNothing();

        // 4. Horario opcional (siempre entra como 'pendiente' y published=false)
        if (
          r.routeCode &&
          r.routeName &&
          r.wasteType &&
          r.days &&
          r.timeStart &&
          r.timeEnd &&
          r.sourceEntity &&
          r.sourceDocument
        ) {
          let [route] = await db
            .select()
            .from(routes)
            .where(eq(routes.code, r.routeCode))
            .limit(1);
          if (!route) {
            [route] = await db
              .insert(routes)
              .values({
                code: r.routeCode,
                name: r.routeName,
                wasteType: r.wasteType,
                isDemo: r.isDemo,
              })
              .returning();
          }

          const [source] = await db
            .insert(sources)
            .values({
              entityName: r.sourceEntity,
              documentTitle: r.sourceDocument,
              referenceUrl: r.sourceUrl || null,
              consultedAt: new Date(),
              recordedByUserId: req.authUser?.id ?? null,
              recordedByName: req.authUser!.fullName,
              isDemo: r.isDemo,
            })
            .returning();

          const daysArr = r.days
            .split('|')
            .map((d) => d.trim())
            .filter(Boolean);

          const [sch] = await db
            .insert(schedules)
            .values({
              sectorId: sector.id,
              routeId: route.id,
              sourceId: source.id,
              daysOfWeek: daysArr.length ? daysArr : ['Por confirmar'],
              daysDisplay: daysArr.length ? daysArr.join(', ') : 'Por confirmar',
              timeStart: r.timeStart,
              timeEnd: r.timeEnd,
              recommendations:
                r.recommendations ||
                'Seguir indicaciones oficiales al momento de la verificación.',
              published: false,
              isDemo: r.isDemo,
            })
            .returning();

          await db.insert(verifications).values({
            scheduleId: sch.id,
            status: 'pendiente',
            observations: 'Importado vía CSV; requiere validación antes de publicar.',
          });
        }

        results.push({
          row: i + 1,
          status: 'imported',
          message: `Importado barrio "${r.neighborhoodName}" en sector "${r.sectorCode}"`,
        });
      } catch {
        results.push({
          row: i + 1,
          status: 'error',
          message: 'Error al persistir la fila en base de datos.',
        });
      }
    }

    await writeAuditLog({
      userId: req.authUser?.id,
      userEmail: req.authUser!.email,
      action: 'CSV_IMPORT',
      entityType: 'batch',
      entityId: String(Date.now()),
      summary: `Importación CSV: ${results.filter((x) => x.status === 'imported').length} filas importadas, ${results.filter((x) => x.status === 'error').length} errores`,
    });

    res.json({ results });
  }
);

// --- USUARIOS Y ROLES ---
adminRouter.patch(
  '/users/:id/role',
  requireRole(['superadmin']),
  async (req: AuthRequest, res) => {
    const id = Number(req.params.id);
    const bodySchema = z.object({
      roleId: z.coerce.number().int().positive(),
      isActive: z.boolean().optional(),
    });
    const parsed = bodySchema.safeParse(req.body);
    if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
      return res.status(400).json({ error: 'Solicitud inválida.' });
    }
    try {
      const [prev] = await db.select().from(users).where(eq(users.id, id));
      if (!prev) return res.status(404).json({ error: 'Usuario no encontrado.' });

      const [roleExists] = await db
        .select()
        .from(roles)
        .where(eq(roles.id, parsed.data.roleId));
      if (!roleExists) return res.status(400).json({ error: 'Rol inválido.' });

      const [updated] = await db
        .update(users)
        .set({
          roleId: parsed.data.roleId,
          isActive: parsed.data.isActive ?? prev.isActive,
          updatedAt: new Date(),
        })
        .where(eq(users.id, id))
        .returning();

      await writeAuditLog({
        userId: req.authUser?.id,
        userEmail: req.authUser!.email,
        action: 'UPDATE_ROLE',
        entityType: 'user',
        entityId: String(id),
        summary: `Cambio de rol para ${updated.email} a "${roleExists.name}"`,
        previousData: { roleId: prev.roleId, isActive: prev.isActive },
        newData: { roleId: updated.roleId, isActive: updated.isActive },
      });

      res.json({ user: updated });
    } catch {
      res.status(500).json({ error: 'No fue posible actualizar el rol.' });
    }
  }
);
