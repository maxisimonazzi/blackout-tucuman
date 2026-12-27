# Teléfono de guardia

El teléfono conserva la hora de la simulación. Abrirlo pone la guardia en pausa. La tecla Esc vuelve de una conversación o del pronóstico a la bandeja. En la bandeja y en las otras secciones cierra el teléfono. La cruz cierra desde cualquier pantalla.

- **Chats** reúne los mensajes de vecinos, personal en calle y registros de la red. El número de novedades se calcula contra la última apertura. Los hilos con avisos recientes mantienen su marca hasta que los abras o salgas del teléfono. Al tocar el paisaje se pueden leer los partes meteorológicos publicados hasta ese minuto.
- **[La familia](FAMILIA.md)** abre el grupo privado de Mamá y Fede. El aviso del mapa y la tecla F llevan al mismo hilo. La cuenta de mensajes familiares se actualiza al abrir el grupo. El vínculo y sus plazos son independientes de los acuerdos con la radio.
- **[Cuadrillas](CUADRILLAS.md)** muestra los equipos disponibles y el tiempo restante de los que están en calle. Las ubicaciones permiten saltar al sector correspondiente. Si llega un reclamo puntual, la tarjeta muestra el costo en minutos de la verificación y el motivo de cualquier bloqueo. Se despacha con la misma orden del tablero. El resultado recién se conoce cuando el equipo llega al lugar.
- Si fallan las [antenas](CRISIS.md), un mensaje vecinal puede llevar la hora original y una demora. El orden de llegada en el tablero refleja cuándo lo recibió la central.
- **Llamadas** permite releer la solicitud, la opción elegida y el resultado de cada decisión que ya atendiste.
- **Promesa al aire** aparece en la bandeja, en el chat de la emisora y en Radio cuando asumís un compromiso de suministro. Tocá la tarjeta para enfocar la zona. Se muestran la hora pactada y los minutos restantes. Al vencer, queda el resultado que registró la central en ese instante.
- **Radio** contiene la apertura del episodio y los partes de la guardia. FM del Parque es una emisora de ficción. La apertura requiere reproducción manual y sonido habilitado. Se detiene al cambiar de sección, cerrar el teléfono, silenciar el juego u ocultar la pestaña. La transcripción permanece disponible aunque el archivo de voz falle.
- **Prensa** muestra tres diarios ficticios en Tucumán. La Garcheta sigue los datos de servicio y reservas. El portal el tucumeño cuestiona a las autoridades y compara la espera de los barrios. Sintexto Tucumán da prioridad al impacto de la noticia y publica reacciones ficticias de lectores, con lenguaje fuerte. Tocá la ilustración para volver al mapa.

La tarjeta de radio del tablero conserva las alertas pendientes aunque lleguen mensajes cotidianos. **R** abre el registro, que permite filtrar alertas y desplegar grupos. Los chats del teléfono se leen por separado. Ver [ritmo de la guardia](RITMO-44.md).

## Notas y entrevistas

Las tres portadas comparten la hora y los datos de la partida. La nota desplegable **El pase de factura** permite leer cómo trata cada redacción el precio de la luz, la respuesta oficial y la experiencia del barrio. Se suman el último parte, la decisión que ya tomaste y los compromisos públicos. El grupo de Fede y Mamá es privado.

**Entrevistas** reúne siete personajes ficticios. A las tres empresas se suman el interventor del ERSIESTA, el gobernador, la intendenta y un legislador opositor. Cada medio propone cuatro intercambios con cada personaje. Tocá **Repreguntar** para avanzar o **Leer la nota completa** para ver lo que falta. Cambiar de medio mantiene al interlocutor y abre la nueva versión desde el inicio. Las respuestas incorporan los sectores afectados, el margen de energía, la promesa de radio, el estado del agua y la espera de las cuadrillas. Son diálogos satíricos de la partida.

**La vuelta completa** se puede empezar por EDETA, TRANSNOHAY o TRANSENERO. El botón de llamada lleva a la empresa señalada en la primera respuesta. La siguiente entrevista abre con una pregunta sobre la versión anterior. La última llamada vuelve al origen, donde se ven las tres citas y el remate del primer interlocutor. **Llevar el caso al ERSIESTA** cambia la primera pregunta y la respuesta del interventor. La entrevista directa con el ente conserva su apertura habitual.

El ERSIESTA entrega una constancia ficticia con la hora de la guardia, un número formado con el minuto de juego y las tres empresas en orden. El teléfono conserva el recorrido solo durante la lectura. Cambiar de diario mantiene ese orden. Volver al listado o salir de Entrevistas lo descarta. No se guarda un reclamo en el motor ni se realiza una llamada externa.

**¿Qué significan las siglas?** aparece en el listado y en Créditos. Las fichas comparten los [nombres ficticios](../GUIA.md#qué-significan-las-siglas), las funciones y los lemas de cada entidad. El contenido del directorio vive en `src/content/tucuman/entidades.ts`. Las letras resaltadas de cada nombre deben formar la sigla.

**Archivo real** presenta nueve reseñas con su fecha de publicación, fuente y enlace. Los filtros separan cortes, control y boleta. Las noticias se leen sin salir de la partida. Solo los enlaces a la fuente requieren internet y se abren en una pestaña separada.

### Archivos de prensa

| Archivo en `src/phone/` | Función |
| --- | --- |
| `newsroom.ts`, `Kiosk.vue`, `Masthead.vue` | Selección del hecho público, diarios y cabeceras. Las claves internas `hora`, `vereda` y `arde` distinguen las tres redacciones. |
| `NewsPage.vue`, `readers.ts`, `column.ts` | Imagen del sector, comentarios y crónica desplegable. |
| `vereda.ts` | 120 titulares para las cuarenta respuestas a las llamadas de campaña. |
| `PressDesk.vue`, `interviews.ts`, `utilities.ts` | Entrevistas, repreguntas, cruces de las empresas y respuesta del ente. |
| `EntityDirectory.vue`, `EntityCard.vue`, `EntityLogo.vue` | Directorio de siglas, fichas y emblemas originales en SVG. |
| `archive.ts` | Reseñas de noticias reales con sus fuentes. |
| `ClosingPress.vue`, `closing.ts` | Tres versiones del cierre con el mismo puntaje y parte vecinal. |

## Integración y extensión

Montar `src/Phone.vue` solo mientras el diálogo esté activo. Recibe la sesión en `s`. El contenedor pausa el juego, administra `close`, enfoca una zona ante `select(id)` y guarda `read(id)` en `s.readId`. La bandeja toma una copia del valor previo antes de avisar la lectura. Las vistas derivan de los mensajes y decisiones de la sesión. No hay un segundo registro del juego.

`src/phone/inbox.ts` agrupa por remitente. El formato `Nombre · Barrio` muestra el barrio como detalle. `Portrait.vue` incluye retratos propios y una variante genérica. Para sumar otros guiones, los títulos de la prensa van en `vereda.ts` y los chistes locales en `inbox.ts`. Si falta un título se usa la opción elegida. El audio y su transcripción salen de `src/broadcast.ts` según el índice de episodio.

Para probar la prensa y el teléfono ejecutá `node --import tsx --test tests/phone.test.ts tests/prensa.test.ts tests/cronicas.test.ts tests/cierre.test.ts tests/entrevistas.test.ts`.
