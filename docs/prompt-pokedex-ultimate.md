# PROYECTO: POKÉDEX ULTIMATE — FUSIÓN Y EVOLUCIÓN DE DOS APLICACIONES

## 1. Rol

Actúa como un ingeniero de software senior especializado en Ionic, Angular, TypeScript, Capacitor, RxJS, arquitectura de software, diseño UI/UX y aplicaciones móviles.

Tu misión es analizar exhaustivamente dos repositorios existentes y desarrollar una versión definitiva que reúna las mejores características de ambos, corrija sus limitaciones e incorpore mejoras funcionales, técnicas y visuales.

No quiero una simple unión de archivos. Quiero una aplicación coherente, original, profesional, optimizada, mantenible y funcional.

## 2. Repositorios de referencia

**Repositorio principal — base del proyecto:**

https://github.com/mattt77/Tp_Programaci-nVI

**Repositorio secundario — referencia técnica y funcional:**

https://github.com/Vbenitez1/Pokedex

Utiliza el repositorio principal como base del desarrollo. El segundo repositorio debe utilizarse como referencia para identificar mejores prácticas, funcionalidades, componentes y soluciones técnicas.

Respeta las licencias, la autoría y los créditos correspondientes. Si no existe autorización para reutilizar directamente el código del segundo repositorio, implementa las funcionalidades mediante soluciones propias.

No modifiques el repositorio secundario.

## 3. Análisis previo obligatorio

Antes de realizar modificaciones, inspecciona completamente ambos proyectos:

- Arquitectura y estructura de carpetas.
- Versiones y compatibilidad de dependencias.
- Componentes y páginas.
- Servicios y modelos.
- Consumo de PokéAPI.
- Sistema de navegación.
- Diseño visual y experiencia de usuario.
- Gestión de estados.
- Persistencia de datos.
- Manejo de errores.
- Rendimiento.
- Pruebas automatizadas.
- Configuración de Capacitor.
- Documentación técnica.

Identifica las fortalezas y debilidades de cada proyecto. Elabora una matriz comparativa que determine qué elementos conservar, mejorar, adaptar o implementar desde cero.

No elimines funcionalidades existentes del repositorio principal sin una justificación técnica.

## 4. Objetivo general

Desarrollar una aplicación denominada provisionalmente **Pokédex Ultimate**, capaz de combinar:

- Una enciclopedia Pokémon completa.
- Un explorador de tipos y efectividades.
- Un constructor de equipos competitivos.
- Un sistema de trivia y recompensas.
- Una interfaz moderna y profesional.
- Compatibilidad con Android y navegadores web.
- Internacionalización completa en español e inglés.

La aplicación debe superar a ambos proyectos originales tanto en calidad técnica como en experiencia de usuario.

## 5. Arquitectura y tecnologías

Conserva Ionic, Angular, TypeScript, RxJS, Capacitor y PokéAPI como tecnologías principales.

Evalúa la migración progresiva de NgModules hacia componentes standalone de Angular, tomando como referencia la arquitectura del segundo repositorio.

La migración solo debe realizarse cuando resulte compatible con las dependencias y no comprometa funcionalidades existentes.

Implementa:

- Componentes standalone cuando corresponda.
- Lazy loading para páginas.
- Servicios reutilizables con inyección de dependencias.
- Interfaces TypeScript estrictamente tipadas.
- Separación entre respuestas de la API y modelos internos.
- Manejo adecuado de operaciones asíncronas mediante RxJS o async/await.
- Uso coherente de firstValueFrom cuando sea necesario.
- Configuración centralizada de HttpClient.
- Variables de entorno para todas las fuentes de datos.
- Evitar métodos obsoletos, código duplicado y uso injustificado de any.
- Componentes pequeños, reutilizables y mantenibles.

Organiza el proyecto en carpetas para componentes, páginas, servicios, modelos, utilidades, traducciones y estilos.

No actualices dependencias indiscriminadamente. Verifica sus versiones y compatibilidad antes de realizar cambios.

## 6. Navegación principal

Mantén la plantilla tabs de Ionic con exactamente tres pestañas principales, cada una con su propio icono:

1. Pokédex.
2. Equipos.
3. Trivia.

Las funcionalidades secundarias deben integrarse mediante segmentos, modales o rutas internas.

