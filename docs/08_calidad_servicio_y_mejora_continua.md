# Calidad del Servicio, Cobertura Documental y Mejora Continua

## 1. Enfoque operativo y cívico
**RECOLECTA POPAYÁN** está diseñado como una plataforma cívica y operativa para acercar la información oficial de recolección de residuos sólidos a los habitantes de Popayán con trazabilidad documental, transparencia cartográfica y control editorial basado en roles.

## 2. Alcance de la cobertura actual (PPSA Septiembre 2022)
La base de datos productiva se alimenta del **Programa para la Prestación del Servicio Público de Aseo (PPSA) — Actualización Septiembre 2022** de **URBASER POPAYÁN S.A. E.S.P.**:
- **Comunas 1 a 8 y Plazas de Mercado:** Cuentan con días, franjas horarias y macrorutas oficiales publicadas (Macrorutas 11, 12, 13, 17, 21, 22, 23 y 27).
- **Comuna 9 y Área Rural (Veredas):** Figuran en el inventario territorial del PPSA (Tablas 1 y 5), pero la Tabla 8 no desagrega sus días u horas específicas; por integridad informativa permanecen en estado `pendiente` hasta recibir programación oficial verificada.
- **Cartografía referencial:** El documento oficial no adjunta capas SIG poligonales por comuna, por lo que el mapa utiliza puntos georreferenciales verificados para cada zona urbana y plazas de mercado.

## 3. Líneas de mejora continua
1. **Incorporación de cartografía poligonal oficial:** Cargar capas GeoJSON/PostGIS oficiales de límites de comunas y microrutas cuando la administración municipal o el operador suministren las geometrías validadas.
2. **Actualización periódica de microrutas:** Mantener el catálogo de Comuna 9 y veredas rurales sincronizado mediante el módulo de verificación documental (`AdminPanel`).
3. **Seguimiento de experiencia ciudadana:** Utilizar la pestaña **Evaluación Ciudadana** para registrar observaciones reales de los habitantes de Popayán y monitorear tiempos promedio y facilidad de consulta en dispositivos móviles.
4. **Pruebas automatizadas E2E completas:** Ejecutar `npm run test:e2e` en entornos de integración continua con binario Chromium disponible (`npx playwright install chromium`).

## 4. Principios operativos consolidados
- Separar estrictamente `published` y `verification.status = 'verificado'` impide publicar horarios sin respaldo documental oficial.
- Procesar la geolocalización únicamente en el cliente y de forma transitoria en el servidor protege la privacidad de los ciudadanos.
- El diseño dual claro/oscuro con identidad propia facilita la lectura rápida tanto en escritorio como en teléfonos móviles.
