# Matrices de Requisitos y Trazabilidad

## 1. Matriz de Requisitos Funcionales y No Funcionales

| Código | Categoría | Descripción del requisito | Prioridad |
| :--- | :--- | :--- | :--- |
| RF-01 | Portal Ciudadano | Buscador con autocompletado y selección manual de barrios/sectores. | Alta |
| RF-02 | Portal Ciudadano | Geolocalización opcional con solicitud explícita de permiso sin guardar ubicación. | Alta |
| RF-03 | Portal Ciudadano | Visualización de días, franja, recomendaciones, fuente, fecha de actualización y verificación. | Alta |
| RF-04 | Portal Ciudadano | Manejo transparente de ausencia de información o datos pendientes de verificación. | Alta |
| RF-05 | Mapa GIS | Mapa Leaflet/OSM centrado en Popayán que dibuje únicamente geometrías reales de BD con aviso si es parcial. | Alta |
| RF-06 | Administración | Panel protegido con roles, CRUD completo, importación CSV y confirmaciones críticas. | Alta |
| RF-07 | Fuentes | Bloqueo estricto de publicación sin fuente documental y estado `verificado`. | Crítica |
| RF-08 | Usabilidad | Módulo para registrar evaluaciones reales de las 5 tareas ciudadanas. | Media |
| RNF-01 | Seguridad | Hash `scrypt`, tokens verificados en servidor, validación Zod, CORS controlado y bitácora de auditoría. | Crítica |
| RNF-02 | Calidad | Suite automatizada Vitest/Supertest y especificación E2E Playwright sin inventar resultados. | Alta |

## 2. Matriz de Trazabilidad

| Requisito | Módulo / Componente | Tablas BD asociadas | Casos de prueba |
| :--- | :--- | :--- | :--- |
| RF-01 | `CitizenPortal.tsx`, `GET /api/public/search` | `communes`, `sectors`, `neighborhoods` | TC-API-08 |
| RF-02 | `CitizenPortal.tsx`, `POST /api/public/locate` | `sector_geometries` | TC-UNIT-01..04, TC-API-05..06, TC-API-11 |
| RF-03 | `CitizenPortal.tsx`, `GET /api/public/sectors/:id` | `schedules`, `routes`, `sources`, `verifications` | TC-UNIT-08, TC-API-07 |
| RF-04 | `CitizenPortal.tsx`, `repository.ts` | `schedules`, `verifications` | TC-API-09, TC-API-10 |
| RF-05 | `PopayanMap.tsx` | `sector_geometries`, `sectors` | TC-E2E-01 (pendiente de navegador) |
| RF-06 | `AdminPanel.tsx`, `src/routes/admin.ts` | Todas las tablas administrativas + `audit_logs` | TC-API-02..04 |
| RF-07 | `src/routes/admin.ts`, `src/db/repository.ts` | `sources`, `schedules`, `verifications` | TC-UNIT-09, TC-API-09 |
| RF-08 | `UsabilityEvaluationView.tsx`, `src/routes/usability.ts` | `usability_evaluations` | TC-UNIT-10, TC-API-07 |
| RNF-01 | `src/lib/security.ts`, `src/middleware/auth.ts`, `server.ts` | `users`, `roles`, `audit_logs` | TC-UNIT-05..07, TC-API-02..04 |
