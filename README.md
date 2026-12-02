# Pokédex Ultimate 2.0

Proyecto final de Programación VI de **Mateo Sebastián Rojas Cáceres**. Aplicación bilingüe para explorar Pokémon, preparar equipos y jugar rondas de trivia con fichas shiny. Funciona en el navegador y se empaqueta para Android con Capacitor.

- **Pokédex** con generaciones, búsqueda por nombre y número, filtros combinados por generación y tipo, orden y scroll infinito. Las fichas reúnen arte normal y shiny, habilidades, estadísticas, descripción, evolución, formas y movimientos. El segmento **Tipos** permite consultar los 18 tipos y comparar una combinación defensiva.
- **Equipos** múltiples de hasta seis miembros, con duplicación, reordenamiento y análisis de cobertura. El editor admite apodo, forma, nivel, género, habilidad, objeto, naturaleza, movimientos, EV, IV, shiny y tipo tera. Permite importar y exportar texto Showdown.
- **Trivia** con tres dificultades y rondas de diez preguntas. La ruleta incluye siluetas, tipos, generaciones, evoluciones, habilidades, efectividades, estadísticas y pistas según la dificultad. Una ronda perfecta entrega una ficha en Fácil o Normal y dos en Difícil. El historial registra récord y porcentaje de aciertos.
- **Preferencias** de idioma y tema claro, oscuro o del sistema. Capacitor Preferences guarda equipos, configuraciones e historial y permite recuperar los datos de la versión que usaba localStorage.

## Expansión 2.0

- **Battle Lab**. Combate individual local con equipos guardados o texto Showdown, tres heurísticas de CPU, validación por formato, generación Random Battle Gen 9, simulaciones por lotes y repeticiones.
- **Herramientas**. Daño con @smogon/calc y comparación de velocidad Gen 9, con inversión mínima de EV para el objetivo seleccionado.
- **Más**. Trivia, enciclopedia competitiva, análisis defensivo con candidatos, perfil del entrenador y configuración. Los respaldos JSON y las respuestas consultadas de PokéAPI permanecen en el dispositivo.
- **Pokédex y equipos**. El árbol evolutivo muestra los requisitos devueltos por PokéAPI, la ficha compara formas y el editor permite guardar un formato competitivo.

Guías de la rama: [estado y continuación](docs/estado-implementacion-v2.md), [arquitectura y licencias](docs/arquitectura-v2.md), [Battle Lab](docs/battle-lab.md) y [validaciones](docs/cambios-v2.md).

| Battle Lab | Daño | Enciclopedia |
| --- | --- | --- |
| ![Combate local](docs/capturas-v2/battle-lab.png) | ![Rango de daño](docs/capturas-v2/calculadora.png) | ![Rayo en la enciclopedia](docs/capturas-v2/enciclopedia.png) |

## Instalación y ejecución

Usa Node.js **24.22.3**, la versión verificada, y npm **11.19.1**. El lockfile fija Angular **22.2.6**, Angular CLI **22.2.7**, Ionic Angular **9.0.12**, TypeScript **6.0.3**, RxJS **7.8.2**, Capacitor **8.6.2** (Android **8.6.3**) y Preferences **8.0.1**.

```bash
npm ci
npm start
```

El servidor de desarrollo usa el puerto 4200 por defecto. Playwright utiliza el 8100. El navegador debe poder acceder a `pokeapi.co` y `raw.githubusercontent.com` para cargar los datos y las imágenes.

### Producción y APK

Instala un JDK 21 y Android SDK Platform 36 en Android Studio, y configura `ANDROID_HOME` o el SDK de Android Studio.

```bash
npm run build
npx cap sync android
cd android
bash ./gradlew assembleDebug
```

En Windows usa `gradlew.bat assembleDebug`. El APK de depuración aparece en `android/app/build/outputs/apk/debug/app-debug.apk`. Para abrir el proyecto en Android Studio, ejecuta `npx cap open android` desde la raíz, después de compilar y sincronizar. Conserva el identificador `com.mateo.pokedex` para que Android pueda asociar los datos a la misma aplicación cuando se actualiza con una firma compatible.

### Pruebas

```bash
npm run lint
npm run typecheck
npm test -- --watch=false
npx playwright install chromium
npm run test:e2e
```

Playwright inicia el servidor Angular y usa respuestas pequeñas obtenidas de PokéAPI para hacer las pruebas reproducibles. Si ya tienes Chromium compatible instalado, puedes configurar `CHROMIUM_PATH` con la ruta del ejecutable. Los tests cubren navegación, filtros, ficha, tipos, idioma, tema, recuperación de errores, equipos y una ronda completa con fichas. Vitest verifica además los seis multiplicadores, límites competitivos, migración, recuperación y contabilidad de fichas.

