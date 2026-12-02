# POKÉDEX ULTIMATE 2.0 — EXPANSIÓN DEFINITIVA, BATTLE LAB Y PLATAFORMA COMPETITIVA

## 1. Rol y contexto

Actúa como un equipo de desarrollo de software senior compuesto por especialistas en:

- Ionic y Angular.
- TypeScript y RxJS.
- Capacitor y Android.
- Arquitectura de software.
- Desarrollo frontend y backend.
- Diseño UI/UX.
- Optimización de aplicaciones móviles.
- Bases de datos y almacenamiento local.
- Sistemas multijugador.
- Simulación de videojuegos.
- Mecánicas competitivas de Pokémon.
- Testing, seguridad y DevOps.

Esta solicitud es la continuación directa del desarrollo de Pokédex Ultimate, realizado anteriormente mediante la integración y evolución de dos proyectos de Pokédex.

El proyecto actual ya cuenta con un catálogo Pokémon, explorador de tipos, constructor competitivo de equipos, importación y exportación Showdown, trivia, recompensas shiny, internacionalización, almacenamiento mediante Capacitor Preferences y pruebas automatizadas.

No debes comenzar desde cero.

Tu objetivo es evolucionar el proyecto existente hasta convertirlo en una plataforma integral de entrenamiento, análisis y simulación competitiva Pokémon, manteniendo todas sus funcionalidades actuales y corrigiendo sus limitaciones.

## 2. Repositorios

**Repositorio principal que debes modificar:**

https://github.com/mattt77/Prueba

**Proyecto original:**

https://github.com/mattt77/Tp_Programaci-nVI

**Repositorio secundario utilizado como referencia en la primera versión:**

https://github.com/Vbenitez1/Pokedex

Los dos últimos repositorios son únicamente referencias históricas y técnicas.

Trabaja exclusivamente sobre el repositorio principal.

Lee también:

- README.md.
- IA.md.
- docs/auditoria.md.
- docs/cambios.md.
- docs/archivos.md.
- docs/prompt-pokedex-ultimate.md.

Comprende todas las decisiones tomadas durante la primera expansión antes de modificar el proyecto.

## 3. Objetivo general

Desarrollar Pokédex Ultimate 2.0, una aplicación que reúna las mejores características de:

- Una Pokédex completa.
- Pokémon Showdown.
- Una calculadora de daño competitivo.
- Un constructor y analizador de equipos.
- Una enciclopedia competitiva.
- Una plataforma de entrenamiento y simulación de batallas.
- Un sistema de progresión, logros y entretenimiento.

La aplicación debe ofrecer funcionalidades reales, no demostraciones ficticias.

Debe funcionar correctamente en navegadores web y dispositivos Android.

La versión local debe ofrecer tantas funcionalidades offline como sea técnicamente posible.

## 4. Reglas fundamentales

- No eliminar funcionalidades existentes.
- No perder equipos, configuraciones ni fichas shiny guardadas.
- No sustituir código funcional sin una justificación técnica.
- No duplicar servicios o lógica de negocio.
- No utilizar datos ficticios en producción.
- No crear botones sin funcionalidad.
- No simular resultados de pruebas.
- No declarar funcionalidades como terminadas si están incompletas.
- No copiar código de terceros sin respetar sus licencias.
- No introducir dependencias innecesarias.
- No inventar mecánicas Pokémon.
- No presentar estimaciones competitivas como resultados garantizados.
- No realizar cambios destructivos sobre Git.
- No sacrificar estabilidad por cantidad de funcionalidades.

Ya no existe una restricción de exactamente tres pestañas para esta nueva versión.

Sin embargo, conserva una navegación clara, adaptable y fácil de utilizar.

Mantén la versión académica original disponible mediante su rama o etiqueta correspondiente.

## 5. Auditoría inicial obligatoria

Antes de implementar nuevas funcionalidades:

1. Inspecciona completamente el repositorio actual.
2. Comprueba el estado de Git.
3. Identifica dependencias y versiones instaladas.
4. Revisa los servicios, modelos, componentes y páginas.
5. Ejecuta las pruebas existentes.
6. Comprueba el build inicial.
7. Revisa los problemas de rendimiento.
8. Identifica posibles errores de memoria.
9. Evalúa la arquitectura existente.
10. Identifica funcionalidades incompletas.
11. Comprueba el funcionamiento real de PokéAPI.
12. Evalúa la compatibilidad de las librerías competitivas y de simulación.
13. Establece métricas de rendimiento iniciales.
14. Documenta los riesgos y limitaciones detectados.

Crea el archivo docs/auditoria-v2.md.

Debe incluir una matriz con problemas, soluciones propuestas, prioridad, impacto, dependencias y criterios de aceptación.

## 6. Correcciones obligatorias de la versión actual

Implementa todas las mejoras identificadas en la auditoría anterior.

### 6.1 Configuración de entornos

Revisa:

- environment.ts.
- environment.prod.ts.
- environment.development.ts.
- environment.ci.ts.
- angular.json.

Comprueba que el modo de producción y desarrollo se configuren correctamente.

No cambies valores sin revisar los reemplazos de archivos utilizados por Angular.

Centraliza todas las URLs y configuraciones externas.

### 6.2 Validaciones centralizadas

Refuerza EquipoService y los demás servicios de dominio.

Las validaciones no deben depender exclusivamente de los formularios.

Comprueba:

- Límite de seis Pokémon.
- Nivel válido.
- EVs individuales y totales.
- IVs.
- Naturalezas.
- Géneros.
- Movimientos.
- Habilidades.
- Objetos.
- Formas alternativas.
- Tipos tera.
- Identificadores.
- Saldo de fichas shiny.
- Integridad de los datos importados.

Diferencia las validaciones generales de las restricciones de cada formato competitivo.

### 6.3 Compatibilidad Showdown

Amplía la compatibilidad de importación y exportación.

Contempla:

- Formas alternativas.
- Nombres especiales.
- Megaevoluciones.
- Pokémon regionales.
- Gigantamax.
- Dynamax Level.
- Happiness.
- Tipos tera especiales.
- Apodos.
- Objetos.
- Habilidades.
- EVs e IVs.
- Naturalezas.
- Movimientos con caracteres especiales.

Implementa un sistema robusto de alias e identificadores.

Admite importación de múltiples equipos y preserva los atributos compatibles.

Utiliza las herramientas oficiales o compatibles de Pokémon Showdown cuando sea viable, evitando mantener parsers incompletos innecesariamente.

### 6.4 Verificación real

Comprueba las funcionalidades utilizando PokéAPI real.

No dependas exclusivamente de fixtures de prueba.

Si el entorno impide acceder a PokéAPI, documenta exactamente cuáles verificaciones quedaron pendientes y proporciona instrucciones reproducibles.

Prueba Android en emulador y, si existe acceso a un dispositivo físico, también en dicho dispositivo.

