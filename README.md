# RECOLECTA POPAYÁN

Plataforma cívica y operativa para la consulta ciudadana, georreferenciación y gestión documental de días, macrorutas y franjas horarias de recolección de residuos sólidos en el Municipio de Popayán, Cauca.

> **Base documental oficial:** La cobertura urbana, plazas de mercado, veredas y macrorutas precargadas corresponden al **Programa para la Prestación del Servicio Público de Aseo (PPSA) — Actualización Septiembre 2022** de **URBASER POPAYÁN S.A. E.S.P.** Para zonas sin horario desagregado en la tabla de macrorutas (Comuna 9 residencial y veredas rurales), el sistema conserva transparentemente su estado pendiente de confirmación.

## Tecnologías principales

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4 (modo claro/oscuro), Lucide Icons.
- **GIS y Cartografía:** Leaflet con OpenStreetMap (`2.4448, -76.6147`).
- **Backend:** Node.js + Express (`server.ts`) con API REST y validación Zod.
- **Base de datos:** PostgreSQL (Cloud SQL + PostGIS 3.6.4) con Drizzle ORM (`src/db/schema.ts`, `src/db/schema.sql`).
- **Autenticación y Seguridad:** Firebase Authentication + sesiones HMAC locales firmadas, contraseñas con `scrypt`, control de acceso por roles (RBAC), cabeceras de seguridad y CORS restringido.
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

Consulta `.env.example` antes de desplegar. Nunca almacenes contraseñas ni claves privadas en el repositorio.
En entornos Cloud SQL se utilizan `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER` y `SQL_ADMIN_PASSWORD`.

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

El portal ciudadano consulta el archivo `public/data/horarios.json` sin depender de PostgreSQL. Este archivo contiene registros transcritos de la página pública de Urbaser Popayán y puede editarse con un editor de texto o generarse desde una hoja de cálculo. Cada registro conserva fuente, fecha de consulta y observación. La fuente publica hora de inicio, no necesariamente hora final. Antes de publicar cambios, validar la transcripción y vigencia con el prestador.

La tabla no sustituye el panel administrativo ni la persistencia central: para que las ediciones realizadas desde un panel se compartan entre todos los usuarios y dispositivos, se debe conectar posteriormente a una base de datos o API de administración autenticada.


## Simplificación del portal ciudadano

La interfaz pública se concentra en la consulta de horarios y el mapa de Popayán.
Se retiraron de la navegación ciudadana las secciones de Evaluación y Administración
porque no estaban listas para uso público en esta versión.

El buscador consulta directamente `src/data/horarios.json`, normaliza tildes y
mayúsculas, tolera errores de escritura y presenta coincidencias similares para
que la persona elija el barrio o vereda correcto. La tarjeta de resultado muestra
días, hora de inicio, fuente y observaciones disponibles.

El mapa conserva la cartografía base de OpenStreetMap. No se dibujan recorridos
de vehículos ni polígonos que no estén respaldados por geometrías verificadas.
Debajo del mapa se informa que el seguimiento en tiempo real estará disponible
cuando existan datos de localización vehicular autorizados y verificables.


## Acceso administrativo y almacenamiento local

La pantalla administrativa utiliza usuario y contraseña locales configurados en `.env` (ADMIN_USERNAME y ADMIN_PASSWORD). Las evaluaciones ciudadanas se guardan en `DATA_DIR/evaluaciones_ciudadanas.json`, por defecto `D:/RECOLECTA-POPAYAN/data` en el paquete de Windows. No publiques `.env` ni las credenciales. El panel CRUD original de sectores/rutas aún requiere PostgreSQL; consulta `CONFIGURACION_ADMIN_Y_DATOS.txt`.
