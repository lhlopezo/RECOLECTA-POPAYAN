# Plan de Pruebas, Resultados Reales y Registro de Incidencias

## 1. Alcance y honestidad de evidencias
De acuerdo con las reglas de calidad del proyecto, en este documento **solo se marcan como APROBADAS las pruebas efectivamente ejecutadas** en el entorno de verificación (`npm test` ejecutado el 2026-12-03). Las pruebas de navegador Playwright requieren descargar el binario de Chromium ausente en la imagen base, por lo cual se reportan explícitamente como **NO EJECUTADAS**.

## 2. Matriz de Resultados de Pruebas

| ID | Requisito | Caso de prueba | Resultado esperado | Resultado obtenido | Estado | Evidencia | Observaciones |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| TC-UNIT-01 | RF-02 | `isWithinPopayanArea` acepta coordenadas urbanas de Popayán | Retorna `true` | Retornó `true` | APROBADO | `tests/unit.test.ts` (Vitest) | Ejecutado en suite unitaria |
| TC-UNIT-02 | RF-02 | `isWithinPopayanArea` rechaza coordenadas fuera de Popayán | Retorna `false` | Retornó `false` | APROBADO | `tests/unit.test.ts` (Vitest) | Bogotá y NaN rechazados |
| TC-UNIT-03 | RF-02 | `haversineDistanceKm` calcula distancia geográfica válida | Entre 1.0 y 1.2 km | Dentro de rango esperado | APROBADO | `tests/unit.test.ts` (Vitest) | Precisión verificada |
| TC-UNIT-04 | RF-02 | `isPointInGeoJsonPolygon` distingue punto interior vs exterior | `true` interior / `false` exterior | Coincidió exacto | APROBADO | `tests/unit.test.ts` (Vitest) | Polígono cerrado |
| TC-UNIT-05 | RNF-01 | `hashPassword` y `verifyPassword` con `scrypt` | Verifica clave válida y rechaza inválida | Verificación correcta | APROBADO | `tests/unit.test.ts` (Vitest) | Sal aleatoria 16 bytes |
| TC-UNIT-06 | RNF-01 | `signLocalSessionToken` y detección de manipulación | Valida firma HMAC y rechaza token alterado | Rechazó token alterado | APROBADO | `tests/unit.test.ts` (Vitest) | `timingSafeEqual` |
| TC-UNIT-07 | RNF-01 | `isSafeHttpUrl` bloquea esquemas `javascript:` y `data:` | Bloquea esquemas peligrosos | Bloqueado correctamente | APROBADO | `tests/unit.test.ts` (Vitest) | Prevención XSS |
| TC-UNIT-08 | RF-03 | `scheduleSchema` valida formato HH:MM y rechaza horas inválidas | Acepta válido, rechaza `25:99` | Validación correcta | APROBADO | `tests/unit.test.ts` (Vitest) | Zod |
| TC-UNIT-09 | RF-07 | `sourceSchema` rechaza URL `javascript:` en fuente | `success: false` | Rechazado | APROBADO | `tests/unit.test.ts` (Vitest) | Zod |
| TC-UNIT-10 | RF-08 | `csvImportRowSchema` y `usabilityEvaluationSchema` validan rangos | Rechaza `easeScore: 9` | Rechazado | APROBADO | `tests/unit.test.ts` (Vitest) | Rango 1–5 |
| TC-API-01 | RNF-02 | `GET /api/public/health` responde estado saludable | HTTP 200 `{ ok: true }` | HTTP 200 | APROBADO | `tests/api.test.ts` | Supertest |
| TC-API-02 | RNF-01 | `GET /api/admin/dashboard` sin token | HTTP 401 | HTTP 401 | APROBADO | `tests/api.test.ts` | Protección RBAC |
| TC-API-03 | RNF-01 | `POST /api/admin/schedules` sin token | HTTP 401 | HTTP 401 | APROBADO | `tests/api.test.ts` | Protección escritura |
| TC-API-04 | RNF-01 | `GET /api/admin/dashboard` con token Bearer falsificado | HTTP 401 | HTTP 401 | APROBADO | `tests/api.test.ts` | Firma HMAC verificada |
| TC-API-05 | RF-02 | `POST /api/public/locate` con coordenadas no numéricas | HTTP 400 | HTTP 400 | APROBADO | `tests/api.test.ts` | Validación entrada |
| TC-API-06 | RF-02 | `POST /api/public/locate` fuera del área urbana | `matched: false`, `outsideArea: true` | Respuesta esperada | APROBADO | `tests/api.test.ts` | Coordenadas Bogotá |
| TC-API-07 | RF-08 | `POST /api/usability/evaluations` con puntaje inválido | HTTP 400 | HTTP 400 | APROBADO | `tests/api.test.ts` | Validación Zod |
| TC-API-08 | RF-01 | `GET /api/public/sectors` contra Cloud SQL PostgreSQL | HTTP 200 con sectores oficiales PPSA 2022 (`SEC-COM-01`..`09`, plazas, rural) | HTTP 200 (11 sectores oficiales) | APROBADO | `tests/api.test.ts` | BD real Cloud SQL |
| TC-API-09 | RF-01 | `GET /api/public/search?q=Parque%20Caldas` | Coincidencias reales de Popayán | Coincidencias devueltas | APROBADO | `tests/api.test.ts` | BD real Cloud SQL |
| TC-API-10 | RF-04 | `GET /api/public/sectors/:id` oculta horario pendiente (`SEC-COM-09`) | `schedules: []`, `hasUnverifiedPending: true` | Cumplido exacto | APROBADO | `tests/api.test.ts` | BD real Cloud SQL |
| TC-API-11 | RF-04 | `GET /api/public/sectors/:id` maneja sector rural sin polígono ni horario (`SEC-RURAL-VEREDAS`) | `schedules: []`, `geometry: null` | Cumplido exacto | APROBADO | `tests/api.test.ts` | BD real Cloud SQL |
| TC-API-12 | RF-02 | `POST /api/public/locate` asocia coordenadas a Comuna 4 (Centro Histórico) | `matched: true` | Cumplido exacto | APROBADO | `tests/api.test.ts` | Sin guardar PII |
| TC-E2E-01 | RF-05 | Flujo completo E2E y vista móvil (`390x844`) en Chromium | Navegación y mapa sin errores | No ejecutado aún | NO EJECUTADO | `tests/e2e/recolecta.spec.ts` | Requiere `npx playwright install chromium` |

## 3. Registro de incidencias y correcciones

| ID | Fecha | Hallazgo detectado | Causa raíz | Corrección aplicada | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| INC-01 | 2026-12-03 | Al importar `firebase-applet-config.json` en TypeScript ESM faltaba `resolveJsonModule` y atributo `with { type: 'json' }` para Node 22. | Configuración inicial de `tsconfig.json`. | Se habilitó `resolveJsonModule: true` y se usó `with { type: 'json' }` en `src/lib/firebase-admin.ts`. | Resuelta |
| INC-02 | 2026-12-03 | Navegador Chromium de Playwright no viene preinstalado en el contenedor del sandbox. | Política de caché vacía en `~/.cache/ms-playwright`. | Documentado honestamente como pendiente de ejecución en CI/local con navegador instalado. | Abierta (entorno) |
