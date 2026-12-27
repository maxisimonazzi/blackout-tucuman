# Fin del verano

Al completar las seis fechas, el epílogo reúne el último informe de cada una. Podés volver a verlo desde Campaña. Si repetís una guardia, su resultado reemplaza al anterior en el relato aunque conserve tu mejor marca. Leer una página o cambiar de diario no escribe en el guardado.

## Cinco páginas

1. A las seis del 15 de febrero aparece el cerro sobre los edificios de la capital. El título del final y una breve escena acompañan los datos que explican cómo llegaste hasta ahí.
2. Lili repasa su cuaderno. Hay una línea por fecha, las cuadras que la guardia llegó a verificar y los compromisos que cumplió en FM.
3. La Garcheta, el tucumeño y Sintexto Tucumán publican sus ediciones de cierre. Cada tapa parte de los mismos resultados públicos. El chat queda en la familia.
4. La radio deja una dedicatoria según el final. La locución de despedida se puede leer y escuchar. El audio solo arranca al pedirlo y se detiene al cambiar de página, cerrar el diálogo, silenciar u ocultar el juego.
5. Mamá y Fede esperan que vuelvas a casa. La primera respuesta de Mamá recuerda el vínculo de la última guardia cuando ese dato está disponible.

Podés avanzar con el botón dorado o con la flecha derecha, volver con la flecha izquierda y cerrar con Escape. Los cinco iconos de arriba permiten ir directamente a una página. Las animaciones respetan la preferencia de movimiento reducido.

## Elección del final

Se evalúan estas condiciones en orden. El promedio y las estrellas salen de los seis informes más recientes, uno por fecha. Los demás datos son los de la guardia del 14 de febrero.

| Final | Condición |
| --- | --- |
| El responsable del apagón histórico | Menos de 45 puntos o al menos 100.000 usuarios sin servicio al relevo. |
| El héroe de la guardia, por campaña perfecta | Las 18 estrellas en los seis informes, promedio al menos igual al de sus umbrales, última guardia con su meta de puntos y todos con luz. Tiene prioridad aunque una zona haya esperado dos horas. |
| El hijo que salvó el hospital | Se eligió reforzar el hospital, su respaldo nunca se agotó y el Sur acumuló al menos 120 minutos equivalentes de corte. |
| El villano de Yerba Buena | La mayor espera se registró en YB Oeste o YB Este y fue de al menos 120 minutos equivalentes. |
| El héroe de la guardia | Al menos 80 de promedio redondeado en las seis fechas, meta de puntos de la última y cero usuarios sin servicio al cierre. |
| El funcionario del año | Cualquier otro resultado. |

Desde la v4.5 la meta es 83 en Brava y 85 en las demás dificultades. Los cierres anteriores retienen 85. En una campaña mixta se redondean tanto el promedio de las metas como el de las notas.

Un minuto al 50 % cuenta como medio minuto equivalente de corte. Los cierres anteriores a la versión 4.0 pueden carecer de datos de sector. En ese caso se omiten las distinciones que dependan de esos datos. El total de estrellas solo aparece cuando hay registros de las seis fechas.

## Archivos y prueba

La selección del final y los textos viven en `src/finale/story.ts`. La secuencia usa `src/Finale.vue`, el dibujo original de `src/finale/Dawn.vue` y el reproductor de `src/finale/LastBroadcast.vue`. La prueba `node --import tsx --test tests/finale.test.ts` recorre las cinco rutas, el orden de las guardias, los datos heredados y la separación entre la prensa y el chat.