### 6.5 Integración continua

Configura GitHub Actions para ejecutar automáticamente:

- Instalación reproducible de dependencias.
- Lint.
- Type checking.
- Pruebas unitarias.
- Pruebas de integración.
- Pruebas end-to-end.
- Build de producción.
- Verificación de dependencias vulnerables.
- Generación de artefactos cuando corresponda.

Configura una pipeline Android separada cuando resulte viable.

No almacenes claves privadas de firma dentro del repositorio.

## 7. Arquitectura general

Evalúa una migración progresiva hacia Angular standalone.

No realices una reescritura masiva si compromete funcionalidades.

Organiza la aplicación por dominios funcionales.

Estructura sugerida:

    src/app/
      core/
        api/
        storage/
        cache/
        config/
        errors/
        logging/
      shared/
        components/
        models/
        pipes/
        utils/
      features/
        pokedex/
        teams/
        battle-lab/
        competitive-tools/
        encyclopedia/
        trivia/
        trainer/
        achievements/
        settings/
      engines/
        battle/
        damage/
        validation/
        recommendation/
      workers/
      i18n/
      themes/

Adapta esta estructura a la arquitectura existente.

Implementa:

- Lazy loading.
- Servicios desacoplados.
- Interfaces estrictamente tipadas.
- Adaptadores para motores externos.
- Separación entre presentación, dominio y datos.
- Gestión coherente de estado.
- Manejo centralizado de errores.
- Reutilización de componentes.
- Migraciones de almacenamiento versionadas.
- Pruebas independientes de la interfaz.

No introduzcas abstracciones innecesarias.

## 8. Navegación y diseño general

Rediseña la navegación de la aplicación para soportar nuevos módulos.

Secciones funcionales:

1. Pokédex.
2. Equipos.
3. Battle Lab.
4. Herramientas competitivas.
5. Enciclopedia.
6. Trivia.
7. Perfil del entrenador.
8. Configuración.

En dispositivos móviles, utiliza preferentemente cinco accesos inferiores:

- Pokédex.
- Equipos.
- Battle Lab.
- Herramientas.
- Más.

Dentro de Más deben estar disponibles Enciclopedia, Trivia, Perfil, Logros, Historial y Configuración.

En tablets y escritorio, evalúa un menú lateral o navigation rail.

Implementa navegación adaptativa, rutas internas, accesos rápidos y conservación del estado de cada sección.

## 9. Pokédex avanzada

Conserva todas las funcionalidades actuales del catálogo.

### 9.1 Árbol evolutivo interactivo

Amplía el sistema de evoluciones para convertirlo en un árbol visual navegable.

Incluye:

- Pokémon base.
- Evoluciones intermedias.
- Evoluciones finales.
- Ramas alternativas.
- Imágenes oficiales.
- Niveles necesarios.
- Piedras evolutivas.
- Intercambios.
- Amistad.
- Género.
- Horario.
- Objetos.
- Condiciones especiales.
- Métodos evolutivos específicos.

Permite seleccionar cualquier Pokémon del árbol para abrir su ficha.

Contempla familias con múltiples ramificaciones, como Eevee.

Cuando una condición no esté disponible en la fuente de datos, muestra esa limitación en lugar de inventar información.

### 9.2 Explorador de formas especiales

Implementa una sección dedicada a:

- Formas regionales.
- Megaevoluciones.
- Formas Gigantamax.
- Formas alternativas.
- Formas dependientes de habilidades.
- Variaciones por género.
- Formas relacionadas con objetos.
- Formas de combate.
- Variantes shiny.

Permite comparar las diferencias entre una especie base y sus variantes.

Muestra cambios en:

- Tipos.
- Estadísticas.
- Habilidades.
- Altura y peso.
- Disponibilidad competitiva.
- Condiciones de transformación.

Diferencia las formas seleccionables directamente de aquellas que solo pueden activarse mediante mecánicas de combate.

No inventes nuevas formas que no estén respaldadas por los datos.

## 10. Constructor competitivo avanzado

Conserva todos los equipos existentes y amplía el editor.

Implementa:

- Plantillas de equipos.
- Duplicación.
- Reordenamiento.
- Importación múltiple.
- Exportación individual y múltiple.
- Búsqueda entre equipos.
- Etiquetas.
- Clasificación por formato.
- Historial de modificaciones.
- Notas personales.
- Estadísticas de composición.
- Vista compacta y detallada.
- Compartir mediante texto, archivos, imágenes y QR.

Permite definir un formato competitivo por equipo.

Ejemplos:

- Gen 9 OU.
- UU.
- Ubers.
- National Dex.
- Dobles.
- VGC.
- Combate personalizado.
- Otros formatos realmente soportados por el motor.

No asumas que todos los formatos comparten reglas o mecánicas.

Añade un selector de generación y formato con versiones de datos claramente identificadas.

### 10.1 Validación competitiva

Integra un validador basado en Pokémon Showdown o un motor equivalente comprobado.

Debe detectar:

- Especies prohibidas.
- Movimientos incompatibles.
- Habilidades no disponibles.
- Objetos prohibidos.
- Restricciones generacionales.
- Cláusulas de especies.
- Cláusulas de objetos cuando correspondan.
- Restricciones de nivel.
- Combinaciones ilegales.
- Formas no permitidas.
- Restricciones de teracristalización.
- Restricciones de mecánicas especiales.

Diferencia:

- Equipo estructuralmente válido.
- Equipo legal para el formato seleccionado.
- Equipo no legal.
- Equipo cuya legalidad no puede verificarse.

Ofrece una explicación comprensible de cada error y sugerencias de corrección.

### 10.2 Sets competitivos recomendados

Permite consultar y aplicar configuraciones recomendadas:

- Naturaleza.
- EVs.
- IVs.
- Habilidad.
- Objeto.
- Movimientos.
- Tipo tera.
- Rol competitivo.

Utiliza fuentes autorizadas, estadísticas públicas o configuraciones propias claramente identificadas.

Indica la generación, formato, procedencia y fecha de los datos cuando corresponda.

No presentes sets inventados como recomendaciones oficiales de Smogon.

Respeta los términos de uso y las licencias de los datos externos.

## 11. Recomendador inteligente de equipos

Desarrolla un motor de recomendaciones basado en reglas competitivas, estadísticas y datos verificables.

No debe requerir necesariamente una API externa de inteligencia artificial.

### 11.1 Análisis del equipo

Evalúa:

- Debilidades compartidas.
- Resistencias.
- Inmunidades.
- Cobertura ofensiva.
- Balance físico y especial.
- Velocidad.
- Roles.
- Recuperación.
- Control de hazards.
- Colocación de hazards.
- Pivoting.
- Prioridad.
- Control de velocidad.
- Sweepers.
- Wallbreakers.
- Muros defensivos.
- Soporte.
- Revenge killers.
- Sinergia entre habilidades.
- Sinergia entre objetos.
- Dependencia de condiciones climáticas.
- Dependencia de terrenos.
- Amenazas del formato seleccionado.