No agregues pestañas principales adicionales que comprometan los requisitos académicos.

## 7. Módulo Pokédex

Conserva todas las funcionalidades existentes del proyecto principal e incorpora las ventajas del proyecto secundario.

### Exploración de Pokémon

- Pokémon de todas las generaciones disponibles y soportadas por PokéAPI.
- Organización por generaciones.
- Buscador por nombre y número de Pokédex.
- Filtros por generación y tipo.
- Filtros combinables.
- Cuadrícula adaptable a diferentes tamaños de pantalla.
- Carga progresiva mediante ion-infinite-scroll.
- Imágenes oficiales de alta calidad.
- Número, nombre y tipos visibles en cada tarjeta.
- Colores asociados a cada tipo elemental.
- Ordenamiento por número y nombre.
- Indicadores de carga y estados vacíos.
- Botones para reintentar cuando falle una petición.

### Ficha detallada de Pokémon

Crea una ficha completa, visualmente atractiva y organizada por secciones.

Debe mostrar:

- Nombre y número de Pokédex.
- Imagen oficial normal y shiny.
- Tipos elementales.
- Altura y peso.
- Habilidades normales y ocultas.
- Estadísticas base con barras de progreso.
- Suma total de estadísticas base.
- Generación.
- Descripción oficial disponible en el idioma seleccionado.
- Debilidades, resistencias e inmunidades.
- Cadena evolutiva.
- Formas alternativas disponibles.
- Movimientos que puede aprender.
- Botón para agregarlo directamente a uno de los equipos existentes.

Calcula correctamente las efectividades para Pokémon de uno o dos tipos, incluyendo multiplicadores de ×4, ×2, ×1, ×0.5, ×0.25 y ×0.

Diferencia las debilidades derivadas de los tipos de aquellas que podrían cambiar por habilidades u otras mecánicas.

Evita bloquear toda la ficha mientras se cargan datos secundarios.

## 8. Explorador de tipos

Incorpora una sección inspirada en la pestaña Tipos del repositorio secundario.

Intégrala dentro de la pestaña Pokédex mediante ion-segment, sin eliminar ninguna de las tres pestañas principales.

Debe incluir:

- Los 18 tipos elementales estándar.
- Iconos y colores diferenciados por tipo.
- Fortalezas ofensivas.
- Debilidades ofensivas.
- Resistencias defensivas.
- Debilidades defensivas.
- Inmunidades.
- Listado de Pokémon pertenecientes al tipo seleccionado.
- Acceso a sus fichas detalladas.
- Tabla de efectividades.
- Comparación de combinaciones de dos tipos.

Utiliza un único servicio de tipos compartido entre la Pokédex, el constructor de equipos y la trivia.

Evita implementar la misma lógica de efectividades en distintos componentes.

## 9. Constructor de equipos competitivos

Este módulo debe conservar y ampliar el sistema avanzado del repositorio principal.

### Administración de equipos

- Creación de múltiples equipos.
- Nombres personalizados.
- Edición de equipos.
- Duplicación de equipos.
- Eliminación con confirmación.
- Hasta seis Pokémon por equipo.
- Contador de integrantes.
- Barra de progreso de ocupación.
- Reordenamiento mediante ion-reorder.
- Guardado automático y persistente.
- Acceso directo a la edición de cada integrante.

### Editor competitivo individual

Permite configurar:

- Pokémon y forma seleccionada.
- Apodo.
- Nivel entre 1 y 100.
- Género cuando corresponda.
- Habilidad válida.
- Objeto equipado.
- Naturaleza.
- Hasta cuatro movimientos válidos.
- EVs individuales entre 0 y 252.
- Máximo de 510 EVs totales.
- IVs entre 0 y 31.
- Configuración shiny.
- Tipo teracristal, cuando corresponda al formato seleccionado.

Implementa validaciones en tiempo real y muestra mensajes claros cuando se introduzcan valores incorrectos.

Calcula las estadísticas finales considerando nivel, estadísticas base, naturaleza, EVs e IVs.

Contempla excepciones como los Pokémon cuya estadística de PS es especial.

### Análisis competitivo del equipo

Desarrolla una sección de análisis que muestre:

