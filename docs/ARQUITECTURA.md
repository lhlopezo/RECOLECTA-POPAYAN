# Arquitectura – Etapa 1
Frontend: React + TypeScript + Vite. Backend: Node.js + Express. Validación: Zod. Seguridad base: Helmet y CORS restringido por entorno. API: `/api/health`, `/api/sectors`, `/api/sectors/:id/schedule`.

La etapa inicial no incluye persistencia PostgreSQL, autenticación, roles, PostGIS ni mapa operativo. Un horario solo podrá publicarse como oficial si está vinculado a una fuente identificable y tiene verificación aprobada.