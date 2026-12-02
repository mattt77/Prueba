# Uso de Inteligencia Artificial

## Resumen

Este proyecto lo hice yo, con **Claude** (claude.ai, modo chat) como asistente de programación.

La idea, el alcance, las decisiones de diseño, la organización en fases, la integración, las pruebas, la depuración y toda la parte de Android son trabajo mío. Claude escribió el código de cada paso a partir de lo que yo le pedía, y me explicaba cómo funcionaba hasta que lo entendía.

El proceso completo quedó en el historial de GitHub: **unos 70 commits a lo largo de tres tardes de trabajo** (19, 20 y 25 de noviembre). Hay un commit por cada cambio, incluidos los arreglos de errores que fueron apareciendo.

---

## Lo que hice yo

### Idea y diseño de la app
- Elegí el tema y definí las tres secciones: **Pokédex por generaciones**, **equipos editables al estilo Pokémon Showdown** y **trivia con ruleta**.
- Decidí qué quedaba fuera de la primera versión (habilidades y objetos), para llegar con algo completo y que funcione.
- **Bilingüe:** la app pregunta el idioma al iniciar, para no dejar afuera a quien no sabe inglés.
- **Showdown siempre en inglés:** la exportación sale en inglés aunque la app esté en español, porque es el único idioma que importa Showdown. La versión en español queda solo para leer.
- **Shiny como premio:** no es un botón libre, se desbloquea con fichas que se ganan en la trivia.
- **Reglas de la trivia:** las categorías (silueta, tipos, generación) y que las fichas solo se ganen con 10/10.

### Pruebas
- Probé la exportación importando un equipo real en Pokémon Showdown (Teambuilder → *Import from text*).
- Probé la app completa en el emulador de Android, no solo en el navegador.

### Depuración
Estos errores aparecieron durante el desarrollo y los resolví, en algunos casos consultando con la IA:
- **TS2339** en los `environments`: faltaban las URLs de PokéAPI en algunos archivos de entorno.
- **NG0201** (*No provider for ModalController*): pantalla en blanco al abrir el detalle.
- **NG5002** en `tabs.page.html`: faltaba una etiqueta de cierre en la barra de pestañas.
- **Modal que se quedaba "cargando":** con la pestaña Network de DevTools y consultando PokéAPI directamente, comprobé que la API respondía al instante. El problema era la detección de cambios de Angular, no la API.
- **Advertencias de elementos deprecados:** el profesor pidió no usarlos, así que migré a `provideIonicAngular` y a la sintaxis `@if`/`@for`.
- **Import roto de `EditorEquipoPage`:** el archivo había quedado vacío y lo completé.

### Android y entrega
- Configuré Android Studio y Java 21.
- Renombré la carpeta del proyecto (`Tp_programaciónVI` → `Tp_programacionVI`) porque Gradle no admite tildes en la ruta.
- Generé la plataforma con Capacitor, configuré el nombre y el identificador de la app (`com.mateo.pokedex`), creé el emulador, saqué las capturas y generé el APK.

---

## Lo que hizo la IA

- **Código:** escribió los servicios, componentes, páginas y modelos a partir de mis pedidos. También modificó el script de nombres para que guardara el inglés, y yo lo revisé antes de ejecutarlo.
- **Explicaciones:** en cada paso explicaba qué hacía el código y por qué. Cuando no lo entendía, le seguía preguntando.
- **Alternativas:** cuando había varias formas de resolver algo, me presentaba las opciones y yo elegía.
- **Guía de Android:** me guió paso a paso con Android Studio y el emulador.
- **Documentación:** propuso la estructura del README y redactó este archivo a partir de la conversación. Yo completé los datos y las capturas, y revisé todo.

**No lo generó la IA:** el proyecto base (`ionic start`, plantilla tabs), la carpeta `android/` (Capacitor) y los archivos `nombres-es.json` y `nombres-en.json`, que salen del script con datos oficiales de PokéAPI.

---

## Prompts principales

Resumidos por fase; no son textuales.

| Fase | Qué le pedí |
|---|---|
| Planificación | Organizar el proyecto antes de programar: definir la arquitectura (pestañas, servicios por fuente de datos y modelos) y dividir el desarrollo en fases. |
| Base y Pokédex | Guía desde cero: comandos, archivos y dónde va cada cambio; servicios para consumir PokéAPI, como pide el profesor. |
| Errores | Diagnóstico de TS2339, NG0201, NG5002 y del modal que no terminaba de cargar (le pasé capturas y la pestaña Network). |
| Deprecados | Cómo eliminar los elementos deprecados que aparecían en la consola. |
| Idiomas | Traducir la app sin romper la compatibilidad con Showdown; revisar el script de nombres antes de cambiarlo. |
| Equipos | Editor con nivel, naturaleza, ataques, EVs e IVs; comandos de Git por cada cambio. |
| Trivia | Categorías, fichas shiny y su uso en el editor de Pokémon. |
| Android | Configurar Android Studio y el emulador, resolver el error de la ruta con tildes, generar el APK. |
| Documentación | Armar el README y este archivo a partir de la conversación. |

---

## Cómo trabajé

- **Primero el plan:** definí el alcance y dividí el desarrollo en fases (base, Pokédex, idiomas, equipos, trivia y Android) antes de escribir código.
- **Un paso a la vez:** por cada funcionalidad le pedía a la IA el código y la explicación. Si algo no me cerraba, seguía preguntando hasta entenderlo.
- **Integrar y probar:** cada paso lo integraba al proyecto, lo compilaba con `npm run build` y lo probaba con `ionic serve` antes de seguir.
- **Arreglar lo que falla:** cuando algo se rompía, lo investigaba con la consola, DevTools y los mensajes de compilación hasta encontrar la causa.
- **Commit por cambio:** cada cambio que funcionaba quedó en su propio commit con mensaje en formato *conventional commits*, así el historial muestra el proceso real y no solo el resultado final.