- Debilidades compartidas.
- Resistencias.
- Inmunidades.
- Cobertura ofensiva de los movimientos.
- Cantidad de integrantes débiles frente a cada tipo.
- Tipos sin cobertura defensiva.
- Distribución de atacantes físicos y especiales.
- Distribución aproximada de roles.
- Estadísticas generales del equipo.
- Advertencias sobre debilidades acumuladas.
- Recomendaciones orientativas para mejorar el equilibrio.

No presentes las recomendaciones heurísticas como una garantía de rendimiento competitivo.

### Integración con Pokémon Showdown

Conserva el sistema de exportación existente y amplíalo con:

- Exportación de equipos en formato Showdown.
- Nombres de Pokémon, habilidades, objetos y movimientos en inglés para garantizar compatibilidad.
- Botón para copiar al portapapeles.
- Vista traducida al español.
- Importación de equipos desde texto Showdown.
- Validación de datos importados.
- Manejo de errores de formato.
- Confirmación antes de sobrescribir un equipo.

El formato exportado debe poder importarse correctamente en Pokémon Showdown. Distingue la compatibilidad del formato de la legalidad del equipo dentro de una modalidad competitiva específica.

## 10. Trivia y sistema de recompensas

Conserva la trivia original del repositorio principal como una característica diferenciadora.

### Sistema de juego

- Rondas de diez preguntas.
- Tres niveles de dificultad.
- Ruleta animada para seleccionar categorías.
- Preguntas generadas mediante datos reales de PokéAPI.
- Respuestas múltiples sin opciones duplicadas.
- Indicador de progreso.
- Puntaje actual.
- Resultados finales.
- Retroalimentación después de responder.

### Categorías de preguntas

- Identificar Pokémon mediante siluetas.
- Tipos elementales.
- Generaciones.
- Evoluciones.
- Habilidades.
- Debilidades y resistencias.
- Estadísticas base.
- Identificación de Pokémon mediante pistas.

Adapta las categorías a la dificultad seleccionada y verifica que cada pregunta tenga una respuesta correcta inequívoca.

### Progresión y recompensas

- Conserva las fichas shiny existentes.
- Mantén la recompensa original por completar correctamente las diez preguntas.
- Historial de partidas.
- Récord personal.
- Estadísticas de aciertos.
- Registro de progreso por dificultad.
- Balance de fichas disponibles.
- Confirmación antes de utilizar una ficha.
- Prevención de recompensas duplicadas y saldos negativos.

Las fichas deben permitir desbloquear o activar versiones shiny dentro del sistema de equipos, respetando las reglas originales del proyecto.

## 11. Persistencia de datos

Adapta el almacenamiento de Capacitor Preferences utilizado en el segundo repositorio para mejorar la integración con Android.

Centraliza el almacenamiento mediante un servicio reutilizable.

Debe almacenar:

- Equipos y sus integrantes.
- Configuraciones competitivas.
- Idioma seleccionado.
- Tema visual.
- Fichas shiny.
- Historial de trivia.
- Récords y preferencias.

Implementa una migración segura de los datos existentes en localStorage hacia Capacitor Preferences.

No pierdas ni sobrescribas información existente durante la migración.

Incluye versionado del esquema almacenado, validación de datos y recuperación ante información corrupta.

Garantiza el funcionamiento tanto en Android como en la versión web.

No utilices Preferences como almacenamiento masivo de toda la Pokédex. Utiliza una estrategia de caché apropiada para los datos de mayor volumen.

## 12. Diseño UI/UX

Rediseña la aplicación con una estética moderna inspirada en Pokémon, manteniendo una identidad visual original.

El diseño debe combinar la riqueza funcional del proyecto principal con la presentación clara y organizada del segundo.

Implementa:

- Diseño mobile-first.
- Modo claro y oscuro.
- Paleta de colores coherente.
- Colores e iconos por tipo Pokémon.
- Tarjetas modernas.
- Bordes redondeados.
- Sombras discretas.
- Barras de estadísticas visuales.
- Animaciones suaves.
- Transiciones entre pantallas.
- Skeleton loaders.
- Botones claramente identificables.
- Modales bien organizados.
- Navegación intuitiva.
- Tipografía legible.
- Contraste accesible.
- Diseño adaptable a teléfonos, tablets y escritorio.
- Compatibilidad con áreas seguras de Android.
- Estados de carga, error y contenido vacío visualmente consistentes.

