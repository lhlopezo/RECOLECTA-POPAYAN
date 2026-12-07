import { and, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  communes,
  neighborhoods,
  roles,
  routes,
  schedules,
  sectorGeometries,
  sectors,
  sources,
  usabilityEvaluations,
  users,
  verifications,
} from './schema.ts';
import { ensureSeedData } from './seed.ts';

export async function getAuthUserByUidOrId(identifier: { uid?: string; id?: number }) {
  try {
    await ensureSeedData();
    const condition = identifier.uid
      ? eq(users.uid, identifier.uid)
      : eq(users.id, identifier.id!);

    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        fullName: users.fullName,
        passwordHash: users.passwordHash,
        isActive: users.isActive,
        roleId: roles.id,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(condition)
      .limit(1);

    return rows[0] ?? null;
  } catch (err) {
    console.error('Failed to get auth user:', err);
    throw new Error('No fue posible consultar el usuario.', { cause: err });
  }
}

export async function getAuthUserByEmail(email: string) {
  try {
    await ensureSeedData();
    const rows = await db
      .select({
        id: users.id,
        uid: users.uid,
        email: users.email,
        fullName: users.fullName,
        passwordHash: users.passwordHash,
        isActive: users.isActive,
        roleId: roles.id,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, email.toLowerCase()))
      .limit(1);

    return rows[0] ?? null;
  } catch (err) {
    console.error('Failed to get user by email:', err);
    throw new Error('No fue posible consultar el usuario.', { cause: err });
  }
}

export async function upsertFirebaseUser(
  uid: string,
  email: string,
  fullName: string
) {
  try {
    await ensureSeedData();
    const normalizedEmail = email.toLowerCase();
    const existing = await getAuthUserByUidOrId({ uid });
    if (existing) {
      return existing;
    }

    const bootstrapEmail = process.env.ADMIN_BOOTSTRAP_EMAIL?.trim().toLowerCase();
    const [superadminRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.name, 'superadmin'))
      .limit(1);
    const [consultaRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.name, 'consulta'))
      .limit(1);

    if (!superadminRole || !consultaRole) {
      throw new Error('Roles base no inicializados.');
    }

    // Si es el correo bootstrap o aún no existe ningún superadmin en el sistema, asignar superadmin
    const existingAdmins = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.roleId, superadminRole.id))
      .limit(1);

    const assignSuperadmin =
      (bootstrapEmail && normalizedEmail === bootstrapEmail) ||
      existingAdmins.length === 0;

    const targetRoleId = assignSuperadmin ? superadminRole.id : consultaRole.id;

    await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName: fullName || normalizedEmail.split('@')[0],
        roleId: targetRoleId,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          fullName: fullName || normalizedEmail.split('@')[0],
          updatedAt: new Date(),
        },
      });

    return await getAuthUserByUidOrId({ uid });
  } catch (err) {
    console.error('Failed to upsert Firebase user:', err);
    throw new Error('Error al sincronizar el perfil de usuario.', { cause: err });
  }
}

export async function hasClaimedLocalAdmin(): Promise<boolean> {
  try {
    await ensureSeedData();
    const rows = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(
        and(
          eq(roles.name, 'superadmin'),
          sql`${users.passwordHash} IS NOT NULL`
        )
      )
      .limit(1);
    return rows.length > 0;
  } catch (err) {
    console.error('Failed to check claimed local admin:', err);
    throw new Error('Error al verificar configuración inicial.', { cause: err });
  }
}

