# Auditoría inicial de Pokédex Ultimate 2.0

Base `efe7d80` de `mattt77/Prueba`. Se conservaron los módulos, rutas y el esquema de datos v1. Node 24.22.3, npm 11.19.1, Angular 22.2.6 e Ionic 9.0.12.

| Problema | Solución | Prioridad | Impacto | Dependencias | Aceptación |
| --- | --- | --- | --- | --- | --- |
| Guardado verifica cupo y saldo, pero acepta sets con valores inválidos desde otros puntos de entrada | Validar estructura en dominio y legalidad por separado | Alta | Equipos y respaldos | Inventario de tipos y naturalezas | Un set inválido conserva equipo y saldo previos |
| Showdown rechaza atributos históricos y algunos alias | Ampliar los campos de intercambio e integrar el validador de formato oficial | Alta | Importación y combate | @pkmn/sim | Ida y vuelta de atributos y errores reproducibles |
| La caché de HTTP en memoria pierde sus datos al reiniciar | IndexedDB acotado con fecha de expiración y reutilización offline | Alta | Catálogo y enciclopedia | IndexedDB | Un detalle previamente consultado abre tras perder la conexión |
| Las URLs están repetidas y `environment.ts` reporta producción | Compartir configuración y revisar reemplazos de Angular | Media | Serve y CI | Angular CLI | Producción, desarrollo y CI conservan las fuentes previstas |
| No hay motor de daño ni de combate | Motores externos con importación dinámica y adaptadores propios | Alta | Herramientas y Battle Lab | @smogon/calc y @pkmn/sim | Reproducir daño y turnos reales en navegador |
| El router precarga todos los módulos | Evitar descarga anticipada de motores | Alta | Arranque y memoria | Router Ionic | Catálogo arranca sin cargar datos competitivos |
| Evoluciones sin requisitos | Usar `evolution_details` de PokéAPI | Media | Fichas | PokéAPI | Mostrar las condiciones publicadas y avisar cuando falten |
| Falta CI y respaldo portable | Automatizar validaciones y ofrecer respaldo local validado | Alta | Calidad y recuperación | GitHub Actions y Preferences | El archivo puede inspeccionarse antes de restaurar |
| No hay servidor, infraestructura ni protocolo multijugador | Separar el combate local de un eventual servidor autorizado | Alta | Multijugador | Motor y protocolo de sesiones | Autoridad de turnos, aislamiento de información y reconexión probados |

## Evidencia inicial

`npm ci`, build de producción, lint y 13 pruebas Vitest correctos. El build inicial reportó 1,36 MB en chunks iniciales y 239,40 kB de transferencia estimada. El build tardó 5,215 s en esta instancia. No se midió arranque, memoria o fluidez en Android. La advertencia de Browserslist es preexistente.

PokéAPI respondió 200 para `/api/v2/pokemon/25`. En una instalación aislada, `@smogon/calc@0.12.0` calculó 108–128 PS para Pikachu y Thunderbolt contra Blastoise con los valores por defecto. `@pkmn/sim@0.11.0` ejecutó un turno real entre ambos equipos en `gen9customgame` y devolvió un diagnóstico de validación al comprobar el set de Pikachu en OU. Ambos paquetes declaran licencia MIT. El tamaño instalado de @pkmn/sim fue 47 MB (incluye múltiples distribuciones y datos), por lo que no debe formar parte de la carga inicial.