No sobrecargues las pantallas con información. Utiliza una jerarquía visual clara y secciones expandibles cuando sea conveniente.

Prioriza la facilidad de uso sobre las animaciones excesivas.

## 13. Internacionalización

Conserva y mejora el sistema bilingüe del repositorio principal.

Toda la interfaz debe poder utilizarse en español e inglés.

Traduce:

- Menús y botones.
- Tipos.
- Habilidades.
- Movimientos.
- Naturalezas.
- Objetos.
- Descripciones.
- Mensajes de error.
- Preguntas de trivia.
- Estadísticas.
- Configuraciones y recomendaciones.

Mantén los identificadores originales de PokéAPI separados de los textos traducidos.

Utiliza los nombres oficiales disponibles y establece mecanismos de fallback cuando falte una traducción.

El cambio de idioma debe aplicarse inmediatamente y conservarse al cerrar la aplicación.

## 14. Rendimiento y consumo de PokéAPI

Optimiza el consumo de la API para reducir tiempos de espera y solicitudes innecesarias.

Implementa:

- Caché de respuestas.
- Reutilización de datos previamente cargados.
- Paginación.
- Scroll infinito.
- Debounce en búsquedas.
- Cancelación de peticiones obsoletas cuando corresponda.
- Control de solicitudes simultáneas.
- Prevención de solicitudes duplicadas.
- Carga diferida de imágenes.
- Imágenes alternativas cuando falle un recurso.
- Carga bajo demanda de movimientos y evoluciones.
- Manejo de errores HTTP y problemas de conexión.
- Reintentos controlados.
- Liberación adecuada de suscripciones.
- Uso limitado y razonable de la memoria.

Evita solicitar todos los detalles de todos los Pokémon simultáneamente.

Centraliza el acceso a PokéAPI mediante servicios bien definidos y reutilizables.

No inventes información cuando un dato no se encuentre disponible.

## 15. Pruebas y calidad del software

Toma como referencia la presencia de Playwright en el segundo repositorio.

Implementa o amplía pruebas unitarias, de integración y end-to-end para verificar:

- Navegación entre las tres pestañas.
- Carga de la Pokédex.
- Búsquedas y filtros.
- Apertura de detalles.
- Exploración de tipos.
- Cálculo de efectividades.
- Creación y eliminación de equipos.
- Límite de seis Pokémon.
- Validaciones de EVs e IVs.
- Cálculo de estadísticas finales.
- Persistencia de equipos.
- Migración desde localStorage.
- Exportación e importación Showdown.
- Funcionamiento de la trivia.
- Entrega y consumo de fichas shiny.
- Cambio de idioma.
- Recuperación ante fallos de conexión.

Utiliza respuestas simuladas de PokéAPI cuando resulte necesario para obtener pruebas reproducibles.

Ejecuta los comandos de compilación, lint y pruebas definidos en package.json.

Como mínimo, verifica:

- npm ci
- npm run build
- ionic serve
- npx cap sync android

Comprueba la compilación Android si el entorno cuenta con las herramientas necesarias.

No declares que una prueba fue superada si no se ejecutó realmente.

Corrige los errores identificados antes de considerar finalizado el proyecto.

## 16. Requisitos académicos obligatorios

El resultado debe cumplir íntegramente con los requisitos del proyecto final de Programación VI:

- Plantilla tabs de Ionic.
- Tres pestañas funcionales, renombradas y con iconos propios.
- Consumo de datos JSON.
- PokéAPI como fuente principal.
- Servicio por fuente de datos.
- Servicios con providedIn: 'root'.
- Inyección de servicios mediante constructor.
- Carga inicial de datos mediante ngOnInit.
- URLs definidas en environment.ts y environment.prod.ts.
- Al menos cinco componentes Ionic diferentes, sin contar ion-header, ion-toolbar, ion-content e ion-tabs.
- Componentes integrados correctamente con datos, bindings y eventos.
- Indicadores de carga.
- Mensajes de error.
- Repositorio accesible.
- Código organizado.
- Trabajo original y explicable.
- Compilación correcta.
- README.md completo.
- IA.md actualizado.
- Commits progresivos con mensajes descriptivos.

