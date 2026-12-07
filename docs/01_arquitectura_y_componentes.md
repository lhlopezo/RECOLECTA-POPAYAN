# Arquitectura del Sistema y Diagrama de Componentes — RECOLECTA POPAYÁN

## 1. Visión arquitectónica
RECOLECTA POPAYÁN implementa una arquitectura cliente-servidor desacoplada sobre un único servicio web Node.js/Express que expone la API REST (`/api/*`) y sirve la aplicación SPA de React + TypeScript.

### Capas del sistema
1. **Capa de Presentación (SPA React + Tailwind CSS + Leaflet):**
   - `CitizenPortal`: Búsqueda con autocompletado, selección manual, geolocalización con consentimiento explícito, visualización de horarios verificados y fuentes.
   - `PopayanMap`: Mapa interactivo Leaflet/OpenStreetMap centrado en Popayán (`2.4448, -76.6147`) que dibuja únicamente geometrías existentes en base de datos.
   - `AdminPanel`: Gestión protegida de comunas, barrios, sectores, geometrías, rutas, horarios, fuentes, importación CSV y auditoría.
   - `UsabilityEvaluationView`: Registro empírico de sesiones de prueba con ciudadanos.
2. **Capa de Seguridad y Control de Acceso (`src/middleware/auth.ts`):**
   - Verificación de tokens Firebase ID Token y sesiones HMAC locales firmadas.
   - Control de acceso basado en roles (`superadmin`, `editor`, `verificador`, `consulta`).
   - Validación estricta de entradas mediante esquemas Zod (`src/lib/validation.ts`).
3. **Capa de Lógica de Negocio y API REST (`src/routes/*`):**
   - Filtrado estricto en endpoints ciudadanos: solo se exponen horarios con `published = true` y `verifications.status = 'verificado'`.
   - Bloqueo de publicación sin fuente asociada ni verificación aprobada.
   - Cálculo geoespacial sin persistencia de coordenadas personales del ciudadano (`src/lib/geo.ts`).
4. **Capa de Persistencia (`src/db/*`):**
   - PostgreSQL en Cloud SQL con extensión PostGIS 3.6.4 habilitada y ORM Drizzle tipado.

## 2. Diagrama de componentes

```mermaid
flowchart TB
  Browser[Navegador Web / Móvil] --> TopBar[App Shell React]
  TopBar --> Citizen[Portal Ciudadano]
  TopBar --> Map[Mapa Leaflet / OSM]
  TopBar --> Admin[Panel Administrativo]
  TopBar --> Usability[Evaluación Ciudadana]

  Citizen -->|GET /api/public/*| Express[Servidor Express API REST]
  Map -->|GET /api/public/sectors| Express
  Usability -->|GET/POST /api/usability/*| Express
  Admin -->|Bearer Token + /api/admin/*| AuthMW[Middleware Auth + RBAC]
  AuthMW --> Express

  Express --> Zod[Validación Zod]
  Zod --> Repo[Repositorio Drizzle ORM]
  Repo --> PG[(PostgreSQL + PostGIS)]
  AuthMW --> FB[Firebase Admin Auth]
```
