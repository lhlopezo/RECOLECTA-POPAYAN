# Modelo Entidad–Relación y Diccionario de Datos

## 1. Diagrama Entidad–Relación (ERD)

```mermaid
erDiagram
  ROLES ||--o{ USERS : asigna
  COMMUNES ||--o{ NEIGHBORHOODS : contiene
  SECTORS ||--o{ NEIGHBORHOODS : agrupa
  SECTORS ||--o| SECTOR_GEOMETRIES : delimita
  SECTORS ||--o{ SCHEDULES : programa
  ROUTES ||--o{ SCHEDULES : define
  SOURCES ||--o{ SCHEDULES : respalda
  USERS ||--o{ SOURCES : registra
  SCHEDULES ||--|| VERIFICATIONS : valida
  USERS ||--o{ VERIFICATIONS : verifica
  USERS ||--o{ AUDIT_LOGS : audita
```

## 2. Tablas, claves e índices

1. **`roles`**: `id (PK)`, `name (UNIQUE)`, `description`, `created_at`.
2. **`users`**: `id (PK)`, `uid (UNIQUE)`, `email (UNIQUE)`, `full_name`, `password_hash`, `role_id (FK -> roles.id)`, `is_active`, `created_at`, `updated_at`. Índice: `idx_users_role`.
3. **`communes`**: `id (PK)`, `code (UNIQUE)`, `name`, `is_demo`, `created_at`.
4. **`sectors`**: `id (PK)`, `code (UNIQUE)`, `name`, `description`, `is_active`, `is_demo`, `coverage_status`, `created_at`, `updated_at`. Índice: `idx_sectors_active`.
5. **`neighborhoods`**: `id (PK)`, `name`, `commune_id (FK -> communes.id)`, `sector_id (FK -> sectors.id)`, `is_demo`, `created_at`. Índices: `idx_neighborhoods_name`, `idx_neighborhoods_commune`, `idx_neighborhoods_sector`, único compuesto `uq_neighborhood_commune_name`.
6. **`sector_geometries`**: `id (PK)`, `sector_id (FK UNIQUE -> sectors.id)`, `geometry_type`, `geojson (JSONB)`, `centroid_lat`, `centroid_lng`, `source_note`, `is_demo`, `updated_at`.
7. **`routes`**: `id (PK)`, `code (UNIQUE)`, `name`, `waste_type`, `description`, `is_active`, `is_demo`, `created_at`.
8. **`sources`**: `id (PK)`, `entity_name`, `document_title`, `reference_url`, `consulted_at`, `updated_at`, `recorded_by_user_id (FK -> users.id)`, `recorded_by_name`, `notes`, `is_demo`, `created_at`.
9. **`schedules`**: `id (PK)`, `sector_id (FK -> sectors.id)`, `route_id (FK -> routes.id)`, `source_id (FK -> sources.id)`, `days_of_week (JSONB)`, `days_display`, `time_start`, `time_end`, `recommendations`, `published`, `is_demo`, `updated_at`, `created_at`. Índices: `idx_schedules_sector`, `idx_schedules_published`.
10. **`verifications`**: `id (PK)`, `schedule_id (FK UNIQUE -> schedules.id)`, `status`, `verified_by_user_id (FK -> users.id)`, `verified_by_name`, `verified_at`, `observations`, `updated_at`. Índice: `idx_verifications_status`.
11. **`audit_logs`**: `id (PK)`, `user_id (FK -> users.id)`, `user_email`, `action`, `entity_type`, `entity_id`, `summary`, `previous_data (JSONB)`, `new_data (JSONB)`, `created_at`. Índices: `idx_audit_logs_entity`, `idx_audit_logs_created`.
12. **`usability_evaluations`**: `id (PK)`, `participant_code`, `sector_tested`, `task1_find_sector` ... `task5_understand_missing_info`, `errors_count`, `duration_seconds`, `ease_score`, `comments`, `created_at`.
