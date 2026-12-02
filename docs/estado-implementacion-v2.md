# Estado de implementación de Ultimate 2.0

Rama `feature/pokedex-ultimate-v2` de `mattt77/Prueba`. La versión estable está en `main` y en el commit `efe7d80`. «Parcial» indica qué parte está disponible y qué falta para cumplir el criterio del documento original.

| Funcionalidad | Estado | Criterio y evidencia |
|---|---|---|
| Auditoría, fuentes y entornos | Implementada | Matriz en [auditoría inicial](auditoria-v2.md). Angular reemplaza los archivos por configuración y las URLs se comparten |
| Validación al guardar | Parcial | Cupo, IDs, naturalezas, género estructural, nivel, EV, IV, movimientos duplicados, Tera y saldo. Compatibilidad de especie, habilidad, objeto y movimiento por formato en el validador de Battle Lab |
| Showdown individual y múltiple | Probada parcialmente | Atributos legados, encabezados, vista previa, importación múltiple transaccional y deduplicación. Faltan alias específicos de algunas formas |
| CI web y Android | Implementada | Flujos declarados. Su ejecución remota queda pendiente al publicar la rama |
| PWA, caché y paquetes offline | Probada | Recarga sin red, paquetes de generación, entradas competitivas y descarga opcional de ilustraciones normales y shiny. Una actualización fallida conserva el paquete anterior |
| Virtualización del catálogo | Probada | Ventana acotada por filas, scroll infinito y continuidad con Tab. En el recorrido móvil de 180 resultados se mantuvieron como máximo 24 tarjetas simultáneas |
| Copias de seguridad | Probada parcialmente | JSON con SHA-256, límite de archivo, vista previa y restauración selectiva con confirmación. Incluye modo combinar sin sobrescribir conflictos. Las repeticiones tienen exportación JSON propia |
| Navegación y lazy loading | Probada | Cinco accesos, trivia vía Más y rutas históricas. También hay búsqueda global con resultados agrupados, enlaces internos e historial local. Falta carril lateral de escritorio |
| Árbol evolutivo | Parcial | Árbol clicable, imágenes y requisitos devueltos por la API. El endpoint puede omitir métodos o condiciones de ciertos juegos |
| Formas especiales | Parcial | Comparador dentro de la ficha con estadísticas, tipos, peso, altura y habilidades. Faltan filtro transversal por clase y condiciones específicas por formato |
| Enciclopedia de movimientos, habilidades y objetos | Parcial | Consulta por nombre inglés/ID, atributos PokéAPI y traducción disponible. Faltan historial de cambios, métodos y enlaces desde todas las pantallas |
| Enciclopedia de formatos | Parcial | Reglas y prohibiciones directas del motor; no expande todas las cláusulas heredadas |
| Constructor y selección de formato | Parcial | Formato persistente por equipo y acceso a Battle Lab. Incluye etiquetas, plantillas a partir de equipos guardados, notas, historial y QR/PNG |
| Legalidad por formato | Probada | TeamValidator de Showdown acepta un set permitido y detecta Mewtwo prohibido en OU. El diagnóstico original del motor se conserva en inglés |
| Recomendaciones de composición | Parcial | Comparación defensiva, resistencia, exposición, pesos y bloqueos. Resume cobertura y roles, guarda una copia y permite ponderar por uso observado en el formato elegido. Sigue pendiente sugerir sets externos completos con procedencia comprobada |
| Amenazas competitivas | Probada | Rival configurable con cálculo de daño y comparación de velocidad Gen 9 por miembro. El catálogo opcional de uso agregado de Smogon identifica amenazas potenciales por formato y carga la especie y el movimiento seleccionado en el escenario |
| Daño y efectos de campo | Probada parcialmente | Hasta cuatro movimientos, generaciones 1–9 y resultados del motor. Edición de EV, IV, etapas de estadísticas y tipo Tera. Faltan casos de campo adicionales |
| Comparador de velocidad y EV | Parcial | Gen 9, etapas, Pañuelo Elección, parálisis, Quick Feet y Viento Afín. Inversión mínima de Velocidad para superar en orden normal. Incluye habilidades de velocidad seleccionadas por clima y terreno, y un optimizador de EV defensivos. Falta modelar todos los efectos y comparar prioridad |
| Objetos y naturalezas | Parcial | Vista simultánea con objeto y naturaleza alternativos del atacante. Falta comparación de recuperación y rol defensivo por objeto |
| Equipos Random Battle | Probada | Diez modalidades con semilla opcional. Incluye monotipo, generación, clima, roles por integrante y composición validada por Showdown para formatos reglamentados. Los equipos se pueden guardar en el constructor |
| Motor local de combate | Probado | Individual y dobles con selección de objetivos, turnos, cambios, control local de ambos lados y acciones especiales habilitadas por el motor. Se prueban Custom Game, legalidad OU y un turno de dobles |
| CPU | Parcial | Fácil elige al azar entre acciones disponibles. Normal pondera potencia, tipos y STAB; Difícil incorpora precisión. La CPU de dobles usa la selección del motor. El entrenamiento individual admite PS, estados, clima, terreno, hazards, velocidad y PP del primer movimiento. Faltan estrategias avanzadas y escenarios de dobles |
| Simulación por lotes | Probada parcialmente | Worker cancelable, 1–100 combates, métricas de resultados y conteo de inconclusos por límite de turnos. Incluye promedios, porcentaje observado, daño recibido y debilitamientos agregados. Faltan métricas por miembro y semillas del lote |
| Repeticiones | Probada parcialmente | Historial IndexedDB, reproducción/pausa y saltos entre estados. Límite de 20 combates y 200 estados. Incluye exportación JSON y tres velocidades. Falta exportar el protocolo completo del motor |
| Interfaz de combate | Parcial | PS, nivel, estado, PP, turnos, clima, terreno y registro. Incluye arte normal o shiny de especies base y entrada visual. Faltan animaciones narrativas y visualización avanzada de hazards |
| Multijugador privado | Probada | Backend autoritativo, tokens, vistas privadas, turnos, reconexión y rendición. Los dos participantes conservan su resultado local sin duplicarlo al recargar. El procedimiento de despliegue compartido está documentado |
| Perfil y medallas | Probada | Perfil local editable, medallas con fecha y estadísticas de combate. La prueba de Preferences conserva las medallas al eliminar un equipo y reabrir la aplicación |
| Personalización, tutorial y UX | Parcial | Se mantienen idioma y temas; se añade centro de configuración. Incluye guía navegable, sonidos y música sintetizados, vibración nativa opcional, acentos, texto grande y movimiento reducido. Falta bienvenida animada y un tutorial superpuesto |
| Idiomas y accesibilidad | Parcial | Textos propios en español/inglés, controles nativos con etiquetas, progreso textual. Diagnósticos y resultados especializados conservan texto del proveedor |
| Benchmarks y optimización | Parcial | Comparación de bundles, primera pintura, primera tarjeta visible y heap de JavaScript bajo Chromium. Faltan batería, fluidez sostenida y mediciones en Android |
| Pruebas con Android físico y emulador | Parcial | APK instalado en Android 15 y arranque nativo confirmado. El WebView terminó con `SIGTRAP` y el control con HTML local quedó en blanco. La navegación interactiva queda pendiente en hardware o emulación acelerada |
| APK, pruebas y documentación | Véase evidencia | [Registro de validación](cambios-v2.md) |

## Pendientes y punto de continuación

1. Ampliar recomendaciones con conjuntos de movimientos publicados y autorizados cuando exista una fuente adecuada. El uso agregado del formato ya se consulta desde `services/metajuego.service.ts`; `engines/team-analysis.ts` lo aplica al ordenar propuestas.
2. Añadir persistencia de salas si el despliegue lo requiere. Usar `server/rooms.ts`, `server/rooms.test.ts` y la [configuración del servicio](multijugador.md). Las pruebas actuales cubren privacidad y reconexión en la misma instancia.
3. Extender los paquetes sin conexión con fichas completas de variantes y colecciones de datos competitivos. Mantener separadas la caché HTTP y las descargas solicitadas.
4. Medir batería y seguir ampliando las pruebas Android. Repetir `npm ci && npm run lint && npm run typecheck && npm test -- --watch=false && npm run test:server && npm run build`. Ejecutar `POKEAPI_LIVE=1 META_LIVE=1 TEST_PWA=1 npm run test:e2e` y `npx cap sync android`. El SDK 36 y JDK 21 permiten generar el APK con `cd android && bash ./gradlew assembleDebug`.
