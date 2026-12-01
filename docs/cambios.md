# Registro de cambios

## Comparación con la base

| Área | Antes | Pokédex Ultimate |
| --- | --- | --- |
| Catálogo | Generación, nombre y número | Filtros combinables, orden, tipos por tarjeta y arte oficial |
| Fichas | Datos base y efectividades | Arte shiny, habilidades, descripciones, formas, evoluciones y agregar a equipos |
| Tipos | Consulta en las fichas y los equipos | Explorador con tabla ofensiva/defensiva y comparación de dos tipos |
| Equipos | Lista múltiple con EV/IV, movimientos y debilidades | Duplicación, orden, campos competitivos, estadísticas finales y cobertura |
| Showdown | Exportación y vista traducida | Importación validada, confirmación y balance de fichas |
| Trivia | Tres categorías y saldo | Ocho categorías distribuidas por dificultad, historial y recompensas idempotentes |
| Guardado | Tres claves en localStorage | Preferences con esquema v1, diario de escritura y rescate de datos |
| UI | Bilingüe y estilo Ionic | Tema claro/oscuro/sistema, filtros compactos, cuadrícula adaptable y capturas verificadas |
| Calidad | Cinco pruebas de componentes, una con fallo inicial | Pruebas de integración del dominio y flujos Playwright |

La duplicación conserva las configuraciones del equipo y empieza con los shinies desactivados para respetar el saldo. Importar o quitar shinies ajusta las fichas en la misma actualización del equipo. La migración conserva las antiguas claves de localStorage. El historial mantiene el identificador de cada partida para deduplicar recompensas.

Las estadísticas siguen las fórmulas de los juegos principales con nivel, naturaleza, EV e IV. Shedinja tiene 1 PS. El cálculo de roles es una heurística. Los resultados de tipos dejan fuera habilidades, efectos de campo y mecánicas específicas de combate. Algunas preguntas de evolución, habilidad o pistas pasan a una pregunta de estadísticas cuando su muestra contiene datos insuficientes o ambiguos.

## Validaciones

- Ambos repositorios base completaron `npm ci` y `npm run build`. En el principal, el lint inicial reportó 57 diagnósticos por la preferencia de `inject()`, incompatible con la inyección por constructor pedida en la consigna. La suite inicial pasó cuatro pruebas y falló una al construir la página Pokédex por falta de proveedor de Ionic.
- La rama completó `npm ci`, `npm run build`, `npm run lint`, 13 pruebas Vitest y 5 pruebas Playwright. Playwright inició `ionic serve` y ejecutó Chromium con respuestas derivadas de PokéAPI.
- `npx cap sync android` registró Preferences entre los cinco plugins de Android. `assembleDebug` generó el APK con Gradle 8.14.3, Temurin JDK 21 y Android SDK Platform 36. El entorno necesitó un JDK con compilador y directorios de caché escribibles. Se verificó la firma de depuración v2 y que el APK contiene el bundle web compilado.
- La compilación de Angular conserva la advertencia de Browserslist sobre navegadores antiguos. La prueba en un dispositivo Android y la compatibilidad específica de cada modalidad Showdown quedan pendientes.
- La instancia en la nube devolvió HTTP 403 del proxy para `pokeapi.co`. Se guardó un borrador con el dominio requerido. La validación funcional se realizó con las respuestas de prueba y las capturas con ilustraciones oficiales.

## Inventario de archivos

Consulta [archivos de la rama](archivos.md) para ver el inventario respecto a `8bf36a9`. El historial de commits se puede revisar con `git log --oneline 8bf36a9..HEAD`.
