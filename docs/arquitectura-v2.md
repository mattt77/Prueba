# Arquitectura de Ultimate 2.0

Los módulos de v1 conservan sus rutas. Las pantallas nuevas están en `src/app/features` y se cargan con `loadComponent`. `engines` contiene lógica competitiva independiente de la UI. El router deja de precargar todos los módulos.

| Subsistema | Implementación |
|---|---|
| Fuentes | `src/environments/fuentes.ts` y reemplazos Angular. PokéAPI y Sprites son los servicios externos de datos |
| Cálculo | `damage-engine.ts` sincroniza los campos de los miembros con `@smogon/calc`. La importación se dispara al hacer un cálculo |
| Combate | `battle-protocol.ts` describe comandos y respuestas tipados. `battle.worker.ts` aísla el estado en un Web Worker. `battle-engine.ts` usa @pkmn/sim y traduce las opciones de movimiento, cambio y Tera |
| Enciclopedia | PokéAPI para movimientos, objetos y habilidades. El worker devuelve los datos de formato de Showdown |
| Estado | Preferences conserva el esquema compatible de v1. El perfil es un campo opcional. Se valida el JSON antes de aplicar cambios |
| Caché y repeticiones | `pokedex-cache` conserva hasta 300 respuestas, con límite por respuesta y vigencia de 7 días. `pokedex-replays` almacena las repeticiones locales. Son bases independientes de equipos y saldo |
| Copias | JSON versionado, encabezado y SHA-256 del contenido. El digest detecta alteración accidental. No establece identidad o autenticidad del archivo |
| Competitivo | Legalidad diferenciada de validación estructural y del análisis de resistencias. El formato persistido por equipo se aplica al abrir Battle Lab |

## Datos, privacidad y licencias

La caché guarda respuestas públicas de PokéAPI. Equipos, saldos, perfiles y combates permanecen en el dispositivo. Los respaldos se descargan localmente mediante una acción explícita. Los motores se ejecutan en el navegador o WebView. No se configuró infraestructura de producción ni autenticación online.

Dependencias de motor fijadas: [@pkmn/sim y @pkmn/randoms 0.11.0](https://github.com/pkmn/ps) y [@smogon/calc 0.12.0](https://github.com/smogon/damage-calc), con licencia MIT. El protocolo y las reglas proceden de Pokémon Showdown. PokéAPI abastece el catálogo y la enciclopedia. Se conservan los créditos originales del README.