### 11.2 Recomendaciones de compañeros

Cuando el equipo tenga espacios disponibles, recomienda Pokémon que complementen a sus integrantes.

Cuando esté completo, permite evaluar sustituciones.

Cada recomendación debe incluir:

- Pokémon recomendado.
- Rol potencial.
- Debilidades que cubre.
- Resistencias aportadas.
- Cobertura ofensiva.
- Posibles incompatibilidades.
- Formato competitivo aplicable.
- Explicación de la recomendación.
- Configuración sugerida cuando existan datos suficientes.

Permite bloquear integrantes que el usuario no desea sustituir.

### 11.3 Puntuación del equipo

Implementa una puntuación explicable basada en diferentes dimensiones.

Por ejemplo:

- Cobertura ofensiva.
- Balance defensivo.
- Velocidad.
- Diversidad de roles.
- Sinergia.
- Utilidad.
- Legalidad competitiva.

Permite personalizar la importancia de cada dimensión.

Muestra cómo se obtuvo la puntuación.

No presentes una puntuación heurística como porcentaje real de victorias.

### 11.4 Comparación antes y después

Permite comparar un equipo original con una propuesta mejorada.

Muestra qué aspectos mejoraron y cuáles empeoraron.

El usuario debe decidir si aplica las recomendaciones.

No modifiques automáticamente los equipos originales sin autorización.

## 12. Detector de amenazas competitivas

Implementa una herramienta para identificar posibles amenazas frente a un equipo.

Analiza:

- Pokémon que pueden superar en velocidad a sus integrantes.
- Atacantes con cobertura supereficaz.
- Pokémon difíciles de derrotar.
- Amenazas físicas y especiales.
- Pokémon con movimientos de prioridad.
- Amenazas asociadas al formato seleccionado.
- Pokémon que podrían aprovechar debilidades compartidas.

Cuando existan datos suficientes, utiliza la calculadora de daño para fundamentar los resultados.

Distingue entre amenaza potencial y enfrentamiento realmente calculado.

Evita asumir configuraciones rivales desconocidas.

Permite seleccionar sets rivales representativos y modificar sus parámetros.

## 13. Calculadora de daño competitiva

Evalúa la integración de:

https://github.com/smogon/damage-calc

Paquete principal:

@smogon/calc

Utiliza un motor especializado y comprobado, en lugar de reproducir manualmente todas las fórmulas.

### 13.1 Configuración del atacante

- Pokémon.
- Forma.
- Nivel.
- Naturaleza.
- EVs.
- IVs.
- Habilidad.
- Objeto.
- Tipo tera.
- Estado alterado.
- Modificadores de estadísticas.
- Movimiento.

### 13.2 Configuración del defensor

- Pokémon.
- Forma.
- Nivel.
- Naturaleza.
- EVs.
- IVs.
- Habilidad.
- Objeto.
- Tipo tera.
- PS actuales.
- Estado alterado.
- Modificadores de estadísticas.

### 13.3 Condiciones de combate

- Generación.
- Clima.
- Terreno.
- Pantalla Luz.
- Reflejo.
- Velo Aurora.
- Golpe crítico.
- Trampa Rocas.
- Púas.
- Ayuda.
- Modificadores de campo.
- Efectos específicos soportados por el motor.

### 13.4 Resultados

Muestra:

- Daño mínimo.
- Daño máximo.
- Daño en puntos de salud.
- Porcentaje de PS.
- Distribución de posibles daños.
- Probabilidad de OHKO.
- Probabilidad de 2HKO y otros resultados disponibles.
- Efectos de recuperación y daño residual cuando corresponda.
- Información sobre STAB.
- Efectividad.
- Habilidades y objetos que modifican el resultado.

Permite cargar directamente miembros de equipos existentes.

Añade un botón para invertir atacante y defensor.

Permite comparar varios movimientos simultáneamente.

No implementes porcentajes aproximados cuando el motor pueda proporcionar resultados exactos para las condiciones seleccionadas.

## 14. Comparador de velocidad

Implementa una herramienta especializada en velocidad competitiva.

Considera:

- Estadística base.
- Nivel.
- Naturaleza.
- EVs e IVs.
- Pañuelo Elección.
- Paralización.
- Viento Afín.
- Espacio Raro.
- Habilidades relacionadas con velocidad.
- Clima y terreno.
- Modificadores de estadísticas.
- Prioridad de movimientos.
- Empates de velocidad.

Permite comparar Pokémon individuales o equipos completos.

Muestra una clasificación visual de velocidad.

Indica qué inversión de EVs sería necesaria para superar un objetivo bajo determinadas condiciones.

Distingue el orden por velocidad del orden de actuación basado en prioridad y otros efectos.

## 15. Calculadora y optimizador de EVs

Implementa una herramienta para distribuir EVs eficientemente.

Debe permitir:

- Distribución manual.
- Distribuciones predeterminadas.
- Maximización de ataque.
- Maximización de velocidad.
- Maximización de resistencia.
- Distribuciones defensivas.
- Optimización para objetivos específicos.
- Comparación de estadísticas resultantes.
- Detección de EVs desperdiciados.
- Cálculo de los EVs necesarios para superar un objetivo de velocidad.
- Evaluación de supervivencia frente a ataques concretos.

Respeta los límites legales de EVs de la generación y el formato correspondientes.

No afirmes que una distribución es universalmente óptima; debe depender del objetivo definido.

## 16. Comparador de objetos y naturalezas

Permite comparar varias configuraciones del mismo Pokémon.

Ejemplos:

- Vidasfera frente a Cinta Elegida.
- Restos frente a Botas Gruesas.
- Naturaleza Firme frente a Alegre.
- Naturaleza Modesta frente a Miedosa.

Muestra diferencias en:

- Estadísticas.
- Velocidad.
- Daño.
- Resistencia.
- Recuperación.
- Restricciones.
- Rol competitivo.

Aplica únicamente efectos respaldados por el motor y la generación seleccionados.

## 17. Generador de equipos aleatorios

Implementa diferentes modalidades:

- Equipo completamente aleatorio.
- Equipo equilibrado.
- Equipo monotype.
- Equipo basado en una generación.
- Equipo con restricciones de formato.
- Equipo centrado en un Pokémon específico.
- Equipo ofensivo.
- Equipo defensivo.
- Equipo climático.
- Equipo con roles definidos.

Evalúa utilizar @pkmn/randoms cuando resulte compatible.

Permite generar nuevos equipos y guardarlos dentro del constructor existente.

Valida cada equipo generado antes de utilizarlo en una batalla reglamentada.

Si una modalidad utiliza heurísticas propias, identifícala como tal.

## 18. Battle Lab — simulador completo de batallas

Esta es una de las funcionalidades principales de la expansión.

