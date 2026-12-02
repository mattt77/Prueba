# Cambios y validación de Ultimate 2.0

La rama parte de `efe7d80`, la versión estable en `Prueba/main`. Los cambios preservan el catálogo, los equipos y la trivia. La nueva navegación integra Battle Lab, herramientas, enciclopedia, análisis defensivo, perfil y ajustes. Los cuatro subsistemas de datos siguen separados: Preferences, caché de PokéAPI, repeticiones y datos de motores bajo demanda.

## Verificación ejecutada

| Comprobación | Resultado |
|---|---|
| npm ci, Node 24.22.3, npm 11.19.1 | Instalación reproducible |
| npm run lint y npm run typecheck | Correctos |
| npm test -- --watch=false | 19 pruebas en 9 archivos |
| CHROMIUM_PATH=/usr/bin/chromium POKEAPI_LIVE=1 npm run test:e2e | 9 recorridos, 48,8 s incluyendo el arranque del servidor |
| npm audit --audit-level=high | 0 vulnerabilidades reportadas al verificar el lockfile |
| npm run build | Correcto. Persiste la advertencia de Browserslist y aparecen avisos CommonJS de los motores |
| npx cap sync android | Correcto, 5 plugins registrados |
| bash ./gradlew assembleDebug | Correcto, 244 tareas, JDK 21, Gradle 8.14.3 y SDK 36 |
| apksigner verify | Firma de depuración v2 válida. El APK incluye los mismos archivos web y worker del build verificado |

El APK se generó en `android/app/build/outputs/apk/debug/app-debug.apk`. Su SHA-256 en esta ejecución es `7ae8d8625e2cb28b222c493f247b2fd1fd0a8364c8675fd14ee3a926098c9c80`. Mantiene el identificador Android `com.mateo.pokedex` y la metadata de versión del proyecto nativo base. Esta rama se entrega como desarrollo incremental. El APK se verificó como artefacto, sin ejecución en emulador o dispositivo físico.

La comprobación real consultó Thunderbolt en PokéAPI y verificó que la enciclopedia mostrara su traducción española «Rayo» y potencia 90. Cuando existe `HTTPS_PROXY`, el test obtiene la respuesta real con curl y la entrega al navegador para atravesar el proxy. El recorrido offline bloquea las solicitudes de PokéAPI tras calentar IndexedDB. El documento HTML siguió sirviéndose desde el servidor local. CI está declarada en `.github/workflows`. Su ejecución se validará en GitHub al publicar la rama.

## Tamaño y rendimiento

| Métrica | Base | Rama 2.0 |
|---|---:|---:|
| Chunks iniciales en build de producción | 1,36 MB | 1,42 MB |
| Transferencia inicial estimada por Angular | 239,40 kB | 253,35 kB |
| Motor principal de Battle Lab | — | 6,61 MB, 693,99 kB estimados, en el worker |
| Generador de Random Battle | — | 1,06 MB, 98,81 kB estimados, bajo demanda en el worker |
| Paquete de cálculo | — | 516,74 kB, 92,80 kB estimados, al calcular |

El build base tardó 5,215 s y el final 19,330 s. El build final compartió la instancia con Vitest y Playwright, por lo que esos tiempos describen sus ejecuciones y no constituyen un benchmark comparable. Quedan pendientes mediciones de arranque real, memoria, batería, Android y fluidez.

## Referencias

- [Auditoría inicial](auditoria-v2.md)
- [Inventario de implementación y continuación](estado-implementacion-v2.md)
- [Inventario de archivos respecto a la base](archivos-v2.md)