export async function claimInitialLocalAdmin(
  email: string,
  fullName: string,
  passwordHash: string
) {
  try {
    await ensureSeedData();
    const normalizedEmail = email.toLowerCase();
    const [superadminRole] = await db
      .select()
      .from(roles)
      .where(eq(roles.name, 'superadmin'))
      .limit(1);

    if (!superadminRole) {
      throw new Error('Rol superadmin no encontrado.');
    }

    const uid = `local-admin-${normalizedEmail}`;
    const [created] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        fullName,
        passwordHash,
        roleId: superadminRole.id,
        isActive: true,
      })
      .onConflictDoUpdate({
        target: users.email,
        set: {
          fullName,
          passwordHash,
          roleId: superadminRole.id,
          isActive: true,
          updatedAt: new Date(),
        },
      })
      .returning();

    return await getAuthUserByUidOrId({ id: created.id });
  } catch (err) {
    console.error('Failed to claim initial local admin:', err);
    throw new Error('No fue posible registrar el administrador inicial.', {
      cause: err,
    });
  }
}

export async function writeAuditLog(entry: {
  userId?: number | null;
  userEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  previousData?: unknown;
  newData?: unknown;
}) {
  try {
    await db.insert(auditLogs).values({
      userId: entry.userId ?? null,
      userEmail: entry.userEmail,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      summary: entry.summary,
      previousData: entry.previousData ?? null,
      newData: entry.newData ?? null,
    });
  } catch (err) {
    console.error('Failed to write audit log:', err);
  }
}

export async function getPublicSectorsOverview() {
  try {
    await ensureSeedData();

    const activeSectors = await db
      .select()
      .from(sectors)
      .where(eq(sectors.isActive, true))
      .orderBy(sectors.name);

    const allNeighborhoods = await db
      .select({
        id: neighborhoods.id,
        name: neighborhoods.name,
        sectorId: neighborhoods.sectorId,
        communeId: neighborhoods.communeId,
        communeName: communes.name,
        isDemo: neighborhoods.isDemo,
      })
      .from(neighborhoods)
      .innerJoin(communes, eq(neighborhoods.communeId, communes.id))
      .orderBy(neighborhoods.name);

    const allGeometries = await db.select().from(sectorGeometries);

    const verifiedSchedules = await db
      .select({
        sectorId: schedules.sectorId,
        id: schedules.id,
      })
      .from(schedules)
      .innerJoin(verifications, eq(verifications.scheduleId, schedules.id))
      .where(
        and(
          eq(schedules.published, true),
          eq(verifications.status, 'verificado')
        )
      );

    const pendingSchedules = await db
      .select({
        sectorId: schedules.sectorId,
      })
      .from(schedules)
      .innerJoin(verifications, eq(verifications.scheduleId, schedules.id))
      .where(sql`${verifications.status} != 'verificado' OR ${schedules.published} = false`);

    return activeSectors.map((sector) => {
      const sectorNeighborhoods = allNeighborhoods.filter(
        (n) => n.sectorId === sector.id
      );
      const geometry = allGeometries.find((g) => g.sectorId === sector.id) ?? null;
      const verifiedCount = verifiedSchedules.filter(
        (s) => s.sectorId === sector.id
      ).length;
      const hasPending = pendingSchedules.some((s) => s.sectorId === sector.id);

      return {
        ...sector,
        neighborhoods: sectorNeighborhoods,
        geometry,
        verifiedScheduleCount: verifiedCount,
        hasUnverifiedPending: hasPending,
      };
    });
  } catch (err) {
    console.error('Failed to fetch public sectors overview:', err);
    throw new Error('No fue posible cargar los sectores disponibles.', {
      cause: err,
    });
  }
}