Utiliza la sintaxis de control de flujo compatible con la versión de Angular instalada, documentando su equivalencia con las directivas tradicionales cuando sea necesario.

El código debe poder ser comprendido y explicado por un estudiante de Ingeniería Informática.

No introduzcas complejidad arquitectónica innecesaria.

## 17. Documentación

Actualiza README.md incluyendo:

- Nombre y descripción del proyecto.
- Autoría real.
- Créditos de los proyectos de referencia.
- Funcionalidades.
- Tecnologías utilizadas y versiones verificadas.
- Fuente de datos.
- Endpoints utilizados.
- Arquitectura y estructura de carpetas.
- Instrucciones de instalación.
- Ejecución en navegador.
- Compilación de producción.
- Generación del APK.
- Ejecución de pruebas.
- Capturas reales de las pantallas.
- Explicación de las mejoras incorporadas.

Actualiza IA.md incluyendo:

- Herramientas de inteligencia artificial utilizadas.
- Este prompt.
- Prompts adicionales relevantes.
- Partes del código generadas o modificadas mediante IA.
- Cambios y correcciones realizados posteriormente.
- Referencias al segundo repositorio.
- Resultados reales de validaciones y pruebas.

Genera documentación adicional en docs/ cuando sea útil, incluyendo una matriz comparativa, descripción de arquitectura y registro de mejoras.

No inventes capturas, pruebas ni intervenciones humanas que no hayan ocurrido.

## 18. Control de versiones y seguridad del repositorio

Trabaja exclusivamente sobre el repositorio principal.

Antes de modificar archivos:

- Comprueba el estado de Git.
- Conserva los cambios existentes del usuario.
- Crea una rama denominada feature/pokedex-ultimate.
- Mantén intacta la rama main.
- Evita comandos destructivos.
- Realiza commits descriptivos por cada fase completada, si tienes autorización.
- No publiques credenciales ni información sensible.
- No realices push forzado.
- No fusiones automáticamente los cambios a main.

Al finalizar, deja los cambios preparados para revisión.

## 19. Orden de implementación

Realiza el desarrollo progresivamente en las siguientes fases:

**Fase 1:**
Auditoría de ambos repositorios y comprobación de compilación inicial.

**Fase 2:**
Reorganización de arquitectura y componentes compartidos.

**Fase 3:**
Optimización de servicios, consumo de PokéAPI y caché.

**Fase 4:**
Mejora de la Pokédex y explorador de tipos.

**Fase 5:**
Ampliación del constructor competitivo y análisis de equipos.

**Fase 6:**
Importación y exportación Showdown.

**Fase 7:**
Migración segura de persistencia.

**Fase 8:**
Mejoras en trivia y recompensas.

**Fase 9:**
Rediseño visual e internacionalización.

**Fase 10:**
Pruebas, correcciones, compilación y documentación.

Verifica que la aplicación continúe funcionando al finalizar cada fase.

Si alguna mejora adicional compromete la estabilidad, prioriza las funcionalidades existentes y los requisitos académicos.

## 20. Resultado final esperado

Entrega una aplicación completa y funcional, no solamente una propuesta o fragmentos de código.

El resultado debe incluir:

- Código integrado y organizado.
- Aplicación funcional en navegador.
- Compatibilidad con Android.
- Funcionalidades originales conservadas.
- Mejoras técnicas adaptadas del segundo repositorio.
- Diseño visual coherente y original.
- Pruebas automatizadas.
- Documentación completa.
- Compilación verificada.
- Registro de cambios.
- Lista de archivos creados, modificados y eliminados.
- Comparación entre el proyecto original y el resultado final.
- Limitaciones pendientes, si existen.

No te limites a explicar cómo realizar el proyecto. Implementa efectivamente las mejoras en el repositorio principal.

No dejes botones decorativos sin funcionalidad, datos ficticios, funciones incompletas o código de relleno.

El objetivo final es crear una Pokédex que combine la profundidad competitiva y el sistema de juego del primer proyecto con la organización técnica, persistencia, exploración de tipos y buenas prácticas del segundo, obteniendo una aplicación que sea superior a ambos sin perder su identidad original.

de ser posible que tenga commits progresivos y descriptivos.
