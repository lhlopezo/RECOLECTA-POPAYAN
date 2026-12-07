# RECOLECTA POPAYÁN

Plataforma cívica y operativa para la consulta ciudadana, georreferenciación y gestión documental de días, macrorutas y franjas horarias de recolección de residuos sólidos en el Municipio de Popayán, Cauca.

> **Base documental oficial:** La cobertura urbana, plazas de mercado, veredas y macrorutas precargadas corresponden al **Programa para la Prestación del Servicio Público de Aseo (PPSA) — Actualización Septiembre 2022** de **URBASER POPAYÁN S.A. E.S.P.** Para zonas sin horario desagregado en la tabla de macrorutas (Comuna 9 residencial y veredas rurales), el sistema conserva transparentemente su estado pendiente de confirmación.

## Tecnologías principales

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (modo claro/oscuro), Lucide Icons.
- **GIS y Cartografía:** Leaflet con OpenStreetMap (`2.4448, -76.6147`).
- **Backend:** Node.js + Express (`server.ts`) con API REST y validación Zod.
- **Base de datos:** PostgreSQL (Cloud SQL + PostGIS 3.6.4) con Drizzle ORM (`src/db/schema.ts`, `src/db/schema.sql`).
- **Autenticación y Seguridad:** acceso administrativo local configurado mediante variables de entorno, sesiones HMAC firmadas con secreto obligatorio, control de acceso por roles (RBAC), protección de historial de evaluaciones, limitación de intentos y cabeceras HTTP de seguridad.
- **Pruebas:** Vitest + Supertest (unitarias e integración API) y Playwright (E2E y responsive).

## Estructura del proyecto

- `server.ts`: Servidor Express principal, API REST y servido SPA/Vite.
- `src/db/`: Esquema relacional Drizzle (`schema.ts`), script SQL (`schema.sql`), pool de conexión (`index.ts`), repositorio (`repository.ts`) y semilla oficial del PPSA Popayán (`seed.ts`).
- `src/routes/`: Rutas públicas (`/api/public/*`), autenticación (`/api/auth/*`), administración (`/api/admin/*`) y evaluación de experiencia ciudadana (`/api/usability/*`).
- `src/middleware/`: Middleware de autenticación y verificación de roles (`auth.ts`).
- `src/lib/`: Utilidades geoespaciales (`geo.ts`), seguridad (`security.ts`), esquemas Zod (`validation.ts`) y configuración Firebase.
- `src/components/`: `CitizenPortal.tsx`, `PopayanMap.tsx`, `AdminPanel.tsx`, `UsabilityEvaluationView.tsx`.
- `tests/`: Pruebas unitarias, de API (`tests/*.test.ts`) y E2E (`tests/e2e/*.spec.ts`).
- `docs/`: Documentación técnica, matrices QA, manuales operativos y calidad del servicio.

## Variables de entorno

Consulta `.env.example` antes de desplegar. `ADMIN_PASSWORD` debe ser una contraseña aleatoria de al menos 14 caracteres y `SESSION_SECRET` debe ser aleatorio y tener al menos 32 bytes. Nunca almacenes contraseñas ni claves privadas en el repositorio.
Para la conexión de la aplicación se utilizan `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME` y, cuando el proveedor lo requiera, `SQL_SSL=true`. Para tareas de Drizzle Kit se utilizan `SQL_ADMIN_USER` y `SQL_ADMIN_PASSWORD`.

## Instalación y ejecución local

```bash
npm install
npm run dev
```

Para construir y ejecutar en producción:

```bash
npm run build
npm run start
```

Para crear las tablas manualmente en PostgreSQL estándar puedes utilizar `src/db/schema.sql` o Drizzle Kit (`npx drizzle-kit push`).

## Ejecución de pruebas

```bash
# Pruebas unitarias y de integración API (Vitest)
npm test

# Pruebas E2E en navegador (requiere binarios de Chromium: npx playwright install chromium)
npm run test:e2e
```


## Tabla maestra de horarios públicos

El portal ciudadano importa `src/data/horarios.json` como fuente de datos estática y no depende de PostgreSQL para las consultas públicas. El archivo forma parte del código fuente y Vite lo incorpora durante `npm run build`. Este archivo contiene registros transcritos de la página pública de Urbaser Popayán y puede editarse con un editor de texto o generarse desde una hoja de cálculo. Cada registro conserva fuente, fecha de consulta y observación. La fuente publica hora de inicio, no necesariamente hora final. Antes de publicar cambios, validar la transcripción y vigencia con el prestador.

La tabla no sustituye el panel administrativo ni la persistencia central: para que las ediciones realizadas desde un panel se compartan entre todos los usuarios y dispositivos, se debe conectar posteriormente a una base de datos o API de administración autenticada.


## Portal ciudadano, evaluación y administración

La navegación de la aplicación incluye Portal Ciudadano, Evaluación Ciudadana, Administración y Nosotros. El portal consulta los datos de horarios incluidos en `src/data/horarios.json`, normaliza tildes y mayúsculas y permite encontrar coincidencias de barrios o veredas.

El formulario de evaluación admite envíos ciudadanos; el historial, los comentarios y los resultados agregados se muestran únicamente a personal autenticado. La administración utiliza credenciales de entorno y las operaciones CRUD de sectores, rutas y horarios requieren una base PostgreSQL configurada.

El mapa conserva la cartografía base de OpenStreetMap. No se dibujan recorridos de vehículos ni polígonos que no estén respaldados por geometrías verificadas. El seguimiento en tiempo real queda pendiente hasta disponer de datos de localización vehicular autorizados y verificables.

## Acceso administrativo y almacenamiento local

La pantalla administrativa utiliza usuario y contraseña locales configurados en `.env` (`ADMIN_USERNAME` y `ADMIN_PASSWORD`) y requiere `SESSION_SECRET` para firmar sesiones. Las evaluaciones ciudadanas se guardan en `DATA_DIR/evaluaciones_ciudadanas.json`, por defecto `./data` respecto al directorio de ejecución. No publiques `.env` ni las credenciales. El panel CRUD original de sectores/rutas aún requiere PostgreSQL; consulta `CONFIGURACION_ADMIN_Y_DATOS.txt`.


## Despliegue en Hostinger

- Runtime: Node.js 22.
- Directorio raíz: `./`.
- Instalación: `npm ci`.
- Comando de compilación: `npm run build`.
- Archivo de inicio: `server.js` (equivalente a `npm start`).

La compilación debe ejecutarse antes de arrancar el servidor, porque en producción se sirve `dist/index.html`. Configura en Hostinger `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SESSION_SECRET`, `DATA_DIR`, `APP_URL` y `ALLOWED_ORIGINS`. Añade las variables `SQL_*` solo cuando exista una base PostgreSQL configurada.
