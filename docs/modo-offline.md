# Uso sin conexión

En **Más → Configuración** se pueden descargar, actualizar y eliminar generaciones. La descarga muestra progreso, se puede cancelar y escribe el paquete completo en una transacción de IndexedDB. Una actualización fallida conserva el paquete anterior. Cada paquete incluye el índice de la generación, fichas de especies base, variantes referenciadas, cadenas evolutivas y las tablas de tipos. Las fichas completas de variantes se consultan por separado. El límite por generación es de 32 MiB.

En **Enciclopedia**, cada ficha de movimiento, habilidad u objeto puede guardarse de manera independiente. El inventario muestra el espacio ocupado por esas fichas y permite retirarlas. La limpieza de caché de PokéAPI conserva las descargas explícitas. Para jugar trivia offline, activa **Jugar con generaciones descargadas**. La selección de preguntas utiliza las especies disponibles y omite las siluetas que requieren ilustraciones.

El build de producción instala un Service Worker en orígenes seguros. Abre las rutas y herramientas que quieras utilizar una vez con conexión para que sus recursos diferidos se almacenen. Playwright verifica una recarga de la interfaz con la red desactivada, además de consultar una ficha y su evolución con PokéAPI bloqueada. Android usa los recursos incluidos en el APK. Las ilustraciones remotas dependen de la caché del navegador o la conexión.