Desarrolla un módulo independiente denominado Battle Lab.

### 18.1 Motor de simulación

Investiga la integración de:

https://github.com/pkmn/ps

https://github.com/smogon/pokemon-showdown

Paquetes candidatos:

- @pkmn/sim.
- @pkmn/randoms.
- @pkmn/data.
- @pkmn/dex.

Comprueba qué versiones funcionan con Angular, TypeScript, Capacitor y Android WebView.

Evalúa:

- Tamaño del bundle.
- Compatibilidad con navegador.
- Dependencias de Node.js.
- Funcionamiento en Web Workers.
- Licencias.
- Formatos soportados.
- Estabilidad.
- Consumo de memoria.

Construye una prueba de concepto antes de integrar el motor definitivamente.

Si el motor puede funcionar localmente, prioriza esta alternativa para las batallas offline.

Si requiere backend, implementa un adaptador y documenta la arquitectura necesaria.

No sustituyas un motor completo por una simulación ficticia presentada como combate real.

### 18.2 Mecánicas de combate

Utiliza las reglas implementadas por el motor seleccionado.

Debe contemplar las mecánicas correspondientes a cada generación y formato:

- Sistema de turnos.
- Estadísticas reales.
- PS.
- PP.
- Precisión.
- Evasión.
- Prioridad.
- Velocidad.
- Golpes críticos.
- STAB.
- Efectividades.
- Habilidades.
- Objetos.
- Estados alterados.
- Modificadores de estadísticas.
- Cambios de Pokémon.
- Hazards.
- Clima.
- Terrenos.
- Recuperación.
- Retroceso.
- Movimientos de varios turnos.
- Protección.
- Inmunidades.
- Transformaciones.
- Megaevolución.
- Movimientos Z.
- Dynamax y Gigantamax.
- Teracristalización.

Habilita exclusivamente las mecánicas permitidas por el formato elegido.

### 18.3 Modalidad jugador contra CPU

Permite seleccionar un equipo guardado y enfrentarlo a un rival controlado por la computadora.

Incluye:

- Combates individuales.
- Combates dobles cuando estén soportados.
- Modalidades 1 contra 1.
- Modalidades 3 contra 3.
- Modalidades 6 contra 6.
- Selección de generación.
- Selección de formato.
- Selección de equipo rival.
- Equipos rivales aleatorios.
- Equipos rivales predeterminados.
- Dificultad configurable.

Las decisiones de la CPU deben respetar el estado real del combate.

### 18.4 Inteligencia artificial de combate

Implementa tres niveles de dificultad.

**Fácil:**

- Selección de acciones legales.
- Decisiones simples.
- Preferencia básica por movimientos efectivos.

**Normal:**

- Evaluación del daño esperado.
- Consideración de efectividades.
- Selección de cambios razonables.
- Uso de movimientos de recuperación y mejora.
- Consideración básica de velocidad y prioridad.

**Difícil:**

- Evaluación de amenazas.
- Selección estratégica de cambios.
- Análisis de daño.
- Gestión de hazards.
- Uso razonable de movimientos de soporte.
- Evaluación de respuestas rivales.
- Búsqueda limitada de posibles acciones futuras cuando resulte viable.

El bot difícil no debe obtener información privada del rival que un jugador normal no conocería.

Limita el tiempo de cálculo para mantener una experiencia fluida.

No bloquees el hilo principal durante la toma de decisiones.

### 18.5 Modalidad equipo contra equipo

Permite enfrentar dos equipos guardados.

Opciones:

- Usuario controla el primer equipo y CPU el segundo.
- Usuario controla el segundo equipo y CPU el primero.
- Usuario controla ambos equipos.
- CPU controla ambos equipos.

Los equipos deben clonarse para el combate.

Las batallas no deben modificar permanentemente el estado de los equipos originales.

### 18.6 Modalidad campo de entrenamiento

Crea un entorno configurable para practicar situaciones concretas.

Permite seleccionar:

- Atacante.
- Defensor.
- Equipos participantes.
- PS iniciales.
- PP.
- Estados alterados.
- Clima.
- Terreno.
- Hazards.
- Modificadores de estadísticas.
- Objetos.
- Habilidades.
- Turno inicial cuando resulte compatible.
- Configuraciones competitivas.

Permite reiniciar el escenario rápidamente y probar diferentes decisiones.

Incluye accesos directos a la calculadora de daño.

No modifiques arbitrariamente estados internos del motor si eso puede generar escenarios inconsistentes. Utiliza mecanismos de configuración compatibles y distingue los escenarios personalizados de los combates reglamentados.

### 18.7 Modalidad batallas aleatorias

Implementa combates con equipos generados automáticamente.

Permite:

- Seleccionar formato.
- Seleccionar generación.
- Generar equipos legales.
- Regenerar antes del combate.
- Guardar equipos interesantes.
- Utilizar semillas reproducibles cuando el motor lo permita.

### 18.8 Modalidad simulación automática

Permite enfrentar equipos controlados por CPU y ejecutar múltiples batallas.

Cantidad configurable:

- 1 batalla.
- 10 batallas.
- 25 batallas.
- 50 batallas.
- 100 batallas.
- Cantidad personalizada con límites razonables.

Muestra:

- Victorias.
- Derrotas.
- Empates.
- Porcentaje observado de victorias.
- Duración promedio.
- Turnos promedio.
- Daño infligido.
- Daño recibido.
- Rendimiento por integrante.
- Derrotas por Pokémon.
- Movimientos utilizados.
- Resultados por enfrentamiento.

Permite cancelar las simulaciones.

Utiliza Web Workers u otro aislamiento apropiado para evitar bloquear la interfaz.

Limita concurrencia, memoria y consumo de batería.

Identifica los resultados como estimaciones dependientes de los bots, reglas y escenarios utilizados, no como una predicción garantizada del rendimiento humano.

### 18.9 Modalidad multijugador online

Implementa un modo de combate contra otros usuarios mediante salas privadas.

Evalúa un backend compatible con la arquitectura existente.

Tecnologías candidatas:

- Node.js.
- TypeScript.
- WebSocket o Socket.IO.
- Motor Pokémon Showdown del lado del servidor.
- Almacenamiento persistente cuando sea necesario.

Funciones:

- Crear sala.
- Generar código de invitación.
- Unirse a sala.
- Seleccionar equipo.
- Validar equipos.
- Confirmar formato.
- Iniciar combate.
- Enviar acciones en tiempo real.
- Sincronizar estados.
- Reconectar después de una desconexión.
- Gestionar abandono.
- Finalizar combate.
- Guardar resultados.

El servidor debe ser la autoridad del estado de combate.

No confíes en datos de daño, resultados o acciones arbitrarias enviados por el cliente.

Implementa:

