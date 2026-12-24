# Teléfono de guardia

El teléfono conserva la hora de la simulación. Abrirlo pone la guardia en pausa. La tecla Esc vuelve de una conversación o del pronóstico a la bandeja. En la bandeja y en las otras secciones cierra el teléfono. La cruz cierra desde cualquier pantalla.

- **Chats** reúne los mensajes de vecinos, personal en calle y registros de la red. El número de novedades se calcula contra la última apertura. Los hilos con avisos recientes mantienen su marca hasta que los abras o salgas del teléfono. Al tocar el paisaje se pueden leer los partes meteorológicos publicados hasta ese minuto.
- **Cuadrillas** muestra los equipos disponibles y el tiempo restante de los que están en calle. Las ubicaciones permiten saltar al sector correspondiente. Si llega un reclamo puntual, la tarjeta muestra el costo en minutos de la verificación y el motivo de cualquier bloqueo. Se despacha con la misma orden del tablero. El resultado recién se conoce cuando el equipo llega al lugar.
- **Llamadas** permite releer la solicitud, la opción elegida y el resultado de cada decisión que ya atendiste.
- **Promesa al aire** aparece en la bandeja, en el chat de la emisora y en Radio cuando asumís un compromiso de suministro. Tocá la tarjeta para enfocar la zona. Se muestran la hora pactada y los minutos restantes. Al vencer, queda el resultado que registró la central en ese instante.
- **Radio** contiene la apertura del episodio y los partes de la guardia. FM del Parque es una emisora de ficción. La apertura requiere reproducción manual y sonido habilitado. Se detiene al cambiar de sección, cerrar el teléfono, silenciar el juego u ocultar la pestaña. La transcripción permanece disponible aunque el archivo de voz falle.
- **Prensa** presenta La Vereda, un medio ficticio. La portada responde al estado de la red, el clima y la última decisión. El dibujo y el chiste cambian con la guardia.

## Integración y extensión

Montar `src/Phone.vue` solo mientras el diálogo esté activo. Recibe la sesión en `s`. El contenedor pausa el juego, administra `close`, enfoca una zona ante `select(id)` y guarda `read(id)` en `s.readId`. La bandeja toma una copia del valor previo antes de avisar la lectura. Las vistas derivan de los mensajes y decisiones de la sesión. No hay un segundo registro del juego.

`src/phone/inbox.ts` agrupa por remitente. El formato `Nombre · Barrio` muestra el barrio como detalle. `Portrait.vue` incluye retratos propios y una variante genérica. Para sumar otros guiones, los títulos de la prensa van en `vereda.ts` y los chistes locales en `inbox.ts`. Si falta un título se usa la opción elegida. El audio y su transcripción salen de `src/broadcast.ts` según el índice de episodio.

Las pruebas se ejecutan con `node --import tsx --test tests/phone.test.ts`.
