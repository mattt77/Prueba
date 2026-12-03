# Cambios y validación de Ultimate 2.0

La rama parte de `efe7d80`, la versión estable de `Prueba/main`. Amplía el catálogo, la trivia y los equipos con Battle Lab, repeticiones, simulaciones, análisis, herramientas de cálculo, una enciclopedia competitiva y un perfil con medallas. La continuación añade dobles, control local de dos equipos, escenarios de entrenamiento y salas privadas. La PWA usa caché de aplicación y permite descargar generaciones. La colección admite importación de equipos en lote y exportación en texto, QR e imagen.

## Verificación ejecutada el 2 de diciembre de 2026

| Comprobación | Resultado |
|---|---|
| `npm ci` con Node 24.22.3 y npm 11.19.1 | Correcta, 500 paquetes |
| `npm run lint` y `npm run typecheck` | Correctos |
| `npm test -- --watch=false` | 46 pruebas en 11 archivos |
| `npm run test:server` | 1 prueba HTTP de autorización, privacidad, validación y reconexión |
| `CHROMIUM_PATH=/usr/bin/chromium POKEAPI_LIVE=1 META_LIVE=1 TEST_PWA=1 npm run test:e2e` | 19 recorridos |
| `npm audit --audit-level=high` | 0 vulnerabilidades reportadas |
| `ionic serve` | Servidor de desarrollo iniciado con Ionic CLI 7.2.1. La respuesta HTTP incluyó el índice de la aplicación |
| `npm run build` | Correcto, con avisos de Browserslist y de dependencias CommonJS de los motores |
| `npx cap sync android` | Correcto, 5 plugins registrados |
| `bash ./gradlew assembleDebug` | Correcto, 244 tareas, JDK 21, Gradle 8.14.3 y SDK 36 |
| `apksigner verify --verbose` | Firma de depuración APK v2 válida. El archivo principal, los workers y el manifiesto de PWA del APK coinciden byte a byte con el build web |
| Instalación en un emulador de Android 15 | `pm install` devolvió `Success`. Se confirmó el mismo SHA-256 del archivo transferido y Android registró la actividad y el arranque del WebView |

Se fijó `tar` 8.0.5 exclusivamente en la dependencia de desarrollo `@capacitor/cli` 8.6.2. Se comprobó la extracción de la plantilla Android con el código de la CLI además de la instalación limpia y la sincronización de Capacitor.

El APK usado en la prueba anterior de emulación pesaba 7.503.834 bytes y su SHA-256 era `fb067e20c6c33ad03583df4f762cbc12f0dbd7a933efc8b40cf4b809d4b5a7a9`. Mantiene el identificador `com.mateo.pokedex` y los campos de versión del proyecto nativo base.

El emulador usó traducción de CPU por software, API 35 y WebView 124. System UI se bloqueó y el proceso de renderizado de WebView terminó con `SIGTRAP` al abrir Pokédex. Una aplicación de control que sólo cargaba HTML local en WebView también quedó en blanco. Se verificaron la instalación y el arranque de la actividad nativa. Queda pendiente validar la navegación en un dispositivo físico o emulador acelerado.

Playwright consultó Thunderbolt en PokéAPI y verificó la traducción «Rayo» y potencia 90. Si existe `HTTPS_PROXY`, la prueba obtiene la respuesta real con curl y la entrega al navegador. El escenario PWA desconecta Chromium tras instalar el Service Worker, recarga una ruta de producción y vuelve a abrir el catálogo. Los recorridos adicionales comprueban una generación descargada, trivia con datos locales, un turno entre dos sesiones aisladas de navegador, reanudación de la sala, intercambio por QR y respaldo. Las imágenes en el README proceden de las pruebas en Chromium.

En la ampliación competitiva, Vitest verificó los diez modos de generación y la legalidad en los ocho reglamentos ofrecidos. Playwright generó un monotipo reproducible, guardó sus seis integrantes mediante PokéAPI, comprobó la validación OU y cargó Headlong Rush para Great Tusk desde las estadísticas reales de Gen 9 OU publicadas por pkmn.

La prueba de descargas guardó dos imágenes PNG, simuló una actualización fallida y verificó ambas imágenes con PokéAPI y el proveedor de ilustraciones bloqueados. La prueba de virtualización usó un catálogo de 180 resultados, comprobó un máximo de 24 tarjetas simultáneas en el recorrido móvil y navegó con Tab a través del límite de las filas renderizadas. La prueba de salas verificó los dos historiales tras la rendición, la recarga y el cierre de sesión.

