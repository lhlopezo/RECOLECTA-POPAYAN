# Diagrama de Casos de Uso e Historias de Usuario

## 1. Diagrama de casos de uso

```mermaid
flowchart LR
  C((Ciudadano)) --> UC1[Buscar barrio, comuna o sector]
  C --> UC2[Solicitar ubicación opcional]
  C --> UC3[Consultar días, franjas y recomendaciones]
  C --> UC4[Verificar fuente y fecha de actualización]
  C --> UC5[Explorar mapa georreferenciado]

  A((Editor / Admin)) --> UC6[Gestionar comunas, barrios, sectores y rutas]
  A --> UC7[Registrar fuentes documentales]
  A --> UC8[Crear horarios pendientes e importar CSV]

  V((Verificador)) --> UC9[Validar y publicar horarios con fuente]
  S((Superadmin)) --> UC10[Gestionar roles y consultar auditoría]
```

## 2. Historias de usuario principales

| ID | Rol | Historia de usuario | Criterio de aceptación |
| :--- | :--- | :--- | :--- |
| HU-01 | Ciudadano | Quiero buscar mi barrio o sector con autocompletado para consultar cuándo pasa la recolección. | El buscador sugiere barrios y sectores reales de la BD en menos de 1 segundo y permite selección manual. |
| HU-02 | Ciudadano | Quiero usar mi ubicación opcionalmente para identificar mi sector sin que guarden mi dirección. | Se solicita permiso explícito antes de leer coordenadas y no se persisten en la base de datos. |
| HU-03 | Ciudadano | Quiero ver la fuente, fecha de actualización y estado de verificación para saber si el dato es confiable. | Cada horario muestra entidad fuente, documento, fecha de consulta/actualización y estado de verificación. |
| HU-04 | Ciudadano | Quiero recibir un mensaje claro cuando no haya horario confirmado para no sacar residuos a destiempo. | Los horarios pendientes/rechazados no se muestran como oficiales; se exhibe aviso explicativo. |
| HU-05 | Verificador | Quiero impedir que se publiquen horarios sin fuente o sin estado verificado. | El backend rechaza con HTTP 400 cualquier intento de publicación sin fuente y estado `verificado`. |
| HU-06 | Evaluador | Quiero registrar pruebas reales de usabilidad con participantes para medir tiempos y errores. | El módulo de validación almacena las 5 tareas, errores, tiempo y facilidad sin inventar participantes. |
