import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  communes,
  neighborhoods,
  roles,
  routes,
  schedules,
  sectorGeometries,
  sectors,
  sources,
  verifications,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Roles base del sistema
  const roleDefs = [
    {
      name: 'superadmin',
      description: 'Control total de usuarios, catálogos, fuentes, verificaciones y auditoría.',
    },
    {
      name: 'editor',
      description: 'Gestión de comunas, barrios, sectores, rutas, horarios y fuentes.',
    },
    {
      name: 'verificador',
      description: 'Validación documental, aprobación y publicación de horarios.',
    },
    {
      name: 'consulta',
      description: 'Acceso de solo lectura a reportes operativos y bitácora.',
    },
  ];

  for (const r of roleDefs) {
    await db
      .insert(roles)
      .values(r)
      .onConflictDoNothing({ target: roles.name });
  }

  // Verificar si todavía existen datos de la antigua versión DEMO para reemplazarlos por el PPSA oficial
  const oldDemoCheck = await db
    .select({ id: sectors.id })
    .from(sectors)
    .where(eq(sectors.code, 'SEC-DEMO-01'))
    .limit(1);

  if (oldDemoCheck.length > 0) {
    await db.delete(verifications);
    await db.delete(schedules);
    await db.delete(sectorGeometries);
    await db.delete(neighborhoods);
    await db.delete(routes);
    await db.delete(sources);
    await db.delete(sectors);
    await db.delete(communes);
  }

  const [{ value: existingSectors }] = await db.select({ value: count() }).from(sectors);
  if (existingSectors > 0) {
    return;
  }

  // 2. Comunas oficiales del Municipio de Popayán + Zona Rural (Tabla 1 y Tabla 5, PPSA 2022)
  const communeRows = await db
    .insert(communes)
    .values([
      { code: 'COM-01', name: 'Comuna 1', isDemo: false },
      { code: 'COM-02', name: 'Comuna 2', isDemo: false },
      { code: 'COM-03', name: 'Comuna 3', isDemo: false },
      { code: 'COM-04', name: 'Comuna 4', isDemo: false },
      { code: 'COM-05', name: 'Comuna 5', isDemo: false },
      { code: 'COM-06', name: 'Comuna 6', isDemo: false },
      { code: 'COM-07', name: 'Comuna 7', isDemo: false },
      { code: 'COM-08', name: 'Comuna 8', isDemo: false },
      { code: 'COM-09', name: 'Comuna 9', isDemo: false },
      { code: 'ZONA-RURAL', name: 'Área Rural y Veredas de Popayán', isDemo: false },
    ])
    .returning();

  const communeByCode = new Map(communeRows.map((c) => [c.code, c]));

  // 3. Sectores operativos de Popayán según PPSA Septiembre 2022
  const sectorRows = await db
    .insert(sectors)
    .values([
      {
        code: 'SEC-COM-01',
        name: 'Comuna 1 — Sector Norte y La Estancia',
        description:
          'Cobertura urbana de la Comuna 1 (El Recuerdo, Prados del Norte, La Estancia, Belalcázar, Catay, Villa Olímpica y alrededores). Atención nocturna por Macrorutas 21 y 22.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-02',
        name: 'Comuna 2 — Sector Norte y Noroccidental',
        description:
          'Cobertura urbana de la Comuna 2 (La Aldea, Bello Horizonte Norte, Villa del Norte, La Paz, Santiago de Cali, Bosques del Pinar y alrededores). Atención diurna (Macroruta 12) y nocturna (Macroruta 22).',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-03',
        name: 'Comuna 3 — Yanaconas y Nororiente',
        description:
          'Cobertura urbana de la Comuna 3 (Yambitará, Aída Lucía, Villa Docente, Yanaconas, Pueblillo, La Ximena, Contorno Estadio y alrededores). Atención por Macroruta 22.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-04',
        name: 'Comuna 4 — Centro Histórico y Zona Central',
        description:
          'Cobertura urbana de la Comuna 4 (Centro Histórico, Parque Caldas, Cadillal, Puente del Humilladero, Pomona, Barrio Bolívar y alrededores). Incluye rutas diurnas, nocturnas, dominicales y recolección de césped.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-05',
        name: 'Comuna 5 — Sector Suroriental y Las Ferias',
        description:
          'Cobertura urbana de la Comuna 5 (Las Ferias, La Floresta, Moscopán, Santa Inés, Belén, Barrio Caldas, Los Sauces, Los Lagos y alrededores). Atención por Macroruta 12.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-06',
        name: 'Comuna 6 — Sector Sur y Alfonso López',
        description:
          'Cobertura urbana de la Comuna 6 (Alfonso López, Los Comuneros, Sindical, Boquerón, Calicanto, Santa Mónica, Nuevo Japón y alrededores). Atención por Macrorutas 12 y 21.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-07',
        name: 'Comuna 7 — Sector Suroccidental y Tomás Cipriano',
        description:
          'Cobertura urbana de la Comuna 7 (Tomás Cipriano, Chapinero, Las Palmas, Solidaridad, Santo Domingo, Nazaret, Pajonal, Santafé y alrededores). Atención por Macroruta 11.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-08',
        name: 'Comuna 8 — Pandiguando y Sector Occidental',
        description:
          'Cobertura urbana de la Comuna 8 (Pandiguando, Camilo Torres, Junín, Minuto de Dios, José María Obando, La Esmeralda, El Edén y alrededores). Atención por Macroruta 21.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-COM-09',
        name: 'Comuna 9 — Lomas de Granada y La María (Pendiente de detalle de macroruta)',
        description:
          'Comuna 9 incluida dentro del área oficial de prestación (Tabla 1 y Tabla 5 del PPSA 2022). La Tabla 8 de macrorutas no desagrega su frecuencia residencial, por lo que requiere confirmación directa con la línea de atención.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-PLAZAS',
        name: 'Plazas de Mercado de Popayán',
        description:
          'Cobertura especial de plazas de mercado: Barrio Bolívar, La Esmeralda, Alfonso López, Las Palmas y Bello Horizonte (Macrorutas 13 y 27).',
        isActive: true,
        isDemo: false,
        coverageStatus: 'parcial',
      },
      {
        code: 'SEC-RURAL-VEREDAS',
        name: 'Área Rural y Veredas de Popayán (Frecuencias por confirmar)',
        description:
          'Veredas y parcelaciones incluidas en el área de prestación rural (Tabla 1 y Tabla 5 del PPSA 2022). Sus días y franjas específicas están sujetas a programación vial y no aparecen desagregadas en la Tabla 8.',
        isActive: true,
        isDemo: false,
        coverageStatus: 'sin_cartografia',
      },
    ])
    .returning();

  const sectorByCode = new Map(sectorRows.map((s) => [s.code, s]));

  // 4. Barrios y localidades reales extraídos del documento oficial PPSA Popayán (Septiembre 2022)
  const neighborhoodGroups: Array<{
    communeCode: string;
    sectorCode: string;
    names: string[];
  }> = [
    {
      communeCode: 'COM-01',
      sectorCode: 'SEC-COM-01',
      names: [
        'El Recuerdo',
        'Prados del Norte',
        'La Estancia',
        'Belalcázar',
        'Parque Carlos Albán',
        'Champagnat',
        'Loma Linda',
        'Avenida La Estación',
        'Bloques de Pubenza',
        'Los Rosales',
        'Modelo',
        'Catay - Toscana',
        'Parque Carantanta',
        'Terminal de Transportes',
        'Villa Olímpica',
        'Machángara',
        'Avenida Papal',
      ],
    },
    {
      communeCode: 'COM-02',
      sectorCode: 'SEC-COM-02',
      names: [
        'La Aldea',
        'El Placer',
        'Rincón Primaveral',
        'Bello Horizonte',
        'Los Andes',
        'Cancha El Uvo',
        'Urbanización El Roble',
        'Barrio Toez',
        'San Felipe',
        'La Esperanza',
        'Las Orquídeas',
        'El Encanto',
        'Calle Mocha',
        'Santiago de Cali',
        'Rincón de Comfacauca',
        'El Pontón',
        'Zulemaida',
        'San Gerardo',
        'San Cristóbal',
        'La Gran Bretaña',
        'Rincón del Uvo',
        'Bosque de Morinda',
        'San Fernando',
        'Bella Vista',
        'Piedra Norte',
        'La Paz',
        'Villa del Norte',
        'Rincón de Coomeva',
        'Matamoros',
        'La Florida',
        'Cruz Roja',
        'Nueva Alianza',
        'San Ignacio',
        'Arboleda',
        'Aires de Pubenza',
        'Nueva Galilea',
        'Morinda',
        'Bosques del Pinar',
        'Santa Lucía',
        'Portales del Bosque',
        'Villa del Viento',
        'Río Vista',
        'Campo Bello',
      ],
    },
    {
      communeCode: 'COM-03',
      sectorCode: 'SEC-COM-03',
      names: [
        'La Ximena',
        'Yambitará',
        'Aída Lucía',
        'Villa Docente',
        'Arcos de Yanaconas',
        'Las Violetas',
        'Colina Campestre',
        'Pueblillo',
        'Parque de la Salud',
        'Ciudad Jardín',
        'Portales del Norte',
        'Parques Palace',
        'Guayacanes',
        'Galicia',
        'Alicante',
        'Guaduales de la Hacienda',
        'Nogales de la Hacienda',
        'Vega Prieto',
        'Sotará',
        'Contorno Estadio',
        'Yanaconas',
      ],
    },
    {
      communeCode: 'COM-04',
      sectorCode: 'SEC-COM-04',
      names: [
        'Centro Histórico - Parque Caldas',
        'Puente del Humilladero',
        'Parque Mosquera',
        'Cadillal',
        'Nueva Granada',
        'Normal Superior',
        'Barrio Colombia',
        'Parque San Camilo',
        'Parque Benito Juárez',
        'Rincón Payanés',
        'El Morro',
        'Balcones de Pomona',
        'Bosques de Pomona',
        'Avenida Pomona',
        'Barrio Bolívar',
      ],
    },
    {
      communeCode: 'COM-05',
      sectorCode: 'SEC-COM-05',
      names: [
        'Urbanización Las Ferias',
        'Las Ferias',
        'Coliseo de Ferias',
        'La Floresta',
        'Berlín',
        'Portal de Las Ferias',
        'El Suizo',
        'Fucha',
        'Moscopán',
        'Santa Inés',
        'Villa Helena',
        'La Primavera',
        'Santa Catalina II Etapa',
        'Belén',
        'La Ermita',
        'Barrio Caldas',
        'El Refugio',
        'San Andrés',
        'Alameda',
        'Los Sauces',
        'La María Oriente',
        'Siloé (Comuna 5)',
        'Los Andes (Comuna 5)',
        'Los Lagos',
        'Avelino Ull',
        'Los Braceros',
      ],
    },
    {
      communeCode: 'COM-06',
      sectorCode: 'SEC-COM-06',
      names: [
        'San Rafael El Limonar',
        'El Deán Bajo',
        'La Colina',
        'Brisas de la Ladera',
        'Nueva Frontera',
        'Loma de la Virgen',
        'Barrio Jorge Eliécer Gaitán',
        'La Paz Sur',
        'Boquerón',
        'San José de los Tejales',
        'Barrio Veraneras',
        'Avenida Calicanto',
        'Venecia',
        'Santa Mónica',
        'Rincón de Confacauca',
        'Sindical',
        'Nuevo Japón',
        'Los Comuneros',
        'La Gran Victoria',
        'Alfonso López',
      ],
    },
    {
      communeCode: 'COM-07',
      sectorCode: 'SEC-COM-07',
      names: [
        'Tomás Cipriano',
        'Retiro Bajo',
        'Retiro Alto',
        'Versalles',
        'El Diamante',
        'La Campiña',
        'Chapinero',
        'La Eroica',
        'Solidaridad',
        'Las Vegas',
        'Mirador',
        '31 de Marzo',
        'Los Campos',
        'La Isabela',
        'La Independencia',
        'Colombia',
        'Corsocial',
        'Las Palmas',
        'Villa Occidente',
        'La Unión',
        'Santa Librada',
        'Villa España',
        'Palmas 2',
        'Santo Domingo',
        'Nazaret',
        'Valparaíso',
        'Perpetuo Socorro',
        'Pajonal',
        'Santafé',
        'Villa del Carmen',
        'Los Cristales',
        'Barrio Samuel',
      ],
    },
    {
      communeCode: 'COM-08',
      sectorCode: 'SEC-COM-08',
      names: [
        'Pandiguando',
        'Camilo Torres',
        'Junín',
        'La Sombrilla',
        'Carlos Primero',
        'Minuto de Dios',
        'Guayabal',
        'Libertador',
        'José María Obando',
        'Santa Elena',
        'Canadá',
        'Popular',
        'El Edén',
        'Nuevo San José',
        'Benjamín Iragorri',
        'La Esmeralda',
      ],
    },
    {
      communeCode: 'COM-09',
      sectorCode: 'SEC-COM-09',
      names: [
        'La María',
        'Ciudad 2000',
        '5 de Abril',
        'San Antonio de Padua',
        'La Capitana',
        'La Isla',
        'Los Naranjos',
        'Urapanes',
        'Vegas del Cauca',
        'Lomas de Comfacauca',
        'Valle del Ortiga',
        'Lomas de Granada',
      ],
    },
    {
      communeCode: 'COM-04',
      sectorCode: 'SEC-PLAZAS',
      names: [
        'Plaza de Mercado Barrio Bolívar',
        'Plaza de Mercado La Esmeralda',
        'Plaza de Mercado Alfonso López',
        'Plaza de Mercado Las Palmas',
        'Plaza de Mercado Bello Horizonte',
      ],
    },
    {
      communeCode: 'ZONA-RURAL',
      sectorCode: 'SEC-RURAL-VEREDAS',
      names: [
        'Vereda Torres',
        'Vereda Puelenje',
        'Parcelación La Fortaleza',
        'Vereda El Arenal',
        'Vereda El Boquerón',
        'Vereda La Cabuyera',
        'Vereda Barrio Plateado',
        'Vereda Siloé',
        'Vereda Julumito',
        'Vereda Cajete',
        'Vereda Clarete',
        'Vereda El Sendero',
        'Vereda Río Blanco',
        'Parcelación La Floresta',
        'Vereda González',
      ],
    },
  ];

  const neighborhoodInserts: Array<{
    name: string;
    communeId: number;
    sectorId: number;
    isDemo: boolean;
  }> = [];

  for (const grp of neighborhoodGroups) {
    const comm = communeByCode.get(grp.communeCode);
    const sec = sectorByCode.get(grp.sectorCode);
    if (!comm || !sec) continue;
    for (const n of grp.names) {
      neighborhoodInserts.push({
        name: n,
        communeId: comm.id,
        sectorId: sec.id,
        isDemo: false,
      });
    }
  }

  await db
    .insert(neighborhoods)
    .values(neighborhoodInserts)
    .onConflictDoNothing();

  // 5. Puntos referenciales reales por comuna en el casco urbano de Popayán (sin inventar polígonos catastrales)
  const geoPoints: Array<{
    sectorCode: string;
    lat: number;
    lng: number;
    note: string;
  }> = [
    {
      sectorCode: 'SEC-COM-01',
      lat: 2.4565,
      lng: -76.5975,
      note: 'Punto referencial urbano de Comuna 1 (zona La Estancia / Norte). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-02',
      lat: 2.473,
      lng: -76.588,
      note: 'Punto referencial urbano de Comuna 2 (sector Villa del Norte / La Aldea). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-03',
      lat: 2.454,
      lng: -76.584,
      note: 'Punto referencial urbano de Comuna 3 (sector Yanaconas / Yambitará). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-04',
      lat: 2.4419,
      lng: -76.6063,
      note: 'Punto referencial urbano de Comuna 4 (Centro Histórico / Parque Caldas). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-05',
      lat: 2.4355,
      lng: -76.596,
      note: 'Punto referencial urbano de Comuna 5 (sector Las Ferias / Belén). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-06',
      lat: 2.431,
      lng: -76.613,
      note: 'Punto referencial urbano de Comuna 6 (sector Alfonso López / Comuneros). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-07',
      lat: 2.432,
      lng: -76.625,
      note: 'Punto referencial urbano de Comuna 7 (sector Tomás Cipriano / Las Palmas). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-08',
      lat: 2.443,
      lng: -76.6215,
      note: 'Punto referencial urbano de Comuna 8 (sector Pandiguando / La Esmeralda). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-COM-09',
      lat: 2.4405,
      lng: -76.634,
      note: 'Punto referencial urbano de Comuna 9 (sector Lomas de Granada / La María). El PPSA 2022 no adjunta polígonos GIS oficiales.',
    },
    {
      sectorCode: 'SEC-PLAZAS',
      lat: 2.4465,
      lng: -76.6125,
      note: 'Punto referencial central de Plazas de Mercado (Barrio Bolívar y red de plazas).',
    },
  ];

  await db.insert(sectorGeometries).values(
    geoPoints
      .map((gp) => {
        const sec = sectorByCode.get(gp.sectorCode);
        if (!sec) return null;
        return {
          sectorId: sec.id,
          geometryType: 'Point' as const,
          geojson: {
            type: 'Point' as const,
            coordinates: [gp.lng, gp.lat],
          },
          centroidLat: gp.lat,
          centroidLng: gp.lng,
          sourceNote: gp.note,
          isDemo: false,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
  );

  // 6. Macrorutas oficiales de recolección (Tabla 8, página 16 del PPSA 2022)
  const routeRows = await db
    .insert(routes)
    .values([
      {
        code: 'MACRORUTA-11',
        name: 'Macroruta 11 — Recolección Comuna 7 (Diurna)',
        wasteType: 'ordinarios',
        description: 'Macroruta oficial de recolección domiciliaria para la Comuna 7.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-12',
        name: 'Macroruta 12 — Recolección Comunas 2, 4, 5 y 6 (Diurna)',
        wasteType: 'ordinarios',
        description: 'Macroruta oficial de recolección diurna para las Comunas 2, 4, 5 y 6.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-13-PLAZAS',
        name: 'Macroruta 13 — Plazas de Mercado',
        wasteType: 'ordinarios',
        description: 'Recolección en plazas de mercado (Bolívar, La Esmeralda, Alfonso López, Las Palmas, Bello Horizonte).',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-17',
        name: 'Macroruta 17 — Sector Centro, Vías Principales (Dominical Diurna)',
        wasteType: 'ordinarios',
        description: 'Recolección dominical en vías principales del Sector Centro.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-27',
        name: 'Macroruta 27 — Centro Vías Principales y Plazas de Mercado (Dominical)',
        wasteType: 'ordinarios',
        description: 'Recolección dominical en vías principales del centro, puntos y plazas de mercado.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-21',
        name: 'Macroruta 21 — Recolección Comunas 1, 4, 6 y 8 (Nocturna)',
        wasteType: 'ordinarios',
        description: 'Macroruta oficial nocturna para las Comunas 1, 4, 6 y 8.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-22',
        name: 'Macroruta 22 — Recolección Comunas 1, 2, 3 y 4 (Nocturna)',
        wasteType: 'ordinarios',
        description: 'Macroruta oficial nocturna para las Comunas 1, 2, 3 y 4.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'MACRORUTA-23',
        name: 'Macroruta 23 — Centro Histórico y Residuos de Césped',
        wasteType: 'organicos',
        description: 'Recolección en Centro Histórico y residuos de corte de césped.',
        isActive: true,
        isDemo: false,
      },
      {
        code: 'RUTA-RURAL-PEND',
        name: 'Cobertura Rural y Veredas (Frecuencia por confirmar)',
        wasteType: 'ordinarios',
        description: 'Cobertura rural contemplada en Tabla 1 y Tabla 5 del PPSA sin franja horaria desagregada en Tabla 8.',
        isActive: true,
        isDemo: false,
      },
    ])
    .returning();

  const routeByCode = new Map(routeRows.map((r) => [r.code, r]));

  // 7. Fuente documental oficial (PPSA URBASER POPAYÁN S.A. E.S.P. - Septiembre 2022)
  const [officialSource] = await db
    .insert(sources)
    .values({
      entityName: 'URBASER POPAYÁN S.A. E.S.P.',
      documentTitle:
        'Programa para la Prestación del Servicio Público de Aseo (PPSA) — Actualización Septiembre 2022',
      referenceUrl: 'https://www.urbaserpopayan.co/',
      consultedAt: new Date('2022-09-30T12:00:00Z'),
      recordedByName: 'Dirección Operativa de Datos Cívicos',
      notes:
        'Documento oficial emitido bajo Resolución 0288 de 2015, Decreto 1077 de 2015 y PGIRS de Popayán (Decreto 421 de 2016). Atención al cliente: Carrera 4 No. 2-23 Centro Histórico · PBX (57 2) 820 62 33 / 820 62 17.',
      isDemo: false,
    })
    .returning();

  const standardRec =
    'Según el Art. 17 del Decreto 1077 de 2015 (Tabla 6 del PPSA): presente los residuos en recipientes retornables o bolsas cerradas sobre el andén o unidad de almacenamiento, evitando obstrucción peatonal o vehicular y con una anticipación máxima de tres (3) horas antes de la recolección.';

  // 8. Programación oficial de horarios según Tabla 8 (Pág. 16)
  const scheduleDefs: Array<{
    sectorCode: string;
    routeCode: string;
    days: string[];
    timeStart: string;
    timeEnd: string;
    recommendations: string;
    verified: boolean;
    observations: string;
  }> = [
    {
      sectorCode: 'SEC-COM-07',
      routeCode: 'MACRORUTA-11',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: standardRec,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 11 — Comuna 7) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-02',
      routeCode: 'MACRORUTA-12',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: standardRec,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 12 — Comunas 2, 4, 5 y 6) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-12',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: standardRec,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 12 — Comunas 2, 4, 5 y 6) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-05',
      routeCode: 'MACRORUTA-12',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: standardRec,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 12 — Comunas 2, 4, 5 y 6) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-06',
      routeCode: 'MACRORUTA-12',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: standardRec,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 12 — Comunas 2, 4, 5 y 6) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-01',
      routeCode: 'MACRORUTA-21',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 21 — Comunas 1, 4, 6 y 8) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-21',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 21 — Comunas 1, 4, 6 y 8) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-06',
      routeCode: 'MACRORUTA-21',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 21 — Comunas 1, 4, 6 y 8) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-08',
      routeCode: 'MACRORUTA-21',
      days: ['Lunes', 'Miércoles', 'Viernes'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 21 — Comunas 1, 4, 6 y 8) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-01',
      routeCode: 'MACRORUTA-22',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 22 — Comunas 1, 2, 3 y 4) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-02',
      routeCode: 'MACRORUTA-22',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 22 — Comunas 1, 2, 3 y 4) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-03',
      routeCode: 'MACRORUTA-22',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 22 — Comunas 1, 2, 3 y 4) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-22',
      days: ['Martes', 'Jueves', 'Sábado'],
      timeStart: '17:00',
      timeEnd: '05:00',
      recommendations: `${standardRec} Turno nocturno (17:00 a 05:00 del día siguiente).`,
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 22 — Comunas 1, 2, 3 y 4) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-17',
      days: ['Domingo'],
      timeStart: '06:00',
      timeEnd: '18:00',
      recommendations: 'Aplica específicamente para vías principales del Sector Centro.',
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 17 — Sector Centro, Vías Principales) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-27',
      days: ['Domingo'],
      timeStart: '10:00',
      timeEnd: '22:00',
      recommendations: 'Aplica para vías principales y puntos críticos del Sector Centro.',
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 27 — Sector centro, vías principales y puntos) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-COM-04',
      routeCode: 'MACRORUTA-23',
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
      timeStart: '16:00',
      timeEnd: '00:00',
      recommendations: 'Servicio en Centro Histórico y recolección de residuos de corte de césped.',
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 23 — Centro histórico, Residuos de césped) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-PLAZAS',
      routeCode: 'MACRORUTA-13-PLAZAS',
      days: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
      timeStart: '05:00',
      timeEnd: '17:00',
      recommendations: 'Disposición exclusiva en puntos internos y acopios autorizados de cada plaza de mercado.',
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 13 — Plazas de mercado) del PPSA Septiembre 2022.',
    },
    {
      sectorCode: 'SEC-PLAZAS',
      routeCode: 'MACRORUTA-27',
      days: ['Domingo'],
      timeStart: '10:00',
      timeEnd: '22:00',
      recommendations: 'Servicio dominical en plazas de mercado autorizadas.',
      verified: true,
      observations: 'Confirmado en Tabla 8 (Macroruta 27 — Plazas de mercado) del PPSA Septiembre 2022.',
    },
    // Comuna 9: presente en Tabla 1 y Tabla 5, sin fila desagregada en Tabla 8 -> pendiente de confirmación de microruta
    {
      sectorCode: 'SEC-COM-09',
      routeCode: 'RUTA-RURAL-PEND',
      days: ['Por confirmar'],
      timeStart: '00:00',
      timeEnd: '00:00',
      recommendations: 'Comuna 9 incluida en el área de prestación del servicio; verificar microruta vigente al PBX (57 2) 820 62 33.',
      verified: false,
      observations: 'La Comuna 9 aparece en Tabla 1 y Tabla 5, pero no figura desagregada en Tabla 8 del PPSA 2022.',
    },
    // Área rural: presente en Tabla 1 y Tabla 5, sin días/horas en Tabla 8 -> pendiente de confirmación
    {
      sectorCode: 'SEC-RURAL-VEREDAS',
      routeCode: 'RUTA-RURAL-PEND',
      days: ['Por confirmar'],
      timeStart: '00:00',
      timeEnd: '00:00',
      recommendations: 'Cobertura rural sujeta a programación operativa y condiciones de vía según PPSA 2022.',
      verified: false,
      observations: 'Veredas incluidas en Tabla 1 y Tabla 5 del PPSA 2022 sin detalle horario en Tabla 8.',
    },
  ];

  for (const item of scheduleDefs) {
    const sec = sectorByCode.get(item.sectorCode);
    const rt = routeByCode.get(item.routeCode);
    if (!sec || !rt) continue;

    const [createdSch] = await db
      .insert(schedules)
      .values({
        sectorId: sec.id,
        routeId: rt.id,
        sourceId: officialSource.id,
        daysOfWeek: item.days,
        daysDisplay: item.days.join(', '),
        timeStart: item.timeStart,
        timeEnd: item.timeEnd,
        recommendations: item.recommendations,
        published: item.verified,
        isDemo: false,
      })
      .returning();

    await db.insert(verifications).values({
      scheduleId: createdSch.id,
      status: item.verified ? 'verificado' : 'pendiente',
      verifiedByName: item.verified ? 'Verificación Documental PPSA 2022' : null,
      verifiedAt: item.verified ? new Date('2022-09-30T12:00:00Z') : null,
      observations: item.observations,
    });
  }
}