export async function searchPublicLocations(queryText: string) {
  try {
    await ensureSeedData();
    const q = `%${queryText.trim()}%`;

    const matchedNeighborhoods = await db
      .select({
        type: sql<'neighborhood'>`'neighborhood'`,
        neighborhoodId: neighborhoods.id,
        neighborhoodName: neighborhoods.name,
        communeName: communes.name,
        sectorId: sectors.id,
        sectorName: sectors.name,
        isDemo: sectors.isDemo,
      })
      .from(neighborhoods)
      .innerJoin(communes, eq(neighborhoods.communeId, communes.id))
      .innerJoin(sectors, eq(neighborhoods.sectorId, sectors.id))
      .where(
        and(
          eq(sectors.isActive, true),
          or(
            ilike(neighborhoods.name, q),
            ilike(communes.name, q),
            ilike(sectors.name, q)
          )
        )
      )
      .limit(12);

    const matchedSectors = await db
      .select({
        type: sql<'sector'>`'sector'`,
        sectorId: sectors.id,
        sectorName: sectors.name,
        sectorCode: sectors.code,
        isDemo: sectors.isDemo,
      })
      .from(sectors)
      .where(
        and(
          eq(sectors.isActive, true),
          or(ilike(sectors.name, q), ilike(sectors.code, q))
        )
      )
      .limit(8);

    return {
      neighborhoods: matchedNeighborhoods,
      sectors: matchedSectors,
    };
  } catch (err) {
    console.error('Failed to search public locations:', err);
    throw new Error('Error al buscar barrios o sectores.', { cause: err });
  }
}

export async function getPublicSectorDetail(sectorId: number) {
  try {
    await ensureSeedData();

    const [sector] = await db
      .select()
      .from(sectors)
      .where(and(eq(sectors.id, sectorId), eq(sectors.isActive, true)))
      .limit(1);

    if (!sector) return null;

    const sectorNeighborhoods = await db
      .select({
        id: neighborhoods.id,
        name: neighborhoods.name,
        communeId: communes.id,
        communeName: communes.name,
        isDemo: neighborhoods.isDemo,
      })
      .from(neighborhoods)
      .innerJoin(communes, eq(neighborhoods.communeId, communes.id))
      .where(eq(neighborhoods.sectorId, sector.id))
      .orderBy(neighborhoods.name);

    const [geometry] = await db
      .select()
      .from(sectorGeometries)
      .where(eq(sectorGeometries.sectorId, sector.id))
      .limit(1);

    // SOLO horarios publicados Y con verificación 'verificado'
    const verifiedSchedules = await db
      .select({
        id: schedules.id,
        daysOfWeek: schedules.daysOfWeek,
        daysDisplay: schedules.daysDisplay,
        timeStart: schedules.timeStart,
        timeEnd: schedules.timeEnd,
        recommendations: schedules.recommendations,
        updatedAt: schedules.updatedAt,
        isDemo: schedules.isDemo,
        routeCode: routes.code,
        routeName: routes.name,
        wasteType: routes.wasteType,
        sourceEntityName: sources.entityName,
        sourceDocumentTitle: sources.documentTitle,
        sourceReferenceUrl: sources.referenceUrl,
        sourceConsultedAt: sources.consultedAt,
        sourceUpdatedAt: sources.updatedAt,
        sourceNotes: sources.notes,
        sourceIsDemo: sources.isDemo,
        verificationStatus: verifications.status,
        verifiedAt: verifications.verifiedAt,
        verifiedByName: verifications.verifiedByName,
        verificationObservations: verifications.observations,
      })
      .from(schedules)
      .innerJoin(routes, eq(schedules.routeId, routes.id))
      .innerJoin(sources, eq(schedules.sourceId, sources.id))
      .innerJoin(verifications, eq(verifications.scheduleId, schedules.id))
      .where(
        and(
          eq(schedules.sectorId, sector.id),
          eq(schedules.published, true),
          eq(verifications.status, 'verificado')
        )
      )
      .orderBy(schedules.id);

    // Verificar si existen registros no verificados/no publicados sin exponer sus horas
    const unverifiedRows = await db
      .select({
        status: verifications.status,
        published: schedules.published,
      })
      .from(schedules)
      .innerJoin(verifications, eq(verifications.scheduleId, schedules.id))
      .where(
        and(
          eq(schedules.sectorId, sector.id),
          sql`(${verifications.status} != 'verificado' OR ${schedules.published} = false)`
        )
      );

    return {
      sector,
      neighborhoods: sectorNeighborhoods,
      geometry: geometry ?? null,
      schedules: verifiedSchedules,
      hasUnverifiedPending: unverifiedRows.length > 0,
      unverifiedCount: unverifiedRows.length,
    };
  } catch (err) {
    console.error('Failed to get public sector detail:', err);
    throw new Error('No fue posible consultar el detalle del sector.', {
      cause: err,
    });
  }
}

