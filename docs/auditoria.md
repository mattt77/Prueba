# Auditoría de Pokédex Ultimate

Base: `mattt77/Tp_Programaci-nVI@8bf36a9`, de Mateo Sebastián Rojas Cáceres.
Referencia: `Vbenitez1/Pokedex@d16701b`, de Victor Carlos Benitez Rivarola. La referencia se consultó para estudiar el diseño y las integraciones. No se encontró un archivo de licencia que autorizara reutilizar su código.

| Área | Base | Referencia | Decisión |
|---|---|---|---|
| Arquitectura | Angular 22.2.6, Ionic 9, módulos y rutas lazy | Angular 22.3, Ionic 9, standalone y rutas lazy | Conservar versiones y rutas de la base. Usar standalone en componentes nuevos |
| API y modelos | RxJS, caché por ID, respuestas sin tipar | DTO tipados, firstValueFrom, paginación | Tipar DTO y compartir peticiones con caché acotada en la base |
| Pokédex | Generaciones, búsqueda y detalle con efectividades | Cuadrícula, habilidades y botón para agregar | Conservar flujo y ampliar ficha y filtros |
| Navegación | Pokédex, equipos, trivia | Pokémon, tipos, equipo | Conservar tres pestañas. Integrar tipos en Pokédex |
| Equipos | Múltiples, EV/IV, movimientos, Showdown, shinies | Un equipo con barra de ocupación | Conservar editor y ampliar análisis y gestión |
| Estado y persistencia | Estado de página y localStorage | Signals y Preferences | Migrar almacenamiento conservando los datos existentes |
| Errores y rendimiento | Reintentos manuales, detalle espera varias fuentes | Alertas, paginación, progreso | Separar carga primaria y secundaria, deduplicar solicitudes |
| Trivia e idioma | Ruleta, tres dificultades, fichas y ES/EN | Sin trivia ni selector de idioma | Conservar reglas, ampliar cobertura y accesibilidad |
| Pruebas | Pruebas Vitest de páginas | Vitest y Playwright con aserción de plantilla «Tab 1 page» | Añadir pruebas de dominio y flujos reales |
| Android | Capacitor 8, proyecto nativo versionado | Capacitor 8, Preferences | Conservar appId y sincronizar plugins |
| Documentación y UX | README, IA.md, capturas Android, fichas densas | README, IA.md, capturas Android, tarjetas por color | Reconocer autorías y actualizar documentación con evidencias |

Ambos repositorios pasaron `npm ci` y `npm run build` con Node 24.22.3 y npm 11.19.1. Ambos builds advierten sobre versiones antiguas de navegadores en Browserslist. El lint de la base reportó 57 errores, incluidos diagnósticos por inyección mediante constructor, requerida por la consigna.
