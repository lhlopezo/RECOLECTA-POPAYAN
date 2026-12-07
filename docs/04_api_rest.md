# Documentación de la API REST — RECOLECTA POPAYÁN

## Endpoints Públicos (`/api/public`)
- `GET /api/public/health`: Verifica disponibilidad del servicio.
- `GET /api/public/sectors`: Lista sectores activos con barrios, geometría disponible y conteo de horarios verificados/publicados.
- `GET /api/public/search?q=texto`: Autocompletado de barrios, comunas y sectores activos.
- `GET /api/public/sectors/:id`: Detalle del sector. Retorna únicamente horarios con `published=true` y `verification.status='verificado'`. Si existen registros sin verificar, retorna `hasUnverifiedPending=true` sin exponer horarios no validados.
- `POST /api/public/locate`: Recibe `{ lat, lng }`, valida límites de Popayán y retorna el sector coincidente sin guardar la ubicación del usuario.

## Endpoints de Autenticación (`/api/auth`)
- `GET /api/auth/bootstrap-status`: Indica si existe administrador local reclamado o passcode configurado.
- `POST /api/auth/claim-admin`: Registro único inicial de superadministrador (bloqueado tras primer uso).
- `POST /api/auth/local-login`: Autenticación con contraseña cifrada (`scrypt`) o passcode del servidor.
- `GET /api/auth/me`: Retorna perfil y rol del usuario autenticado (`Bearer`).

## Endpoints Administrativos (`/api/admin`, protegidos por Bearer Token + RBAC)
- `GET /api/admin/dashboard`: Catálogos completos, métricas reales y bitácora (`superadmin`, `editor`, `verificador`, `consulta`).
- `POST/DELETE /api/admin/communes`: Gestión de comunas.
- `POST/PUT/PATCH /api/admin/sectors`: Creación, edición y activación/desactivación de sectores.
- `POST/DELETE /api/admin/neighborhoods`: Gestión de barrios.
- `PUT /api/admin/geometries`: Upsert de geometría GeoJSON (`Polygon` o `Point`) de un sector.
- `POST /api/admin/routes`: Creación de rutas de recolección.
- `POST /api/admin/sources`: Registro de fuentes documentales.
- `POST/PUT/DELETE /api/admin/schedules`: Gestión de horarios. Impide publicar sin estado `verificado` y fuente.
- `PATCH /api/admin/schedules/:id/verification`: Cambio de estado (`pendiente`, `verificado`, `vencido`, `rechazado`) y publicación (`superadmin`, `verificador`).
- `POST /api/admin/import-csv`: Carga masiva validada en estado inicial `pendiente`.
- `PATCH /api/admin/users/:id/role`: Asignación de roles (`superadmin`).

## Endpoints de Validación con Usuarios (`/api/usability`)
- `GET /api/usability/evaluations`: Lista sesiones reales y promedios calculados.
- `POST /api/usability/evaluations`: Registra resultados de las 5 tareas, errores, tiempo y facilidad (1–5).