- Validación de acciones.
- Autorización por participante.
- Tokens de sesión seguros.
- Prevención de acciones fuera de turno.
- Límites de solicitudes.
- Prevención de mensajes duplicados.
- Gestión de desconexiones.
- Limpieza de salas inactivas.
- Protección de datos personales.
- Configuración de CORS.
- Comunicación cifrada en producción.

El modo multijugador debe permanecer separado del modo local.

No debe ser obligatorio iniciar sesión o conectarse a un servidor para utilizar la Pokédex, los equipos, la calculadora o las batallas offline.

Si no existe infraestructura de producción, entrega un servidor local funcional y documenta el procedimiento de despliegue. No inventes una URL de servidor operativo.

## 19. Interfaz de combate

Diseña una experiencia visual inspirada en los combates Pokémon, con identidad propia.

Elementos:

- Campo de batalla.
- Pokémon del jugador.
- Pokémon rival.
- Sprites normales y shiny.
- Barras de PS animadas.
- Nivel.
- Estados alterados.
- Indicador de turno.
- Integrantes disponibles.
- Pokémon derrotados.
- Clima.
- Terreno.
- Hazards.
- Registro de combate.
- Cuatro botones de movimientos.
- Nombre y tipo de movimiento.
- PP disponibles.
- Potencia y precisión cuando corresponda.
- Botón de cambio de Pokémon.
- Botón de rendición.
- Acciones especiales según el formato.
- Información contextual.

Añade animaciones para:

- Entrada al combate.
- Ataques.
- Daño.
- Recuperación.
- Cambios de Pokémon.
- Derrotas.
- Transformaciones.
- Estados.
- Victoria.
- Derrota.

Las animaciones deben reflejar los eventos reales producidos por el motor.

No utilices la animación como fuente de verdad del estado del combate.

Permite desactivar animaciones o reducir su intensidad.

En combates dobles, adapta la interfaz para seleccionar objetivos y gestionar dos Pokémon activos.

## 20. Historial y repeticiones de combate

Guarda:

- Fecha.
- Formato.
- Generación.
- Equipos.
- Resultado.
- Turnos.
- Duración.
- Acciones.
- Eventos.
- Versión del motor.
- Semilla cuando corresponda.
- Estadísticas del combate.

Implementa una pantalla de repetición que permita:

- Reproducir.
- Pausar.
- Avanzar turno.
- Retroceder mediante reconstrucción del estado o snapshots.
- Cambiar velocidad.
- Consultar registro.
- Compartir la repetición.
- Exportar los datos.

No garantices que una repetición pueda reproducirse con versiones futuras incompatibles del motor.

Conserva los eventos necesarios y registra la versión utilizada.

Implementa un límite configurable de almacenamiento.

## 21. Enciclopedia competitiva

Desarrolla un módulo dedicado a información competitiva.

### 21.1 Enciclopedia de movimientos

Incluye:

- Nombre.
- Tipo.
- Categoría física, especial o estado.
- Potencia.
- Precisión.
- PP.
- Prioridad.
- Efectos.
- Probabilidad de efectos secundarios.
- Objetivos.
- Generación.
- Pokémon compatibles.
- Métodos de aprendizaje cuando estén disponibles.
- Cambios históricos.

### 21.2 Enciclopedia de habilidades

Incluye:

- Nombre.
- Descripción.
- Efecto en combate.
- Generación.
- Pokémon que pueden poseerla.
- Disponibilidad como habilidad oculta.
- Interacciones respaldadas por las fuentes de datos.

### 21.3 Enciclopedia de objetos

Incluye:

- Nombre.
- Imagen cuando esté disponible.
- Categoría.
- Descripción.
- Efectos.
- Usos competitivos.
- Restricciones.
- Compatibilidad generacional.

### 21.4 Enciclopedia de formatos

Incluye:

- Nombre del formato.
- Generación.
- Tipo de combate.
- Reglas.
- Cláusulas.
- Restricciones.
- Mecánicas permitidas.
- Versión o fecha de referencia.
- Fuente.

### 21.5 Integración entre módulos

Permite abrir la información de un movimiento, habilidad u objeto desde:

- Ficha Pokémon.
- Editor competitivo.
- Calculadora de daño.
- Battle Lab.
- Recomendaciones.
- Análisis de equipos.

Implementa un sistema de referencias cruzadas sin duplicar páginas ni lógica.

## 22. Experiencia de usuario

Implementa todas las siguientes mejoras.

### 22.1 Bienvenida

Crea una pantalla inicial animada, ligera y profesional.

No retrases innecesariamente el inicio de la aplicación.

Permite omitir la animación.

### 22.2 Tutorial interactivo

Diseña un recorrido inicial que explique:

- Cómo utilizar la Pokédex.
- Cómo crear equipos.
- Cómo editar estadísticas.
- Cómo analizar debilidades.
- Cómo utilizar la calculadora.
- Cómo iniciar una batalla.
- Cómo ganar fichas shiny.
- Cómo utilizar el modo offline.

Permite volver a consultar el tutorial desde Configuración.

### 22.3 Buscador global

Permite buscar desde cualquier sección:

- Pokémon.
- Equipos.
- Movimientos.
- Objetos.
- Habilidades.
- Tipos.
- Herramientas.
- Formatos.

Agrupa los resultados por categoría.

Utiliza debounce, cancelación de búsquedas obsoletas e índices locales cuando corresponda.

### 22.4 Historial de consultas

Guarda los Pokémon y recursos consultados recientemente.

Permite:

- Consultar historial.
- Reabrir elementos.
- Eliminar elementos individuales.
- Limpiar historial.
- Desactivar el historial.

### 22.5 Gestos y respuesta háptica

Evalúa Capacitor Haptics.

Añade vibraciones opcionales para:

- Confirmaciones.
- Acciones de combate.
- Respuestas de trivia.
- Recompensas.
- Errores.
- Interacciones importantes.

Evita vibraciones excesivas.

Conserva compatibilidad con dispositivos que no soporten la función.

### 22.6 Personalización visual

Incluye:

- Tema claro.
- Tema oscuro.
- Tema del sistema.
- Colores de acento configurables.
- Preferencia de tamaño de texto.
- Animaciones reducidas.
- Diseño compacto o cómodo cuando corresponda.

Garantiza contraste y legibilidad.

### 22.7 Perfil del entrenador

Implementa un perfil local con:

- Nombre de entrenador.
- Avatar configurable.
- Fecha de creación.
- Pokémon favorito.
- Equipos creados.
- Combates disputados.
- Victorias y derrotas.
- Récords de trivia.
- Fichas shiny.
- Medallas.
- Estadísticas de progreso.

No exijas información personal innecesaria.

### 22.8 Logros y medallas

Diseña un sistema basado en eventos reales.

Ejemplos:

- Crear el primer equipo.
- Completar un equipo de seis Pokémon.
- Completar una trivia perfecta.
- Obtener la primera ficha shiny.
- Ganar el primer combate.
- Ganar diez combates.
- Probar diferentes formatos.
- Utilizar la calculadora de daño.
- Completar un desafío de entrenamiento.

