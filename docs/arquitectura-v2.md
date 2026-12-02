# Arquitectura de Ultimate 2.0

Los módulos de v1 conservan sus rutas. Las pantallas nuevas están en `src/app/features` y se cargan con `loadComponent`. `engines` contiene lógica competitiva independiente de la UI. El router deja de precargar todos los módulos.

| Subsistema | Implementación |
|---|---|
| Fuentes | `src/environments/fuentes.ts` y reemplazos Angular. PokéAPI y Sprites son los servicios externos de datos |
| Cálculo | `damage-engine.ts` sincroniza los campos de los miembros con `@smogon/calc`. `damage.worker.ts` carga la biblioteca bajo demanda para el daño, las amenazas y la búsqueda de defensas |
| Combate | `battle-protocol.ts` describe comandos y respuestas tipados. `battle.worker.ts` ejecuta en un Web Worker el mismo motor `battle-engine.ts` que usa el servidor de salas. El motor traduce los turnos de individuales y dobles de Pokémon Showdown |
| Salas | `server/rooms.ts` conserva los combates activos en memoria, valida el token de cada jugador y expone una vista distinta por participante. `room-protocol.ts` define la interfaz HTTP. La página consulta el estado periódicamente durante la partida |
| Enciclopedia | PokéAPI para movimientos, objetos y habilidades. El worker devuelve los datos de formato de Showdown |
| Estado | Preferences conserva el esquema compatible de v1. Perfil, medallas, historial de consultas y preferencias visuales son campos opcionales. Se valida el JSON antes de aplicar cambios |
| Caché y repeticiones | `pokedex-cache` conserva hasta 300 respuestas, con límite por respuesta y vigencia de 7 días. `pokedex-replays` conserva repeticiones locales y resultados de salas en almacenes separados |
| PWA y descargas | Angular Service Worker guarda la aplicación web compilada. `pokedex-descargas` usa IndexedDB para las generaciones, sus imágenes PNG opcionales y las fichas competitivas guardadas explícitamente. La aplicación nativa usa el contenido web empaquetado |
| Catálogo virtual | La cuadrícula usa alturas de fila constantes para calcular la ventana montada a partir del scroll de Ionic. Recalcula las columnas al redimensionar y mantiene el foco al atravesar una fila virtual con Tab |
| Copias | JSON versionado, encabezado y SHA-256 del contenido. El digest detecta alteración accidental. No establece identidad o autenticidad del archivo |
| Colección | Mantiene los equipos en Preferences. Importa Showdown con vista previa y control de saldo y exporta texto, QR y PNG. La lectura de QR de una imagen ocurre localmente |
| Competitivo | Legalidad diferenciada de validación estructural y del análisis de resistencias. El formato persistido por equipo se aplica al abrir Battle Lab |
| Generación | `team-generator.ts` combina sets existentes de `@pkmn/randoms` en el worker. El modo reglamentado usa `TeamValidator` por set y para todo el equipo |
| Estadísticas de uso | `MetajuegoService` consulta hasta un formato por acción. Valida la respuesta y conserva en memoria hasta tres resúmenes acotados |

## Datos, privacidad y licencias

La caché guarda respuestas públicas de PokéAPI. Equipos, saldos, perfiles y repeticiones se guardan en el dispositivo. Al usar una sala, la aplicación envía el equipo elegido y las decisiones al servidor configurado. La sala tiene tokens privados y expira tras 45 minutos de inactividad. Los respaldos se descargan localmente mediante una acción explícita. El despliegue del servidor queda a cargo de quien hospede la aplicación.

Dependencias de motor fijadas: [@pkmn/sim y @pkmn/randoms 0.11.0](https://github.com/pkmn/ps) y [@smogon/calc 0.12.0](https://github.com/smogon/damage-calc), con licencia MIT. El protocolo y las reglas proceden de Pokémon Showdown. PokéAPI abastece el catálogo y la enciclopedia. Se conservan los créditos originales del README.

La app web usa Angular Service Worker 22.2.6. La colección usa [uqr 0.1.3](https://github.com/unjs/uqr) (MIT) y [jsQR 1.4.0](https://github.com/cozmo/jsQR) (Apache-2.0) para generar y leer códigos QR.

Los datos agregados de uso de Smogon se consultan desde el [repositorio público de pkmn](https://github.com/pkmn/smogon/tree/main/data/stats). El proyecto fuente identifica los datos agregados como dominio público. El informe muestra formato, partidas y fecha de consulta. Las frecuencias de especies y movimientos proceden de conteos separados.
