# El reloj y la radio en la v4.4

## Próximo aviso

El botón de avance está junto a la velocidad 4×. Funciona con el reloj detenido o en marcha. El recorrido guiado de Vero conserva el control del tiempo hasta que termines u omitas el tutorial.

Al tocarlo, el motor procesa cada minuto como en una partida normal. Siguen corriendo el desgaste, los cortes, las reservas, los viajes y los plazos. No responde llamadas, no da órdenes ni modifica los puntos por su cuenta. En cuanto surge algo que merece tu atención, la guardia queda en pausa. El cartel indica cuánto tiempo pasó y el motivo. Podés cerrarlo o reanudar el reloj.

- La radio puede seguir recibiendo saludos y comentarios del barrio. Un llamado con opciones siempre espera tu respuesta.
- El salto se detiene cuando aparece una avería o una denuncia, termina una reparación, cambia el aporte, llega una alerta, surge una decisión familiar o cambia el estado de la misión o del encargo.
- No avanza en déficit ni con una estación calentándose. Si falta un minuto para una promesa, para responder en casa, para un hito de la misión o para la entrega de la guardia, tenés que usar el reloj normal. También hay preaviso a diez minutos de los hitos.
- Si el margen pasa a negativo durante el recorrido, se detiene al entrar en rojo, antes de acumular un minuto de déficit. Revisá la potencia disponible antes de reanudar.

## Registro de radio

La tarjeta inferior da prioridad a la alerta pendiente más reciente y muestra cuántas quedan por revisar. Los comentarios de los vecinos no desplazan una alerta pendiente. La hora corresponde al aviso, que puede referirse a una situación que ya resolviste. Los indicadores del tablero muestran el estado actual.

Al abrir el registro, la radio marca esos avisos como vistos. Podés volver a encontrarlos con el filtro **Alertas**. Los mensajes de rutina consecutivos se agrupan de a seis como máximo dentro de intervalos de quince minutos simulados. Tocá un grupo para desplegar los textos completos. Las órdenes y los cambios de servicio siguen en el historial del motor, sin recortes. Leer la radio no marca los chats del teléfono como leídos.

## Prueba de regresión

Ejecutá `node --import tsx --test tests/rhythm.test.ts` desde la raíz del proyecto. Los casos comparan el estado íntegro del motor contra una ejecución manual y cubren el reloj, las llamadas, las averías, los encargos, el relevo y la agrupación de radio.