## Cronología

| Día | Qué se hizo |
|---|---|
| 19/11 | Proyecto base, environments, pestañas, Pokédex por generaciones con búsqueda y paginación, nombres en español y modal de detalle con stats y debilidades. |
| 20/11 | Migración para eliminar elementos deprecados, sistema de idiomas completo, corrección de la detección de cambios, lista de equipos, selector de Pokémon y editor con nivel, naturaleza, ataques, EVs e IVs. |
| 25/11 | Debilidades del equipo, exportación a Showdown, trivia con ruleta y fichas shiny, plataforma Android, capturas desde el emulador, README e IA.md. |

---

## Declaración

Usé la IA como herramienta de apoyo y lo declaro completo, como pide la consigna. La idea, el diseño y las decisiones del proyecto son míos. Revisé, integré y probé cada paso antes de subirlo, y entiendo cómo funciona el proyecto y por qué está armado así.


## Evolución a Pokédex Ultimate

Se utilizó OpenAI Codex para auditar el repositorio base de Mateo Sebastián Rojas Cáceres y la referencia de Victor Carlos Benitez Rivarola. Codex implementó los cambios y ejecutó las verificaciones de esta rama. Se conserva arriba la declaración de IA del proyecto original.

- **Prompt principal** registrado en [Pokédex Ultimate — solicitud del proyecto](docs/prompt-pokedex-ultimate.md).
- **Contexto previo**. La solicitud de preparar el entorno en la nube se realizó antes de recibir los repositorios de esta evolución. El desarrollo usó el repositorio principal indicado en el prompt.
- **Cambios asistidos**. DTO de PokéAPI, caché HTTP, componente de tipos standalone, ficha, filtros, editor y estadísticas competitivas, texto Showdown, migración a Preferences, gestión de fichas, trivia, traducciones, tema, pruebas y documentación.
- **Correcciones durante las pruebas**. Se corrigieron la propagación del idioma con signals, la propiedad compartida entre el equipo recién creado y el estado guardado, la transición entre el modal de importación y la confirmación, y los proveedores y APIs de scroll que le faltaban al entorno de pruebas de la Pokédex.
- **Referencia**. Se estudió el diseño de [Vbenitez1/Pokedex](https://github.com/Vbenitez1/Pokedex) para integrar tipos, standalone, Preferences y Playwright. La auditoría documenta las decisiones y los commits base.
- **Evidencias**. Los resultados ejecutados, las condiciones de la compilación y los límites se detallan en [el registro de cambios](docs/cambios.md). Las capturas fueron tomadas durante la ejecución de Playwright con respuestas de prueba derivadas de PokéAPI.

## Expansión Ultimate 2.0

Codex revisó el repositorio de destino `mattt77/Prueba`, ejecutó las pruebas base, probó las dependencias competitivas y desarrolló la rama `feature/pokedex-ultimate-v2`. El [prompt de la expansión](docs/prompt-pokedex-ultimate-v2.md) se conserva como referencia.

El trabajo asistido comprende navegación y rutas, integración de motores externos y worker, simulación, repeticiones, herramientas de daño y velocidad, análisis defensivo, enciclopedia, evoluciones, formas, perfil, respaldos, caché, CI y pruebas. Los diagnósticos de la etapa de verificación llevaron a separar el encabezado de victoria del anuncio accesible, quitar una dependencia de desarrollo con avisos, ajustar los selectores de prueba y ejecutar la integración de PokéAPI a través del proxy de la instancia.

Las [pruebas y métricas](docs/cambios-v2.md) y el [estado de implementación](docs/estado-implementacion-v2.md) registran lo verificado y las funcionalidades pendientes. Las capturas nuevas proceden de Chromium. La imagen de la enciclopedia usa datos de PokéAPI obtenidos durante la prueba.


## Continuación de la expansión 2.0

Codex continuó la rama con un servidor de salas, dobles, control local, campo de entrenamiento, PWA, descargas explícitas, intercambio de equipos, herramientas competitivas y ajustes de accesibilidad. La continuación reutilizó el motor y las dependencias autorizadas del proyecto. Las señales sonoras se sintetizan en la app. No se incorporó música de terceros.

Se amplió la cobertura para verificar la reconexión en dos sesiones independientes, el intercambio por imagen y la recarga sin conexión desde el build de producción. Durante las pruebas se corrigieron las vistas privadas del rival, la persistencia de los datos descargados y los selectores del listado de equipos. El [registro de validación](docs/cambios-v2.md) incluye las pruebas, la firma del APK y las comprobaciones pendientes.

La ampliación siguiente añadió diez modalidades de generación con pruebas deterministas y la consulta opcional de estadísticas agregadas de Smogon. Codex verificó las rutas del proveedor, usó la instantánea VGC 2025 disponible y corrigió una prueba de combate intermitente cuyo rival podía terminar el combate antes de la rendición. También añadió y ejecutó una medición de arranque del catálogo en dos builds de producción.

La continuación añadió descarga transaccional de ilustraciones, virtualización responsive que conserva la navegación con teclado y un historial separado para resultados de salas. Las pruebas de navegador comprobaron un paquete conservado tras un fallo de red, el salto entre filas con Tab y la persistencia del resultado desde dos sesiones.
