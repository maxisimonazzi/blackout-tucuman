# Tránsito y señal

En una guardia de Tucumán, **C** o el botón de la sirena abren el estado de los siete sectores. Podés consultar el siguiente cambio previsto, ir a la zona o verla desde la calle. La vista pausa la guardia. El operativo funciona en Simple y Avanzado.

## De un corte a un problema de circulación

Cada sector empieza con un indicador en cero. Cada minuto de apagón suma un punto, hasta 120. Con servicio pleno se restan tres puntos por minuto, hasta llegar a cero. Al 50 % el indicador se acerca a 20. Sube medio punto si está por debajo y baja un punto si está por encima. El cálculo se hace con el suministro que tuvo el sector durante ese minuto de juego. Las órdenes emitidas en pausa no reducen el indicador.

| Desde | Qué aparece | Efecto |
| --- | --- | --- |
| 10 puntos | Semáforos apagados | Se agregan 6 minutos a los nuevos viajes. |
| 35 puntos | Antenas sin respaldo | Los mensajes particulares pueden tardar hasta 12 minutos por trayecto. |
| 75 puntos | Protesta vecinal | El desvío agrega otros 12 minutos de viaje. La demora vial total es de 18 minutos. |

La recuperación atraviesa los umbrales en sentido inverso. Por ejemplo, al llegar a 75 puntos, un minuto al 50 % basta para despejar la protesta. Si mantenés ese régimen se recuperan también las antenas, pero los cruces permanecen lentos. Con 20 puntos, cuatro minutos de luz plena normalizan los semáforos.

## Un operativo a la vez

La orden **Abrir corredor** requiere un sector con cruces afectados. El corredor dura 45 minutos o hasta el final de la guardia, lo que ocurra primero. Se lo puede volver a usar al terminar ese plazo. Mientras tanto, la central no puede trasladar al personal de tránsito a otra zona.

Abrilo antes de enviar una cuadrilla. Los móviles despachados durante el operativo evitan los 6 o 18 minutos adicionales. Los viajes, las inspecciones y las reparaciones ya aceptadas conservan sus horarios. El corredor no elimina la protesta ni recarga antenas, tampoco reduce la penalidad por lluvia o tormenta. El informe muestra el máximo de sectores con cruces afectados simultáneamente, los operativos y las protestas.

## Qué se demora

- Los mensajes vecinales del guion que tienen un sector afectado esperan hasta que vuelva la señal, se cumplan 12 minutos o termine la guardia. La bandeja conserva la hora de redacción y el momento de llegada.
- La [familia](FAMILIA.md) mantiene la hora de entrega pactada al enviar cada mensaje para conservar el orden del diálogo. La situación de la casa en el tablero refleja siempre lo que ocurre ahora.
- Las alertas, los partes operativos, los compromisos de FM, las llamadas con decisiones y los reclamos puntuales usan el canal de la guardia. No dependen de la batería de la antena.

## Integrar en otra ciudad

En las opciones de `createEngine`, habilitá `urban: true`. El núcleo genera una entrada por identificador de sector. Para verificar un operativo usá `engine.preview(game, { type: 'corridor', zone })`. Si la respuesta es válida, pasá la misma orden a `engine.order`. Los cálculos de viaje consultan `travelDelay` al confirmar la tarea.

El módulo [crisis.ts](../src/core/crisis.ts) concentra la evolución, los plazos y las verificaciones al cargar. Se guarda el corredor, los indicadores, la cola vecinal y las estadísticas. En un guardado anterior sin estas reglas, los indicadores arrancan en cero al retomar. La proyección de la interfaz está en [Urban.vue](../src/Urban.vue). Las [pruebas](../tests/urban.test.ts) cubren la recuperación, los canales prioritarios, la duración del operativo, la compatibilidad y los guardados alterados.

Todas las magnitudes son reglas ficticias diseñadas para esta campaña.