## Datos y arquitectura

| Fuente de datos | Endpoints y archivos |
| --- | --- |
| PokéAPI v2 | `/generation`, `/generation/{id}`, `/pokemon-species?limit=…&offset=…`, `/pokemon-species/{nombre}`, `/pokemon/{id-o-nombre}`, `/pokemon?limit=…` |
| PokéAPI v2 | `/type/{tipo}`, `/evolution-chain/{id}`, `/ability/{id-o-nombre}`, `/item/{id-o-nombre}`, `/move/{id-o-nombre}` |
| PokéAPI Sprites | Arte oficial normal y shiny. El catálogo tiene una imagen de reemplazo local |
| Diccionarios locales | `src/assets/data/nombres-{es,en}.json`, regenerables con `node scripts/generar-nombres.mjs` |
| Capacitor Preferences | Estado personal versionado, con migración desde las antiguas claves de localStorage |

Las URLs de las fuentes están en `src/environments/`. `PokeApiService` centraliza HTTP, con respuestas compartidas en una caché en memoria acotada y un reintento para errores transitorios. `PokemonService` convierte respuestas externas a los modelos internos. `TiposService` comparte el cálculo de multiplicadores entre los tres módulos. La ficha carga los datos secundarios por separado, pide la cadena de evolución al abrir su sección y difiere la presentación de los movimientos que ya vienen en la respuesta del Pokémon.

```text
src/app/
  tabs/                   Barra principal y rutas con carga diferida
  tab1/                   Catálogo y entrada al explorador de tipos
  tab2/                   Equipos y editor de equipo
  tab3/                   Trivia y progreso por dificultad
  components/             Explorador standalone y modales
  models/                 Respuestas de PokéAPI y modelos de dominio
  services/               API, almacenamiento, nombres, tipos, equipos y trivia
  utils/                  Cálculos competitivos, formato Showdown y estilos de tipos
  i18n/                   Textos de UI en español e inglés
src/theme/                Variables del tema
e2e/                      Flujos Playwright y respuestas de prueba
android/                  Proyecto nativo Capacitor
```

La app conserva los NgModules de las páginas existentes y usa un componente standalone para el explorador de tipos. Usa `@if`, `@for` y `@switch` en Angular 22, equivalentes funcionales de `*ngIf`, `*ngFor` y `[ngSwitch]`.

## Capturas

Estas capturas de la versión anterior se tomaron en Chromium con Ionic CLI y respuestas reproducibles de PokéAPI.

| Catálogo | Ficha | Tipos |
| --- | --- | --- |
| ![Catálogo](docs/capturas-ultimate/pokedex.png) | ![Ficha](docs/capturas-ultimate/detalle.png) | ![Tipos](docs/capturas-ultimate/tipos.png) |

| Equipo | Ronda de trivia | Móvil, modo oscuro |
| --- | --- | --- |
| ![Equipo](docs/capturas-ultimate/equipo.png) | ![Resultado de trivia](docs/capturas-ultimate/trivia.png) | <img src="docs/capturas-ultimate/movil.png" alt="Catálogo móvil en modo oscuro" width="210"> |

## Alcance competitivo y créditos

El análisis de roles estima la orientación de los miembros a partir de sus estadísticas. La cobertura calcula efectividades por tipo y excluye movimientos de estado. Es una ayuda para comparar equipos. La sintaxis Showdown y las comprobaciones de datos de PokéAPI son independientes de la legalidad en una generación, formato o reglamento concreto. Los atributos históricos `Happiness`, `Dynamax Level` y `Gigantamax` se conservan cuando aparecen en el texto. Aún quedan variantes con alias específicos y diagnósticos de formato en inglés.

La aplicación evoluciona el [proyecto original de Mateo Sebastián Rojas Cáceres](https://github.com/mattt77/Tp_Programaci-nVI). El [proyecto Pokédex de Victor Carlos Benitez Rivarola](https://github.com/Vbenitez1/Pokedex) sirvió de referencia para tipos, standalone, Preferences y Playwright. Las implementaciones son propias. Los datos provienen de [PokéAPI](https://pokeapi.co/) y las ilustraciones del [repositorio Sprites](https://github.com/PokeAPI/sprites). Pokémon pertenece a sus respectivos titulares. Este proyecto es académico.

Consulta la [matriz de auditoría](docs/auditoria.md), el [registro de cambios](docs/cambios.md) y la [declaración de uso de IA](IA.md).