export async function getAdminDashboardData() {
  try {
    await ensureSeedData();

    const [
      allCommunes,
      allSectors,
      allNeighborhoods,
      allGeometries,
      allRoutes,
      allSources,
      allSchedules,
      allUsers,
      allRoles,
      recentAudit,
    ] = await Promise.all([
      db.select().from(communes).orderBy(communes.name),
      db.select().from(sectors).orderBy(sectors.name),
      db
        .select({
          id: neighborhoods.id,
          name: neighborhoods.name,
          communeId: neighborhoods.communeId,
          communeName: communes.name,
          sectorId: neighborhoods.sectorId,
          sectorName: sectors.name,
          isDemo: neighborhoods.isDemo,
          createdAt: neighborhoods.createdAt,
        })
        .from(neighborhoods)
        .innerJoin(communes, eq(neighborhoods.communeId, communes.id))
        .leftJoin(sectors, eq(neighborhoods.sectorId, sectors.id))
        .orderBy(neighborhoods.name),
      db.select().from(sectorGeometries),
      db.select().from(routes).orderBy(routes.code),
      db.select().from(sources).orderBy(desc(sources.updatedAt)),
      db
        .select({
          id: schedules.id,
          sectorId: schedules.sectorId,
          sectorName: sectors.name,
          routeId: schedules.routeId,
          routeName: routes.name,
          wasteType: routes.wasteType,
          sourceId: schedules.sourceId,
          sourceEntityName: sources.entityName,
          daysOfWeek: schedules.daysOfWeek,
          daysDisplay: schedules.daysDisplay,
          timeStart: schedules.timeStart,
          timeEnd: schedules.timeEnd,
          recommendations: schedules.recommendations,
          published: schedules.published,
          isDemo: schedules.isDemo,
          updatedAt: schedules.updatedAt,
          verificationId: verifications.id,
          verificationStatus: verifications.status,
          verifiedByName: verifications.verifiedByName,
          verifiedAt: verifications.verifiedAt,
          verificationObservations: verifications.observations,
        })
        .from(schedules)
        .innerJoin(sectors, eq(schedules.sectorId, sectors.id))
        .innerJoin(routes, eq(schedules.routeId, routes.id))
        .innerJoin(sources, eq(schedules.sourceId, sources.id))
        .leftJoin(verifications, eq(verifications.scheduleId, schedules.id))
        .orderBy(desc(schedules.updatedAt)),
      db
        .select({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          roleId: users.roleId,
          roleName: roles.name,
          isActive: users.isActive,
          createdAt: users.createdAt,
        })
        .from(users)
        .innerJoin(roles, eq(users.roleId, roles.id))
        .orderBy(users.id),
      db.select().from(roles).orderBy(roles.id),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(50),
    ]);

    return {
      communes: allCommunes,
      sectors: allSectors,
      neighborhoods: allNeighborhoods,
      geometries: allGeometries,
      routes: allRoutes,
      sources: allSources,
      schedules: allSchedules,
      users: allUsers,
      roles: allRoles,
      auditLogs: recentAudit,
    };
  } catch (err) {
    console.error('Failed to get admin dashboard data:', err);
    throw new Error('No fue posible cargar el panel administrativo.', {
      cause: err,
    });
  }
}

export async function getUsabilityEvaluations() {
  try {
    await ensureSeedData();
    return await db
      .select()
      .from(usabilityEvaluations)
      .orderBy(desc(usabilityEvaluations.createdAt));
  } catch (err) {
    console.error('Failed to get usability evaluations:', err);
    throw new Error('No fue posible cargar las evaluaciones de usabilidad.', {
      cause: err,
    });
  }
}
