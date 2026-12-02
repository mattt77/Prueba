# Salas privadas

Battle Lab usa el mismo motor en el Web Worker local y en el servidor Node de salas. El servicio admite dos participantes por código. La interfaz está en **Más → Salas privadas**. Cada participante carga un equipo y confirma sus acciones. Cuando el segundo participante se une, el servidor valida el formato y crea la partida.

## Prueba local

Con Node 24 y las dependencias instaladas, ejecuta los dos comandos en terminales distintas.

```sh
npm run start:server
npm start
```

Abre la interfaz en dos perfiles de navegador distintos. Usa `http://127.0.0.1:8787` como servidor, crea una sala en uno y pega el código en el otro. El valor inicial del servicio acepta `http://localhost:4200`, `http://127.0.0.1:4200` y el origen nativo `https://localhost`. `npm run test:server` ejecuta las comprobaciones HTTP y Playwright levanta el servicio con su propio CORS de pruebas.

## Configuración de un servidor compartido

Configura `BATTLE_HOST` y `BATTLE_PORT` para el servicio interno. Define en `BATTLE_ORIGINS` los orígenes exactos de la app web y WebView, separados por comas. Publica el puerto interno detrás de un proxy inverso TLS y escribe el origen HTTPS público en la pantalla de salas. La interfaz acepta HTTP sólo para loopback. Los contenedores y proxies deben conservar la ruta de la API y la cabecera `Authorization`.

Se probó un proxy TLS en loopback con su certificado de prueba. La ruta `/health` respondió por HTTPS, la creación de sala devolvió 201 y un origen ajeno recibió 403.

Los estados y equipos se mantienen en memoria. El proceso admite hasta 64 salas, limita las solicitudes a 360 por minuto por IP y caduca cada sala tras 45 minutos sin acciones. Se utiliza la IP del socket, por lo que un proxy comparte el límite entre sus conexiones. Para tráfico compartido añade límites de borde y define capacidad y persistencia antes de escalar. El reinicio del proceso borra las partidas. La app conserva la sesión de sala durante una recarga de la misma pestaña. Puedes rendirte para cerrar la partida o dejar de consultar la sala descartando la sesión local.

## Autoridad y datos

Cada asiento recibe un token aleatorio separado del código de sala. Todas las consultas privadas requieren el token. Las acciones llevan el identificador de la solicitud vigente del motor. El servidor aplica el turno, rechaza acciones inválidas, duplicadas u obsoletas y envía a cada usuario su vista. La salud del rival se entrega como porcentaje, con el canal correspondiente del registro. Los equipos se envían al servidor elegido por el usuario. Las opciones locales y los equipos guardados funcionan independientemente del servicio.

Al terminar un combate, el servidor asigna un identificador y una fecha de finalización. Cada navegador guarda en IndexedDB el resultado de su asiento con el formato y el número de turnos. La sección **Resultados de salas privadas** muestra hasta 20 partidas, conserva el resultado después de cerrar la sesión local y evita duplicados al reconectar. Los registros guardados contienen el resumen y excluyen los equipos y tokens.
