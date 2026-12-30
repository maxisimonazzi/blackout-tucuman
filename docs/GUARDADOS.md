# Guardados de campaña · v4.4

## Copias y restauración

Desde **Ajustes → Copias de la campaña** en la portada, elegí **Exportar campaña**. Durante un turno también se puede exportar desde el menú de guardia. La copia guarda los turnos, los cierres con su relevo, el episodio reciente, los ajustes de dificultad y operación, las mejores puntuaciones y las estrellas. Los ajustes de sonido y ayuda quedan en el dispositivo.

Para continuar en otro navegador, volvé a la portada, elegí **Importar campaña** y seleccioná el JSON. La vista previa muestra cuántas guardias están en curso y cuántas se completaron. Revisá que sea la copia correcta. **Confirmar reemplaza el conjunto de la campaña local**. Si ya tenés progreso, conviene exportarlo antes. Cancelar deja los guardados como estaban.

El [lector de copias](../src/saves/archive.ts) admite archivos de hasta 4 MiB con formato `blackout.campaign`, versión 1. Solo admite claves de campaña conocidas. Valida episodios, categorías, puntuaciones y estados con el motor antes de cambiar nada. Si otra pestaña actualizó el progreso entre la selección y la confirmación, suspende la importación. Si falla una escritura intenta restaurar la copia previa e informa si el navegador impidió completar la operación.

La [protección entre pestañas](../src/saves/guard.ts) contrasta el turno y la última importación antes de escribir, incluso al cerrar la pestaña. Si detecta un cambio ajeno, pausa la sesión y permite recargar. El identificador de pestaña se queda en el navegador y se descarta al importar copias antiguas. Otra computadora, otro navegador o un origen web distinto requieren una exportación manual. Una versión anterior abierta podría seguir escribiendo sin esta protección.

Si el navegador impide leer parte del progreso, se cancela la exportación o el reemplazo. Al cerrar una guardia, el juego conserva el turno hasta guardar el récord, el informe y las estrellas. Si falla una escritura, [el módulo de almacenamiento](../src/saves/storage.ts) intenta deshacer los cambios en orden inverso. Si aparece un aviso en el informe, revisá el espacio y los permisos antes de reanudar desde el último guardado. El almacenamiento local no garantiza que dos escrituras simultáneas de distintas pestañas se completen como una sola operación.

## Estrellas y relevo

Cada combinación de dificultad y modo tiene su mejor marca por episodio. Las estrellas anteriores conservan su máximo histórico, sin acreditar categorías que la edición anterior no registró. Los informes antiguos siguen siendo válidos. La lectura de la radio tiene un contador propio y el avance del encargo se calcula con el registro de órdenes.

En la comprobación local de la migración 4.3 → 4.4, se abrieron y volvieron a guardar 3.516 estados de 72 guardias. Se combinaron los seis episodios, tres dificultades, ambos modos y semillas 42 y 777. Se cotejaron hora, órdenes por sector, estaciones y decisiones, incluidas llamadas pendientes. En un turno migrado pueden cambiar las opciones de una llamada pendiente y las restricciones de estación desde el siguiente minuto. La simulación mantiene las órdenes que ya diste.

## Formato del motor desde la v4.2

Al abrir una guardia, [el lector del motor](../src/core/validation.ts) acepta los estados internos de formato 1, usados hasta la v4.1, y de formato 2. La campaña conserva sus claves del navegador, el escenario, la semilla, el relevo y el índice de lectura. El lector trabaja sobre una copia en memoria. Devuelve un estado válido de formato 2 o devuelve `null` si encuentra datos incompatibles.

Para retomar un turno de la edición portátil, abrí `Jugar.html` en la misma ruta, navegador y perfil. Una partida guardada en formato 2 requiere la v4.2 o una versión posterior compatible.

## Qué partes admite corregir el guion

| Dato | Qué identifica el evento | Qué se actualiza al cargar |
| --- | --- | --- |
| Avería en curso | Episodio, sector, minuto de inicio y duración de reparación | Descripción de la avería |
| Reclamo | Sector, minuto de denuncia, avance de la inspección y móvil asignado | Remitente y denuncia |
| Cuadrilla | Posición, nombre, especialidad, límite de salidas y plan de trabajo | Frases de salida, llegada y cierre |
| Aviso de vecino con demora | Minuto de envío, sector y posición entre los avisos vecinales del mismo sector y minuto | Remitente y texto |
| Familia | Identificador de pregunta, participante, etapa, opción, horarios y variación del vínculo | Preguntas, citas, respuestas y seguimiento |
| Llamada pendiente | Identificador de la decisión y minuto | Enunciado y opciones del episodio instalado |

Los avisos vecinales en espera se guardan por referencia. Al migrar el formato 1, el lector identifica el grupo por minuto y sector. Si coinciden varios avisos, usa la redacción y el remitente anteriores para desambiguar cuando es posible. El orden del guion desempata. Conservá ese orden al editar avisos simultáneos. Los chats anteriores tampoco traían referencias individuales. Las horas, el autor y las citas permiten reconstruir las etapas de cada charla.

El registro histórico ordinario mantiene lo ya escrito. Las intervenciones de la familia que dependen de una pregunta y los avisos demorados se reconstruyen desde los textos instalados. La lectura conserva el vínculo, las reservas, los viajes y las órdenes aceptadas. Cargar una respuesta no vuelve a sumar puntos.

Modificar los identificadores, mover una avería de minuto o cambiar la duración de una reparación puede requerir otra migración. El lector sigue rechazando respuestas imposibles, colas adulteradas, avisos duplicados y plazos inconsistentes.

## Puntaje de guardias anteriores

Los contadores de tiempo y exposición al déficit empiezan en cero al retomar un estado de formato 1 que carece de ambos. Así se evalúa solo el déficit medido a partir de la actualización. El contador de sobrecarga que controla el próximo corte automático sigue donde estaba. El formato 2 exige los dos contadores y valida sus límites según el tiempo transcurrido y la tolerancia del motor.

## Prueba reproducible

Desde la raíz del proyecto ejecutá

```powershell
node --import tsx --test tests/guardados.test.ts tests/urban.test.ts tests/family.test.ts tests/grid.test.ts tests/teams.test.ts
```

La [partida de referencia](../tests/fixtures/guardado-v41.json) proviene del motor original de la v4.1. Se obtuvo con la guardia 5 en Normal, modo Avanzado y semilla 42. En el minuto 72, una cuadrilla está en camino, hay una avería activa y un aviso vecinal espera señal. La [prueba de regresión](../tests/guardados.test.ts) corrige la prosa, carga la guardia y comprueba la entrega del aviso en el minuto 84 y el fin del trabajo en el 101. También prueba una segunda carga tras guardar en formato 2.

En la prueba de migración de la v4.2 se generaron estados independientes con el motor de la v4.1 en los seis episodios, tres dificultades, dos modos y las semillas 42 y 777. Se probaron textos distintos en memoria. Los 9.236 estados de esas 72 guardias pudieron cargarse, guardarse de nuevo y volver a abrirse.
