# Uso sin conexión

En **Más → Configuración** se pueden descargar, actualizar y eliminar generaciones. La descarga muestra progreso, se puede cancelar y escribe el paquete completo en una transacción de IndexedDB. Una actualización fallida conserva el paquete anterior. Cada paquete incluye el índice de la generación, fichas de especies base, variantes referenciadas, cadenas evolutivas y las tablas de tipos. Las fichas completas de variantes se consultan por separado.

Activa **Incluir ilustraciones normales y shiny disponibles** antes de descargar. El catálogo y la ficha leen esas imágenes desde IndexedDB, también en el WebView de Android. El inventario indica cuántas se conservaron. El límite por generación es de 32 MiB de datos y 64 MiB de imágenes. Retirar el paquete elimina también sus imágenes.

En **Enciclopedia**, cada ficha de movimiento, habilidad u objeto puede guardarse de manera independiente. El inventario muestra el espacio ocupado por esas fichas y permite retirarlas. La limpieza de caché de PokéAPI conserva las descargas explícitas. Para jugar trivia offline, activa **Jugar con generaciones descargadas**. La selección de preguntas utiliza las especies disponibles y omite las siluetas que requieren ilustraciones.

El build de producción instala un Service Worker en orígenes seguros. Abre las rutas y herramientas que quieras utilizar una vez con conexión para que sus recursos diferidos se almacenen. Playwright verifica una recarga de la interfaz con la red desactivada. Un recorrido separado bloquea PokéAPI y el servidor de ilustraciones tras una descarga de prueba y comprueba la ficha, su evolución y el cambio de imagen normal a shiny.
