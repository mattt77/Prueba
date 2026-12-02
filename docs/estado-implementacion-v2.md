# Estado de implementación de Ultimate 2.0

Rama `feature/pokedex-ultimate-v2` de `mattt77/Prueba`. La versión estable está en `main` y en el commit `efe7d80`. «Parcial» indica qué parte está disponible y qué falta para cumplir el criterio del documento original.

| Funcionalidad | Estado | Criterio y evidencia |
|---|---|---|
| Auditoría, fuentes y entornos | Implementada | Matriz en [auditoría inicial](auditoria-v2.md). Angular reemplaza los archivos por configuración y las URLs se comparten |
| Validación al guardar | Parcial | Cupo, IDs, naturalezas, género estructural, nivel, EV, IV, movimientos duplicados, Tera y saldo. Compatibilidad de especie, habilidad, objeto y movimiento por formato en el validador de Battle Lab |
| Showdown individual | Probada parcialmente | Conserva amistad, Dynamax Level, Gigantamax y Tera Stellar. Faltan catálogo exhaustivo de alias, varias peculiaridades históricas, encabezados e importación múltiple |
| CI web y Android | Implementada | Flujos declarados. Su ejecución remota queda pendiente al publicar la rama |
| Caché IndexedDB | Probada | Catálogo reutiliza su índice al bloquear el acceso a PokéAPI en Playwright. Sin precarga de generaciones ni copia de imágenes |
| Copias de seguridad | Probada parcialmente | JSON con SHA-256, límite de archivo, vista previa y restauración selectiva con confirmación. Faltan modo combinar y repeticiones en el JSON |
| Navegación y lazy loading | Probada | Cinco accesos, trivia vía Más y rutas históricas. Faltan carril lateral de escritorio y buscador global |
| Árbol evolutivo | Parcial | Árbol clicable, imágenes y requisitos devueltos por la API. El endpoint puede omitir métodos o condiciones de ciertos juegos |
| Formas especiales | Parcial | Comparador dentro de la ficha con estadísticas, tipos, peso, altura y habilidades. Faltan filtro transversal por clase y condiciones específicas por formato |
| Enciclopedia de movimientos, habilidades y objetos | Parcial | Consulta por nombre inglés/ID, atributos PokéAPI y traducción disponible. Faltan historial de cambios, métodos y enlaces desde todas las pantallas |
| Enciclopedia de formatos | Parcial | Reglas y prohibiciones directas del motor; no expande todas las cláusulas heredadas |
| Constructor y selección de formato | Parcial | Formato persistente por equipo y acceso a Battle Lab. Faltan etiquetas, plantillas, notas, historial y exportación gráfica/QR |
| Legalidad por formato | Probada | TeamValidator de Showdown acepta un set permitido y detecta Mewtwo prohibido en OU. El diagnóstico original del motor se conserva en inglés |
| Recomendaciones de composición | Parcial | Comparación defensiva, resistencia, exposición, pesos y bloqueos. Evalúa una muestra acotada y conserva el equipo. Faltan fases ofensivas, metajuego y sets recomendados |
| Amenazas competitivas | Pendiente | Modelar rivales configurables y enfrentamientos calculados con daño y velocidad; la exposición por tipo existente sirve como insumo |
| Daño y efectos de campo | Probada parcialmente | Hasta cuatro movimientos, generaciones 1–9 y resultados del motor. EV/IV se heredan del equipo; faltan edición completa en la calculadora y más modificadores |
| Comparador de velocidad y EV | Parcial | Gen 9, etapas, Pañuelo Elección, parálisis, Quick Feet y Viento Afín. Inversión mínima de Velocidad para superar en orden normal. Faltan clima, terreno, prioridad y optimización defensiva |
| Objetos y naturalezas | Parcial | Entradas editables permiten repetir el cálculo. Falta vista comparativa simultánea y análisis de recuperación |
| Equipos Random Battle | Implementada | Generador oficial Gen 9 carga texto para practicar en Custom Game. Faltan otras modalidades, persistir propuestas y semilla configurable |
| Motor local de combate | Probado | Individual, turnos reales, cambios, PS, PP, estados y Tera según la solicitud del motor. Faltan dobles, selector de objetivo y controles explícitos para Mega/Z/Dynamax |
| CPU | Parcial | Fácil elige al azar entre acciones disponibles. Normal pondera potencia, tipos y STAB; Difícil incorpora precisión. Faltan cambios estratégicos, hazards, respuestas rivales y escenarios |
| Simulación por lotes | Probada parcialmente | Worker cancelable, 1–100 combates, métricas de resultados y conteo de inconclusos por límite de turnos. Faltan métricas por miembro y semilla |
| Repeticiones | Probada parcialmente | Historial IndexedDB, reproducción/pausa y saltos entre estados. Límite de 20 combates y 200 estados. Faltan exportación, velocidad configurable y registro completo |
| Interfaz de combate | Parcial | PS, nivel, estado, PP, turnos, clima, terreno y registro. Faltan sprites, animaciones narrativas y visualización avanzada de hazards |
| Multijugador privado | Pendiente | Motor local funciona sin servidor; falta backend y UI con servidor autoritativo, sesiones, reconexión y pruebas |
| Perfil y medallas | Probada parcialmente | Perfil local editable y medallas derivadas de equipos, trivia e historial disponible. No hay registro permanente de todos los eventos |
| Personalización, tutorial y UX | Parcial | Se mantienen idioma y temas; se añade centro de configuración. Faltan tutorial guiado, sonido, vibración y opciones de densidad |
| Idiomas y accesibilidad | Parcial | Textos propios en español/inglés, controles nativos con etiquetas, progreso textual. Diagnósticos y resultados especializados conservan texto del proveedor |
| Benchmarks y optimización | Parcial | Tamaños de bundles medidos. Faltan mediciones de memoria, batería, fluidez y Android |
| Pruebas con Android físico y emulador | Pendiente | Requieren entorno Android de ejecución. La compilación nativa se reporta por separado |
| APK, pruebas y documentación | Véase evidencia | [Registro de validación](cambios-v2.md) |

## Punto de continuación

1. Completar coexistencia con formatos históricos y dobles. Extender `engines/battle-engine.ts`, `engines/battle-protocol.ts` y sus pruebas, empezando por dos activos y selección de objetivo usando las solicitudes reales del motor. Después ampliar Battle Lab y el campo de entrenamiento.
2. Construir un adaptador de servidor para salas privadas independiente del worker local. El servidor debe conservar el estado autoritativo y entregar solamente el canal visible para cada participante. Añadir tests de acciones de otro turno, reconexión, abandono y límites antes de exponer un servidor.
3. Extender el análisis defensivo en `engines/team-analysis.ts` con roles y amenazas configurables, usando comparaciones del motor de daño y fuentes identificadas. Ampliar el constructor en `tab2/` con importación múltiple y vista previa antes de persistir.
4. Crear un inventario de descargas persistentes separado de la caché HTTP. Probar arranque web realmente sin red y lector Android en emulador.
5. Repetir `npm ci && npm run lint && npm run typecheck && npm test -- --watch=false && npm run test:e2e && npm run build && npx cap sync android`. Para PokéAPI real ejecutar `POKEAPI_LIVE=1 npm run test:e2e`. Para Android usar JDK 21 y SDK 36, luego `cd android && bash ./gradlew assembleDebug`.
