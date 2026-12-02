# Battle Lab local

1. Abre Battle Lab desde la barra principal o desde un equipo guardado.
2. Selecciona un formato individual o de dobles y carga ambos equipos guardados, pega sus sets Showdown o genera un equipo por lado.
3. Para formatos reglamentados, pulsa **Comprobar legalidad**. El motor valida ambos equipos antes de iniciar.
4. Elige acciones del turno. El juego aplica las reglas de Showdown y actualiza PS, PP y eventos. La CPU elige entre las acciones habilitadas. Se puede elegir un cambio o rendirse.
5. Al finalizar, vuelve a preparar el combate para abrir **Historial de combates**. Usa el deslizador para revisar estados anteriores o reproducirlos en orden.
6. Para lotes CPU contra CPU, abre la sección **Simular CPU contra CPU** y selecciona de 1 a 100 batallas. Cancelar termina el worker y conserva el último avance recibido. Los combates que exceden el límite se cuentan aparte.

La lista ofrece Custom Game individual Gen 7–9 y dobles Gen 9, OU Gen 7–9, UU, Ubers, National Dex, Doubles OU y VGC 2025 Reg I. El progreso de combate queda en el historial local. El registro visible usa el canal público del simulador. Las estrategias CPU son heurísticas y sus porcentajes dependen de la configuración y las decisiones programadas.

Los formatos de dobles muestran una selección por Pokémon activo y sus objetivos. También puedes controlar ambos lados en un dispositivo. El campo de entrenamiento individual permite ajustar PS, estado, Trampa Rocas, Púas, clima, terreno, etapa de velocidad y PP del primer movimiento.

## Generador de equipos

En Custom Game individual de Gen 7–9, abre **Generador de equipos**. Puedes usar el equipo Random Battle del motor o elegir una variante equilibrada, monotipo, por generación de origen, centrada en una especie, ofensiva, defensiva, climática o con un rol seleccionado por integrante. En el modo climático se busca un activador y otro integrante con un movimiento o habilidad que aproveche ese clima. Las variantes usan sets de Random Battle y una heurística local sobre una muestra de hasta 120 equipos.

Al seleccionar un reglamento aparece la modalidad **Legal para el formato**. El generador verifica cada set y el equipo completo mediante Showdown. La prueba de legalidad se repite al iniciar el combate. Una semilla de cuatro valores entre 0 y 65535 reproduce la misma muestra con la misma versión del motor y los mismos parámetros. Cada lado tiene su botón **Guardar en Mis equipos**. Guardar consulta PokéAPI para incorporar los integrantes al editor existente y aplica la validación normal de importación.

Las repeticiones son muestras de estados y eventos. Se pueden reproducir a distintas velocidades, recorrer mediante deslizador y exportar en JSON. La retención local mantiene hasta veinte combates.

En [Salas privadas](multijugador.md) hay partidas para dos participantes conectados al servidor autoritativo. El modo local sigue disponible sin servidor.