La primera entrega de la rama, `710c559`, registró 19 pruebas unitarias y 9 recorridos Playwright. Los flujos de GitHub Actions están en `.github/workflows` y la ejecución remota de esta rama queda pendiente de publicación.

## Tamaño y rendimiento

| Métrica del build de producción | Base | Rama 2.0 |
|---|---:|---:|
| Chunks iniciales | 1,36 MB | 1,47 MB |
| Transferencia inicial estimada por Angular | 239,40 kB | 267,53 kB |
| Motor de Battle Lab (worker) | — | 6,61 MB, 693,99 kB estimados |
| Generador de Random Battle (worker bajo demanda) | — | 1,06 MB, 98,81 kB estimados |
| Motor de cálculo (worker) | — | 521,27 kB, 93,55 kB estimados |

La compilación base preparada para la comparación tardó 6,124 s y la última 17,193 s. La segunda se ejecutó junto con Vitest. Son tiempos observados de compilación. Quedan pendientes mediciones de batería y fluidez en Android.

### Arranque del catálogo en Chromium

Se compararon los dos builds de producción servidos en loopback con Chromium 156, viewport de 390 × 844, idioma ya seleccionado, contexto nuevo en cada muestra y respuestas reproducibles de PokéAPI. Se bloqueó el Service Worker y la carga externa de sprites. Tras una visita de calentamiento por build, se alternaron cinco visitas por versión y se tomó la mediana. El heap se leyó mediante CDP tras solicitar la recolección de basura.

| Mediana | Base `efe7d80` | Ultimate 2.0 |
|---|---:|---:|
| Primera pintura con contenido | 328 ms | 340 ms |
| Primera tarjeta de Bulbasaur visible | 405,40 ms | 442,80 ms |
| Heap de JavaScript | 6,25 MiB | 6,69 MiB |

Sirve cada carpeta `www` con [web-preview.cjs](../server/web-preview.cjs) desde su raíz de proyecto y asigna un `TEST_WEB_PORT` distinto. Ejecuta `CHROMIUM_PATH=/usr/bin/chromium node scripts/medir-arranque-v2.cjs URL_BASE URL_V2`. La medición caracteriza el arranque con un fixture pequeño. La prueba de catálogo largo verifica por separado el límite de tarjetas en el DOM. El rendimiento del motor y el consumo energético requieren escenarios propios.

## Selector de objetos equipados

El editor ofrece un catálogo de 511 objetos con nombres de Showdown, traducciones de PokéAPI, búsqueda bilingüe y avisos para prohibiciones explícitas. Conserva los identificadores de los objetos y exporta los nombres en inglés.

Playwright verificó la búsqueda de Restos en ambos idiomas, la advertencia para Roca del Rey en Gen 9 OU, la selección persistente y la exportación Showdown antes y después de quitar el objeto.

El APK de esta revisión pesaba 7.503.946 bytes y su SHA-256 era `d987ef8408ea5f9f31bbed7a0401c4e3eb2cf838cc8b231de5fdae77baa9ecb8`. Se verificaron la firma y la coincidencia de 68 archivos del paquete web, incluidos los bundles JavaScript y el manifiesto del Service Worker.

## Efectos de las naturalezas

El editor y las herramientas muestran qué estadística sube un 10 % y cuál baja un 10 %. Las cinco naturalezas neutras aparecen como «Sin cambios». Las etiquetas y el cálculo comparten las mismas reglas. Vitest contrastó las 25 naturalezas con Showdown y Playwright comprobó la selección de Firme y su exportación como Adamant.

El APK de esta revisión tenía SHA-256 `bc7cecb4bd28dc5ea3d2c78629de2b3fe3d88cdef72e13a03f4f39e58b8fdf02`. Su firma y 70 archivos del paquete web se verificaron.

## Objetos competitivos e iconos

El selector ofrece 326 objetos con efectos al equiparlos en combate. Incluye objetos y mecánicas de generaciones anteriores. Los identificadores de las importaciones y equipos existentes se conservan. Playwright comprobó la exclusión de Fósil Domo, la carga del sprite de Restos y el icono genérico de respaldo.

El APK actualizado está en `android/app/build/outputs/apk/debug/app-debug.apk`. Su SHA-256 es `efba9e2ccd63be4740dc1bbf27787ec3cb546c1237f44b683fd5e67a19f4dbbf`. Su firma y 70 archivos del paquete web se verificaron. La ejecución interactiva en Android sigue pendiente.

## Referencias

- [Auditoría inicial](auditoria-v2.md)
- [Estado de implementación y pendientes](estado-implementacion-v2.md)
- [Inventario de archivos respecto a la base](archivos-v2.md)
