# La familia

Entrá desde el aviso del mapa, con **F** o en **Teléfono → Chats → La familia**. En cada guardia compartís grupo con Mamá y Fede, tu hermano. La casa queda en el Sur. Tocá **Casa · Sur** para ver el sector y decidir si corresponde cambiar el suministro. El reloj queda en pausa mientras leés. Todos los mensajes y avatares se guardan en el juego. El teléfono es ficticio y funciona sin conexión, cuenta ni agenda de contactos.

## Una hora en casa

Cada capítulo propone dos conversaciones. La primera llega al empezar. Tenés una hora de juego desde la recepción de cada pregunta para responder. Si la dejás pasar, la familia se organiza por su cuenta y la partida sigue.

| Guardia | Primera pregunta | Segunda pregunta |
| --- | --- | --- |
| La guardia de diciembre | El helado en el congelador | La mesa del patio |
| Navidad a oscuras | Las empanadas de la tía | La llamada del brindis |
| El cerro desapareció | Las camisetas del club | Las frazadas del comedor |
| El partido del año | La radio de papá | El clásico en casa o en el club |
| La madrugada | Los bidones de agua | El viaje de la abuela |
| BLACKOUT | Qué decirles a los vecinos | Los cargadores del pasaje |

El vínculo familiar empieza en 60 en cada guardia. Al heredar el turno anterior, Mamá puede recordar en privado cómo les fue. Esa memoria no suma confianza pública ni sale en los diarios. A la hora de recibir tu respuesta, Mamá o Fede escriben para contarte cómo les fue. El ajuste aparece cuando ese mensaje llega a tu teléfono.

| Tu respuesta | Efecto sobre el vínculo |
| --- | --- |
| Acordar un plan por si falta luz | +7 |
| Asegurar luz en una hora y llegar con el Sur en pleno | +13 |
| Asegurar luz y llegar con limitación, corte o avería | −10 |
| Dejar pasar la pregunta | 0 |

Estas conversaciones son privadas. La confianza pública, los acuerdos de radio y los recursos de la guardia siguen sus propias reglas. Cumplí tu palabra con los controles normales del mapa, teniendo en cuenta el costo para los demás sectores. El informe recuerda el estado del hogar y el resultado familiar.

## Cuando se pierde la señal

Al agotarse el respaldo de las antenas en el Sur, cada mensaje tarda 12 minutos simulados por trayecto. Si contestás sin señal, tu burbuja queda **en cola**. La familia empieza a contar la hora cuando recibe tu respuesta. Si la señal sigue afectada, también se demora el acuse y luego la noticia del resultado. Al recuperarse las antenas, los mensajes familiares ya en camino conservan su hora de llegada y su orden. El estado de **Casa · Sur** muestra el dato actual del tablero, aunque las burbujas describan algo que ocurrió antes.

El chat reacciona al corte, la limitación, las averías y el regreso de la luz. El fin de una reparación puede dejar el Sur a oscuras hasta que ordenes la reconexión. Para evitar que una serie de maniobras llene el chat, la misma clase de aviso se repite como máximo una vez cada 25 minutos de juego.

En el primer apagón del Sur, Fede putea a EDETA en mayúsculas. Mamá lo reta por gritar en el grupo y él remata el chiste con algo de esa guardia. En **BLACKOUT** la charla arranca así porque la casa ya está a oscuras. Es una descarga de un personaje ficticio. La conversación no atribuye la causa del corte, no modifica el vínculo ni la confianza pública y aparece una sola vez por guardia, incluso si hay que reparar, reconectar o reanudar la partida.

Si la luz vuelve y hay un nuevo corte que supera el filtro de avisos repetidos, Mamá pregunta por las tres empresas y el ERSIESTA. Esta vez Fede la reta a ella. La escena aparece una sola vez, respeta la demora de señal y deja intactas las decisiones pendientes y el vínculo. El paso de avería a sector todavía apagado conserva su propio mensaje. Al retomar una partida anterior, se actualiza el nombre de la distribuidora en el grito de Fede, incluso cuando sigue en cola.

## Para editar la historia

- `src/family/scripts.ts` reúne las seis aperturas, preguntas, respuestas y escenas. Los horarios se expresan en minutos desde el inicio de la guardia. Cada conversación tiene un identificador estable y frases distintas para el plan alternativo, las dos consecuencias de dar la palabra y el silencio.
- `src/family/engine.ts` mantiene el vínculo y los mensajes en `game.family`. La sesión usa órdenes `{ type: 'family', id }`. `read` marca solo el grupo. `familyPrompt(game)` entrega las opciones disponibles. `familyFollowup(game)` indica cuándo la familia va a verificar la situación.
- `src/Phone.vue` enlaza el grupo con los otros chats y con el mapa. `FamilyChat.vue` dibuja únicamente entregas visibles, los textos que ya escribiste y los plazos conocidos. `Avatar.vue` y `patio.svg` contienen las ilustraciones originales.
- Al retomar una guardia anterior sin este módulo, el grupo se abre en ese minuto. La familia no reconstruye respuestas ni situaciones que el jugador nunca vio. La edición clásica conserva la experiencia original.
- Para probar las seis historias, el guardado, la migración, las antenas y el efecto de las respuestas, ejecutá `node --import tsx --test tests/family.test.ts`.
