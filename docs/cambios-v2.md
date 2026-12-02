# Cambios y validación de Ultimate 2.0

La rama parte de `efe7d80`, la versión estable de `Prueba/main`. Amplía el catálogo, la trivia y los equipos con Battle Lab, repeticiones, simulaciones, análisis, herramientas de cálculo, una enciclopedia competitiva y un perfil con medallas. La continuación añade dobles, control local de dos equipos, escenarios de entrenamiento y salas privadas. La PWA usa caché de aplicación y permite descargar generaciones. La colección admite importación de equipos en lote y exportación en texto, QR e imagen.

## Verificación ejecutada el 2 de diciembre de 2026

| Comprobación | Resultado |
|---|---|
| `npm ci` con Node 24.22.3 y npm 11.19.1 | Correcta, 500 paquetes |
| `npm run lint` y `npm run typecheck` | Correctos |
| `npm test -- --watch=false` | 25 pruebas en 9 archivos |
| `npm run test:server` | 1 prueba HTTP de autorización, privacidad, validación y reconexión |
| `CHROMIUM_PATH=/usr/bin/chromium POKEAPI_LIVE=1 TEST_PWA=1 npm run test:e2e` | 15 recorridos |
| `npm audit --audit-level=high` | 0 vulnerabilidades reportadas |
| `ionic serve` | Servidor de desarrollo iniciado con Ionic CLI 7.2.1. La respuesta HTTP incluyó el índice de la aplicación |
| `npm run build` | Correcto, con avisos de Browserslist y de dependencias CommonJS de los motores |
| `npx cap sync android` | Correcto, 5 plugins registrados |
| `bash ./gradlew assembleDebug` | Correcto, 244 tareas, JDK 21, Gradle 8.14.3 y SDK 36 |
| `apksigner verify --verbose` | Firma de depuración APK v2 válida. El archivo principal, los workers y el manifiesto de PWA del APK coinciden byte a byte con el build web |

Se fijó `tar` 8.0.5 exclusivamente en la dependencia de desarrollo `@capacitor/cli` 8.6.2. Se comprobó la extracción de la plantilla Android con el código de la CLI además de la instalación limpia y la sincronización de Capacitor.

El APK de depuración se generó en `android/app/build/outputs/apk/debug/app-debug.apk`. Pesa 7.501.514 bytes. SHA-256: `20005e04f169c6ce2522d23a09f45e77903ed4643fa229c0567bed401d83c5b6`. Mantiene el identificador `com.mateo.pokedex` y los campos de versión del proyecto nativo base. La ejecución en Android queda pendiente porque la instancia carece de emulador, aceleración KVM y dispositivo conectado.

Playwright consultó Thunderbolt en PokéAPI y verificó la traducción «Rayo» y potencia 90. Si existe `HTTPS_PROXY`, la prueba obtiene la respuesta real con curl y la entrega al navegador. El escenario PWA desconecta Chromium tras instalar el Service Worker, recarga una ruta de producción y vuelve a abrir el catálogo. Los recorridos adicionales comprueban una generación descargada, trivia con datos locales, un turno entre dos sesiones aisladas de navegador, reanudación de la sala, intercambio por QR y respaldo. Las imágenes en el README proceden de las pruebas en Chromium.

La primera entrega de la rama, `710c559`, registró 19 pruebas unitarias y 9 recorridos Playwright. Los flujos de GitHub Actions están en `.github/workflows` y la ejecución remota de esta rama queda pendiente de publicación.

## Tamaño y rendimiento

| Métrica del build de producción | Base | Rama 2.0 |
|---|---:|---:|
| Chunks iniciales | 1,36 MB | 1,46 MB |
| Transferencia inicial estimada por Angular | 239,40 kB | 266,03 kB |
| Motor de Battle Lab (worker) | — | 6,61 MB, 693,99 kB estimados |
| Generador de Random Battle (worker bajo demanda) | — | 1,06 MB, 98,81 kB estimados |
| Motor de cálculo (worker) | — | 521,27 kB, 93,55 kB estimados |

La compilación base tardó 5,215 s y la última 25,346 s. La segunda se ejecutó junto con Vitest e Ionic en la misma instancia. Son tiempos observados de compilación y no permiten medir el coste para el usuario. Quedan pendientes mediciones comparables de arranque, memoria, batería y fluidez en Android.

## Referencias

- [Auditoría inicial](auditoria-v2.md)
- [Estado de implementación y pendientes](estado-implementacion-v2.md)
- [Inventario de archivos respecto a la base](archivos-v2.md)
