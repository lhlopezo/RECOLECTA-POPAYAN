# RECOLECTA POPAYÁN
Sistema web georreferenciado para consulta de horarios de recolección de residuos sólidos en Popayán, Cauca. Proyecto de Ingeniería de Sistemas – UNAD.

## Estado
Etapa 1: portal ciudadano responsive y API inicial. No es todavía un sistema completo de producción.

## Requisitos
Node.js 20+ y npm 10+.

## Instalación en Windows
1. Extrae el ZIP en `D:\\ProyectoRecoleccionPopayan`.
2. Abre PowerShell en esa carpeta.
3. Ejecuta `npm install`.
4. Copia `.env.example` como `.env`.
5. Ejecuta `npm run dev`.
6. Abre `http://localhost:5173`. API: `http://localhost:3001/api/health`.

## Pruebas
`npm test`

## Integridad de información
No se incluyen horarios oficiales, barrios, rutas ni cartografía inventada. La ubicación es opcional y no se almacena. No declarar TRL 5 sin validación documentada en un entorno relevante.

## Siguientes etapas
PostgreSQL/PostGIS, mapa Leaflet con cartografía verificada, panel administrativo, autenticación, auditoría, pruebas E2E y documentación de validación.