Evita logros duplicados.

Permite consultar requisitos y progreso.

### 22.9 Música y efectos sonoros

Añade sonidos opcionales para:

- Interacciones.
- Trivia.
- Combate.
- Victoria.
- Derrota.
- Recompensas.

Utiliza exclusivamente recursos propios o con permisos y licencias adecuados.

No incorpores música protegida de los juegos oficiales sin autorización.

Incluye:

- Volumen general.
- Volumen de música.
- Volumen de efectos.
- Silencio.
- Desactivación completa.

Suspende el audio cuando corresponda al pasar la aplicación a segundo plano.

### 22.10 Accesos rápidos

Permite configurar accesos a las herramientas más utilizadas.

Por ejemplo:

- Último equipo.
- Último combate.
- Calculadora de daño.
- Pokémon reciente.
- Trivia.
- Entrenamiento.

### 22.11 Exportación visual de equipos

Genera una imagen compartible que incluya:

- Nombre del equipo.
- Integrantes.
- Imágenes.
- Tipos.
- Formato.
- Configuraciones relevantes.
- Identidad visual de la aplicación.

Permite guardar y compartir la imagen.

Contempla limitaciones de CORS y carga de imágenes externas.

### 22.12 Compartir mediante QR

Implementa exportación e importación mediante QR para equipos cuando el tamaño de los datos lo permita.

Valida todos los datos importados.

Si la información supera la capacidad razonable del código QR, ofrece exportación mediante archivo o texto.

No publiques equipos en servicios externos sin autorización.

### 22.13 Estadísticas personales de uso

Registra estadísticas locales como:

- Pokémon consultados.
- Equipos creados.
- Combates disputados.
- Herramientas utilizadas.
- Tiempo de uso por módulo cuando pueda medirse razonablemente.
- Progreso de trivia.

Permite desactivar y eliminar estas estadísticas.

No implementes seguimiento externo por defecto.

### 22.14 Centro de configuración

Centraliza:

- Idioma.
- Apariencia.
- Sonidos.
- Vibraciones.
- Animaciones.
- Preferencias competitivas.
- Caché.
- Descargas offline.
- Almacenamiento.
- Copias de seguridad.
- Privacidad.
- Información de la aplicación.
- Versiones y créditos.

## 23. Rendimiento y optimización

El rendimiento debe ser una prioridad transversal.

Establece mediciones iniciales y finales sobre:

- Tiempo de arranque.
- Tiempo de carga del catálogo.
- Tiempo de apertura de fichas.
- Cantidad de solicitudes HTTP.
- Tamaño de bundles.
- Consumo de memoria.
- Fluidez del scroll.
- Tiempo de cálculo competitivo.
- Tiempo de simulación.
- Rendimiento en Android.

No inventes resultados de benchmarks.

### 23.1 Caché persistente

Implementa almacenamiento de respuestas mediante IndexedDB o una alternativa compatible y justificada.

La arquitectura de caché debe incluir:

- Identificadores normalizados.
- Versiones.
- Fecha de actualización.
- Política de expiración.
- Límites de tamaño.
- Eliminación de entradas antiguas.
- Recuperación ante corrupción.
- Invalidación.
- Actualización controlada.

Evalúa estrategias cache-first y stale-while-revalidate según el tipo de recurso.

Evita almacenar datos personales sensibles en una caché pública.

### 23.2 Carga diferida

Aplica lazy loading a:

- Páginas.
- Componentes pesados.
- Motores de simulación.
- Calculadora de daño.
- Enciclopedia competitiva.
- Recursos visuales.
- Datos generacionales.

No cargues todo el motor de Pokémon Showdown al iniciar la Pokédex.

Carga el motor únicamente cuando el usuario acceda al Battle Lab o una herramienta que realmente lo necesite.

### 23.3 Virtualización de listas

Implementa virtualización cuando existan listas de gran tamaño.

Evalúa Angular CDK Virtual Scroll u otra solución compatible.

No utilices componentes obsoletos de Ionic.

Mantén un scroll fluido en:

- Catálogo Pokémon.
- Enciclopedia de movimientos.
- Objetos.
- Habilidades.
- Historial.
- Listas extensas.

### 23.4 Optimización HTTP

Implementa:

- Deduplicación de peticiones.
- Caché en memoria acotada.
- Caché persistente.
- Cancelación.
- Límites de concurrencia.
- Reintentos controlados.
- Backoff cuando corresponda.
- Timeout.
- Agrupación de operaciones.
- Gestión de errores.
- Liberación de suscripciones.
- Evitar consultas redundantes.

Respeta el uso razonable de las fuentes externas.

### 23.5 Web Workers

Utiliza procesamiento aislado para tareas intensivas:

- Simulaciones masivas.
- Evaluación de equipos.
- Recomendaciones competitivas.
- Búsquedas complejas.
- Cálculos de daño múltiples.
- Procesamiento de grandes índices.

Implementa cancelación, progreso, manejo de errores y cierre de workers.

No asumas que todos los paquetes pueden ejecutarse en un worker sin verificarlo.

### 23.6 Optimización de imágenes y animaciones

Implementa:

- Lazy loading.
- Tamaños adecuados.
- Placeholders.
- Reutilización de imágenes.
- Caché controlada.
- Formatos eficientes cuando corresponda.
- Reducción de animaciones costosas.
- Prevención de cambios bruscos de diseño.

Evita descargar sprites gigantes o innecesarios para tarjetas pequeñas.

### 23.7 Optimización de memoria y batería

Controla:

- Cachés.
- Suscripciones.
- Workers.
- Temporizadores.
- Reproducción de audio.
- Procesos de combate.
- Simulaciones automáticas.
- Recursos al cambiar de pantalla.
- Ciclo de vida de Capacitor.

Detén procesos innecesarios cuando la aplicación pase a segundo plano.

No prometas que Android permitirá mantener simulaciones largas mientras la aplicación esté suspendida.

## 24. Modo offline avanzado

Desarrolla un centro de descargas y disponibilidad offline.

Permite descargar:

- Datos de generaciones seleccionadas.
- Información básica Pokémon.
- Tipos.
- Movimientos.
- Habilidades.
- Objetos.
- Árboles evolutivos.
- Recursos visuales seleccionados.
- Datos competitivos compatibles.
- Recursos necesarios para motores locales.

Muestra:

- Tamaño estimado.
- Espacio ocupado.
- Estado de descarga.
- Progreso.
- Fecha de actualización.
- Recursos disponibles.
- Recursos pendientes.

Permite pausar, cancelar y eliminar descargas.

No descargues toda la base de datos automáticamente sin informar al usuario.

Diferencia:

- Disponible offline.
- Disponible mediante caché.
- Requiere descarga.
- Requiere conexión.

Las siguientes funcionalidades deben operar offline cuando sus datos necesarios estén disponibles:

- Equipos guardados.
- Editor competitivo.
- Pokédex descargada.
- Enciclopedia descargada.
- Calculadora de daño.
- Comparador de velocidad.
- Análisis de equipos.
- Battle Lab local.
- Historial.
- Perfil.
- Logros.
- Configuración.
- Trivia basada en datos descargados.

El multijugador online debe requerir conexión y mostrar un estado adecuado cuando no exista.

Prueba el modo offline desactivando realmente el acceso de red.

## 25. Almacenamiento y copias de seguridad

Conserva el almacenamiento actual y desarrolla una nueva versión compatible con las funcionalidades agregadas.

Utiliza:

- Capacitor Preferences para preferencias y estados pequeños.
- IndexedDB para datos estructurados de mayor volumen.
- Capacitor Filesystem cuando resulte adecuado para archivos.

Evita guardar imágenes masivas, repeticiones extensas o toda la Pokédex en Preferences.

Implementa exportación JSON de:

- Equipos.
- Perfil.
- Preferencias.
- Fichas shiny.
- Logros.
- Historial de trivia.
- Historial de combates cuando el usuario lo seleccione.
- Configuraciones competitivas.

Incluye:

- Versión del formato.
- Fecha de exportación.
- Validación.
- Integridad.
- Vista previa antes de importar.
- Importación selectiva.
- Opciones de combinar o reemplazar.
- Prevención de duplicados.
- Confirmación antes de sobrescribir datos.

Implementa migraciones desde la versión anterior.

Conserva el sistema de recuperación ante corrupción.

No pierdas ni restablezcas silenciosamente datos existentes.

## 26. Internacionalización

Mantén español e inglés como idiomas principales.

Traduce completamente:

- Módulos nuevos.
- Menús.
- Herramientas.
- Mensajes de error.
- Eventos de combate.
- Movimientos.
- Objetos.
- Habilidades.
- Formas.
- Recomendaciones.
- Tutoriales.
- Logros.
- Configuración.

Los identificadores internos deben permanecer independientes de los textos traducidos.

El protocolo del motor de combate no debe depender del idioma de la interfaz.

Construye una capa de traducción de eventos del simulador.

Conserva los nombres originales necesarios para interoperar con Pokémon Showdown.

Utiliza fallback cuando no exista traducción disponible.

## 27. Accesibilidad

Garantiza:

- Contraste suficiente.
- Tamaños táctiles adecuados.
- Navegación mediante teclado en web.
- Etiquetas accesibles.
- Estados de foco.
- Compatibilidad con lectores de pantalla.
- Texto escalable.
- Animaciones reducidas.
- Información que no dependa exclusivamente del color.
- Formularios con errores comprensibles.

Las barras de PS, efectividades y estadísticas deben incluir valores o indicadores textuales.

## 28. Trivia y recompensas

Conserva el sistema existente de trivia, ruleta, historial y fichas shiny.

Integra el progreso de trivia con el perfil y los logros.

Verifica:

- Prevención de recompensas duplicadas.
- Integridad del saldo.
- Recuperación ante cierres inesperados.
- Compatibilidad con modo offline.
- Disponibilidad de preguntas.
- Ausencia de respuestas ambiguas.

Mantén el sistema de fichas shiny existente.

No conviertas las recompensas en compras con dinero real.

No otorgues fichas por simulaciones repetidas de manera que puedan duplicarse automáticamente sin control.

## 29. Seguridad y privacidad

Revisa:

- Validación de importaciones.
- Archivos JSON malformados.
- Códigos QR inválidos.
- XSS.
- Datos externos no confiables.
- Límites de tamaño de archivos.
- Gestión de sesiones online.
- Manejo de errores.
- Protección contra solicitudes abusivas.
- Seguridad de dependencias.
- Exposición de credenciales.
- Almacenamiento personal.
- Autorización de participantes de salas.

No renderices HTML arbitrario proveniente de fuentes externas.

No almacenes secretos en variables de entorno compiladas dentro del frontend.

Los datos locales deben permanecer locales salvo acciones explícitas de exportación, sincronización o multijugador.

Documenta cualquier comunicación con servidores externos.

## 30. Pruebas automatizadas

Amplía las pruebas existentes.

### Pruebas unitarias

- Fórmulas y validaciones.
- Migraciones.
- Caché.
- Recomendaciones.
- Puntuación.
- Adaptadores del motor.
- Legalidad.
- Importaciones.
- Exportaciones.
- Recompensas.
- Traducciones.
- Formatos.
- Transformaciones de datos.

### Pruebas de integración

- PokéAPI.
- IndexedDB.
- Preferences.
- Showdown.
- Motor de daño.
- Motor de batalla.
- Workers.
- Recuperación de errores.
- Copias de seguridad.
- Backend multijugador.

### Pruebas end-to-end

- Navegación completa.
- Búsqueda.
- Árbol evolutivo.
- Formas especiales.
- Creación de equipos.
- Validación competitiva.
- Recomendaciones.
- Calculadora.
- Inicio de combate.
- Selección de movimientos.
- Cambio de Pokémon.
- Finalización de combate.
- Repeticiones.
- Simulaciones.
- Salas privadas.
- Reconexión.
- Configuración.
- Perfil.
- Logros.
- Modo offline.
- Importación de respaldos.
- Cambio de idioma.
- Temas visuales.

Incluye pruebas de regresión para funcionalidades de la versión anterior.

Utiliza fixtures reproducibles y pruebas reales de integración cuando el entorno lo permita.

Prueba casos límite de las mecánicas Pokémon utilizando resultados esperados respaldados por el motor.

## 31. Compilación y verificación

Ejecuta realmente:

- npm ci.
- npm run lint.
- Type checking.
- Pruebas unitarias.
- Pruebas de integración.
- Pruebas Playwright.
- npm run build.
- npx cap sync android.

Cuando estén disponibles el JDK y Android SDK, ejecuta:

- assembleDebug.
- Verificación del APK.
- Pruebas Android disponibles.

Ejecuta también las comprobaciones del backend si se implementa el multijugador.

No marques como superadas pruebas que no se hayan ejecutado.

Documenta resultados, comandos, versiones y errores pendientes.

## 32. Documentación

Actualiza README.md e IA.md.

Crea documentación específica:

- docs/auditoria-v2.md.
- docs/arquitectura-v2.md.
- docs/battle-lab.md.
- docs/motor-de-combate.md.
- docs/herramientas-competitivas.md.
- docs/recomendador.md.
- docs/modo-offline.md.
- docs/almacenamiento.md.
- docs/multijugador.md.
- docs/pruebas.md.
- docs/rendimiento.md.
- docs/seguridad.md.
- docs/licencias.md.
- docs/cambios-v2.md.

Adapta la cantidad de archivos si una organización diferente resulta más mantenible.

Documenta:

- Instalación.
- Arquitectura.
- Dependencias.
- Fuentes de datos.
- Funcionamiento de cada módulo.
- Configuración del servidor.
- Compilación Android.
- Pruebas.
- Limitaciones.
- Licencias.
- Créditos.
- Migraciones.
- Decisiones técnicas.
- Comparación entre versiones.
- Uso de inteligencia artificial.
- Capturas reales.

No afirmes que el usuario realizó personalmente tareas que fueron ejecutadas por un agente de IA.

## 33. Control de versiones

Crea una rama independiente:

feature/pokedex-ultimate-v2

Conserva la rama main y la versión original.

Crea una etiqueta o respaldo de la versión estable anterior cuando exista autorización.

Trabaja mediante commits descriptivos.

Ejemplos:

- fix: centralize competitive team validation
- feat: add persistent pokemon data cache
- feat: implement interactive evolution tree
- feat: integrate competitive damage engine
- feat: implement battle engine adapter
- feat: add CPU battle strategies
- feat: implement local battle replays
- feat: add private multiplayer rooms
- test: cover competitive battle flows
- docs: document ultimate v2 architecture

No realices push forzado.

No fusiones automáticamente la rama de desarrollo con main.

Conserva las modificaciones previas del usuario.

## 34. Fases obligatorias de implementación

### Fase 0 — Auditoría y viabilidad

Revisar proyecto, dependencias, compatibilidad, licencias, pruebas y métricas iniciales.

Construir pruebas de concepto del motor de daño y del motor de combate.

### Fase 1 — Estabilidad y calidad

Corregir los errores actuales, reforzar validaciones, mejorar Showdown, configurar CI y ampliar pruebas.

### Fase 2 — Rendimiento y almacenamiento

Implementar caché persistente, IndexedDB, optimización HTTP, copias de seguridad, migraciones y arquitectura offline.

### Fase 3 — Arquitectura y navegación

Organizar módulos, rutas, componentes compartidos, lazy loading y nueva navegación adaptable.

### Fase 4 — Pokédex y enciclopedia

Implementar árbol evolutivo, formas especiales y enciclopedia competitiva.

### Fase 5 — Constructor competitivo

Implementar formatos, validación de legalidad, plantillas, sets, generadores, importación múltiple y herramientas para compartir.

### Fase 6 — Herramientas competitivas

Implementar calculadora de daño, velocidad, EVs, comparación de objetos y naturalezas.

### Fase 7 — Recomendador

Implementar análisis avanzado, detector de amenazas, puntuación explicable y recomendaciones.

### Fase 8 — Motor de combate local

Integrar motor, adaptadores, turnos, estado, eventos y validación.

### Fase 9 — Battle Lab visual

Implementar interfaz, animaciones, movimientos, cambios, estados y resultados.

### Fase 10 — CPU y entrenamiento

Implementar dificultades, enfrentamientos entre equipos, batallas aleatorias y escenarios personalizados.

### Fase 11 — Simulaciones y repeticiones

Implementar procesamiento mediante workers, métricas, historial y reproducción de combates.

### Fase 12 — Experiencia de usuario

Implementar perfil, logros, buscador global, tutoriales, historial, personalización, sonido y vibración.

### Fase 13 — Multijugador

Implementar servidor, salas privadas, sincronización, seguridad, desconexiones y pruebas.

### Fase 14 — Optimización final

Medir rendimiento, reducir bundles, optimizar memoria, batería, scroll, arranque y simulaciones.

### Fase 15 — Validación y entrega

Ejecutar todas las pruebas disponibles, compilar, generar APK cuando sea posible, actualizar documentación y preparar revisión final.

## 35. Gestión de un proyecto de gran alcance

El desarrollo debe realizarse de forma incremental.

Crea un archivo docs/estado-implementacion-v2.md con un registro persistente de todas las funcionalidades.

Para cada funcionalidad registra:

- Pendiente.
- En desarrollo.
- Implementada.
- Probada.
- Bloqueada.
- Parcialmente disponible.

Incluye criterios de aceptación y evidencias.

Después de cada fase:

1. Ejecuta las comprobaciones correspondientes.
2. Corrige regresiones.
3. Actualiza el estado.
4. Documenta decisiones.
5. Conserva una versión compilable.
6. Registra los cambios en Git cuando esté autorizado.

Si los límites del entorno impiden completar todo en una sola sesión, deja un punto de continuación exacto con tareas pendientes, archivos relevantes y comandos de verificación.

No sustituyas las funcionalidades complejas por implementaciones superficiales para declarar el proyecto terminado.

## 36. Criterios finales de aceptación

La versión definitiva debe permitir que un usuario pueda:

1. Consultar cualquier Pokémon disponible.
2. Explorar su árbol evolutivo.
3. Comparar sus formas especiales.
4. Consultar movimientos, habilidades y objetos.
5. Crear un equipo competitivo.
6. Configurar todos sus integrantes.
7. Validar el equipo para un formato compatible.
8. Recibir recomendaciones razonadas.
9. Identificar amenazas.
10. Calcular daño.
11. Optimizar EVs.
12. Comparar velocidad.
13. Importar y exportar equipos.
14. Generar equipos aleatorios.
15. Compartir equipos.
16. Combatir contra CPU.
17. Enfrentar dos equipos guardados.
18. Practicar escenarios específicos.
19. Realizar simulaciones automáticas.
20. Consultar repeticiones.
21. Disputar combates online mediante salas privadas cuando exista un servidor operativo.
22. Jugar trivia.
23. Obtener fichas shiny.
24. Desbloquear logros.
25. Personalizar su perfil.
26. Utilizar herramientas offline con datos descargados.
27. Exportar y recuperar respaldos.
28. Cambiar idioma y apariencia.
29. Utilizar la aplicación en navegador y Android.

La aplicación debe mantener todas las funcionalidades originales.

## 37. Resultado final esperado

Entrega una aplicación real, integrada, funcional, optimizada y mantenible.

Incluye:

- Código fuente completo.
- Frontend funcional.
- Backend multijugador cuando corresponda.
- Motores competitivos integrados.
- Battle Lab funcional.
- Herramientas competitivas.
- Enciclopedia.
- Modo offline.
- Sistema de recomendaciones.
- Perfil y logros.
- Pruebas automatizadas.
- Integración continua.
- Documentación.
- APK cuando el entorno permita generarlo.
- Registro de cambios.
- Comparación de rendimiento antes y después.
- Inventario de archivos.
- Limitaciones pendientes.
- Instrucciones reproducibles.

No te limites a explicar cómo implementar las funcionalidades.

Realiza efectivamente las modificaciones sobre el proyecto.

Prioriza la estabilidad, la exactitud de las mecánicas Pokémon, el rendimiento y la experiencia del usuario.

El resultado debe aspirar a convertirse en una plataforma competitiva Pokémon completa, comparable en profundidad funcional con herramientas especializadas, sin perder la identidad original de Pokédex Ultimate.