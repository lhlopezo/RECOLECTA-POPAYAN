# Manual de Usuario Ciudadano y Manual de Administrador

## 1. Manual de Usuario Ciudadano

### 1.1. Consultar tu horario por búsqueda o lista manual
1. Ingresa al **Portal Ciudadano** en la pantalla principal.
2. En el campo **Buscar por barrio, comuna, vereda o sector**, escribe al menos 2 letras de tu barrio o comuna y selecciona la coincidencia deseada, o utiliza la lista desplegable **Selección manual de comuna o sector**.
3. Revisa la tarjeta de resultado:
   - **Días de recolección** y **Franja horaria** de la macroruta correspondiente.
   - **Instrucciones y recomendaciones** de disposición conforme al Decreto 1077 de 2015.
   - **Fuente oficial**, **fecha de actualización** y **estado de verificación**.
4. Si el sistema indica **"Sin horario específico confirmado en tabla de macrorutas"** (como ocurre en Comuna 9 residencial o veredas rurales sin franja horaria desagregada en la Tabla 8 del PPSA), comunícate con la línea de atención al cliente indicada en el respaldo documental.

### 1.2. Usar tu ubicación (opcional)
1. Haz clic en **Usar mi ubicación** o **Ubicar mi sector**.
2. Lee el aviso de privacidad y confirma **Autorizar ubicación** en tu navegador.
3. El sistema asociará tus coordenadas únicamente durante la sesión actual al sector más cercano de Popayán sin almacenar tu ubicación personal.

### 1.3. Interpretar el Mapa Georreferenciado
- Los marcadores verdes indican comunas o sectores con horario oficial publicado en el PPSA vigente; los marcadores dorados/ámbar corresponden al sector seleccionado o a sectores pendientes de confirmación de microruta.
- Los puntos representan ubicaciones referenciales por comuna conforme al documento PPSA 2022, evitando dibujar límites catastrales no verificados.

### 1.4. Modo claro / oscuro y evaluación del servicio
- Desde la barra superior puedes alternar entre **modo claro** y **modo oscuro**, adaptando la interfaz y el logotipo institucional.
- En la pestaña **Evaluación Ciudadana** se registran mediciones reales de experiencia de uso y su historial acumulado.

---

## 2. Manual de Administrador y Verificador

### 2.1. Inicio de sesión y roles
- Ingresa a la pestaña **Administración**.
- Puedes acceder mediante **Google Sign-In** o mediante el formulario de **configuración inicial de administrador** si aún no existe una clave local configurada.
- Roles disponibles: `superadmin`, `editor`, `verificador` y `consulta`.

### 2.2. Flujo obligatorio de fuente y verificación
1. En la pestaña **Rutas y Fuentes**, registra la entidad operadora, el documento oficial, la fecha de consulta y, si existe, la URL verificable.
2. En **Horarios y Verificación**, crea o actualiza el horario asociando sector, macroruta y fuente. Todo horario nuevo inicia en estado **pendiente** y **no publicado**.
3. Un usuario con rol **verificador** o **superadmin** revisa el respaldo documental y presiona **Verificar y publicar** (o marca como `vencido`/`rechazado`).
4. El sistema impide publicar cualquier horario que no tenga fuente asociada y estado `verificado`.

### 2.3. Importación CSV y auditoría
- Desde **Importar CSV**, carga filas estructuradas; los horarios importados ingresan como `pendiente` para evitar publicaciones sin revisión.
- En **Auditoría y Usuarios**, consulta el historial cronológico de cambios con el usuario responsable.
