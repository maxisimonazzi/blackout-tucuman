# BLACKOUT · ¿A vos ya te volvió?

**Guía principal de diseño y desarrollo · Tucumán · v4.5 · Los primeros doce minutos**

> «Acá en la otra vereda volvió. En esta cuadra todavía estamos a oscuras».

Son las 13:30 del 23 de diciembre. El calor viene subiendo desde temprano. En la central tenés dos cuadrillas, un refuerzo y el mapa de San Miguel de Tucumán y Yerba Buena. Una vecina quiere saber cuándo puede volver a enchufar la heladera. Si le prometés una hora, la radio y la familia van a acordarse de lo que les dijiste, cada una por su lado.

Esta guía describe la versión jugable. El [archivo de diseño hasta la v4.3](docs/GUIA-HISTORICA.md) conserva el desarrollo original, incluidas alternativas descartadas. Los detalles técnicos de cada sistema están enlazados en su sección.

**Obra de ficción y sátira.** El mapa representa lugares reales. La red simulada, los balances, los incidentes y las conversaciones son ficticios. Los personajes y la prensa del juego inventan declaraciones. Las marcas pertenecen a sus titulares.

## Qué cambia en la v4.5

- **El Bracho, 20:00.** En Simple, Defensa Civil ofrece un grupo para el hospital o las bombas durante los doce minutos sin enlace. Conservás la reserva del servicio elegido. A las 20:12 vuelve el primer cupo y tenés que reconectar los barrios. También podés guardar el grupo para sumar 30 MW entre las 00:22 y las 00:34. El pedido de la noche depende de la semilla. Las tres opciones muestran de antemano la confianza que aportan. El grupo de Avanzado sigue dependiendo del unifilar y su combustible.
- **Reservas críticas.** Próximo aviso frena cuando cada reserva baja a 1 % o menos y al agotarse. Al volver a tocar podés seguir avanzando. Mientras una reserva siga en cero, el salto dura como máximo cinco minutos. Las llamadas, los plazos, las averías y los demás riesgos conservan prioridad.
- **Vero.** En Navidad hay que llegar al brindis con el 90 % ya conectado antes de las doce. En el clásico conviene anticipar el calentamiento de las estaciones. En Avanzado se ofrece un ensayo del unifilar en la misma partida, sin consumir tiempo ni mover equipos reales.
- **Estrellas.** La tercera exige misión cumplida, todos los sectores a pleno y 83 puntos en Brava o 85 en Normal y Tranquila. Se aplica en ambos modos. Las marcas anteriores se conservan como fueron otorgadas. La evaluación del cierre tiene que coincidir con la regla de esa guardia.
- **Pantallas chicas.** Mantener visibles las acciones de campaña, incluida la confirmación de reemplazo. Ampliar los controles táctiles sin tapar el mapa ni superponer botones.
- **Prensa.** Las tres empresas y el ente de control de las entrevistas tienen nombres, emblemas y lemas de parodia. El Archivo real conserva los nombres de las publicaciones originales. La [guía de siglas](#qué-significan-las-siglas) también se puede consultar antes de iniciar una guardia.
- **Distribución.** El README mantiene el aviso de lenguaje fuerte. Los créditos identifican el audio generado por IA. La distribución incluye la licencia MIT y las atribuciones de terceros, una vista previa para compartir la web y un control de privacidad de los archivos que se entregan.

Los turnos guardados antes de esta edición continúan sin recibir el grupo retroactivamente. En el fin del verano, cada informe nuevo registra el umbral de su guardia. Para una campaña perfecta se compara el promedio de los seis cierres con el promedio de sus umbrales. Los registros históricos sin umbral mantienen 85.

Para validar la versión, comparar estrategias con las mismas semillas y respuestas, distinguir turnos aislados de campañas con relevo y comprobar la recuperación de guardados. Usar `npm run verify`, `npm run balance -- 42 777 1123 17 16 91 2000 4 2026 482`, `npm run balance -- fair`, `npm run balance:vero` y `npm run balance:45`. El [balance de la v4.5](docs/BALANCE.md) detalla las series, resultados y límites. La prueba con jugadores y dispositivos reales queda a cargo del autor.

## Una guardia de principio a fin

1. Abrí [Jugar.html](Jugar.html) en Chrome o Edge. Funciona sin conexión. Elegí **Iniciar guardia** para ir a la primera fecha o **Campaña** para seleccionar episodio, dificultad, tipo de operación, semilla y relevo.
2. En el primer turno, Vero te lleva por Misión, Energía, barrio, previsión, tablero y reloj. No tenés que sacrificar un sector para completar el tutorial. Usá **Ya lo vi**. El retrato de la pista repite el audio y **H** pide un consejo actualizado.
3. Con el reloj en marcha, cada segundo a velocidad normal equivale a un minuto de simulación. **Espacio** pausa. **1**, **2** y **4** cambian el ritmo. Con **Próximo aviso** podés avanzar un tramo tranquilo. El reloj queda en pausa y te explica por qué frenó.
4. Ante un déficit, pausá y elegí un sector en el mapa. Leé el margen previsto. **Limitado** cubre la mitad de los usuarios. Alterná restricciones para repartir la espera y devolvé el suministro de a poco. Podés operar en pausa.
5. Una avería requiere una cuadrilla. Revisá viaje, reparación y disponibilidad. Cuando el equipo termine, volvé al sector y reconectalo. Una inspección de cuadra y una reparación de sector atienden problemas distintos.
6. **G** abre la misión y el encargo. Si se resuelve la primera consigna, seguí cuidando el servicio hasta el relevo. Incluso al perder una misión puede aparecer una forma de compensar a los vecinos.
7. Al cierre, revisá el puntaje, la repetición por sector, las tapas y las promesas. Podés seguir, repetir el mismo escenario o probar otra variante. Cuando completás los seis episodios se abre el [fin del verano](docs/FINAL.md).

## Las seis guardias

| Guardias | Misión principal | Encargo vecinal |
| --- | --- | --- |
| 01 · Diciembre | Superar la primera restricción hasta las 15:48 sin cortes automáticos. | Conservar el frío en el Mercado del Norte. |
| 02 · Navidad | Mantener al menos un 90 % de cobertura al llegar las doce. | Dar luz a la sobremesa del club del Sur. |
| 03 · El cerro | Reparar las averías y entregar los siete sectores a pleno a las 23:00. | Sostener un refugio en la zona de Yerba Buena que más esperó. |
| 04 · El clásico | Evitar el apagón total y mantener la reserva hospitalaria de 19:00 a 20:45. Alcanzar un 55 % de cobertura durante al menos 90 de los 105 minutos y reconectar las averías de la previa. | Mantener iluminada la salida del Monumental en Norte y Centro. |
| 05 · Madrugada | Verificar el reclamo de Lili y resolver el daño, si lo hay. | Dar luz a las paradas de la Mate de Luna. |
| 06 · El Bracho | Llegar a las 06:00 con los siete sectores a pleno y margen suficiente. | Sostener al mismo tiempo el hospital y las bombas de agua. |

Los encargos suman minutos efectivos de servicio a partir de su activación. Cuando piden dos sectores, ambos deben cumplir el mínimo en el mismo minuto. La ficha muestra barrios, nivel requerido, tiempo acumulado y plazo. Una interrupción pausa la cuenta. Al perder la misión en Diciembre, Navidad o el clásico, el encargo se adapta para recuperar un sector perjudicado. La misión original conserva su resultado. El detalle, las excepciones y los criterios para el relevo están en [Objetivos y memoria de la ciudad](docs/OBJETIVOS-44.md).

## Qué cuesta una decisión

**Potencia y continuidad.** El margen compara el aporte con la demanda atendida, incluidos los picos de arranque. La protección acumula sobrecarga y actúa a los 20 minutos. Recuperar margen descuenta dos minutos del contador por cada minuto jugado. Para el puntaje hay cinco minutos de tolerancia acumulada por guardia. Después importan la duración y la magnitud del déficit. Si hay 80 MW para una carga de 100 MW, en ese minuto el agua y el hospital solo reciben el 80 % de lo que les asignaste y la confianza se calcula con esa misma proporción de cobertura. Cuando recuperás el margen, las reservas vuelven a su ritmo normal. En un apagón total sostenido, Equidad vale cero. Ver [reglas del puntaje](docs/BALANCE-42.md) y [resultados de la v4.4](docs/BALANCE.md).

**Energía.** En **E** podés consultar los aportes regionales y usar un único refuerzo de 5 MWh. Elegí entre 15 MW durante 20 minutos o 5 MW durante una hora. En El Bracho la reposición es escalonada. El [modelo de generación](docs/FUENTES.md) explica qué partes son licencias del juego.

**Agua y hospital.** Cada llamada detiene el reloj. Compará el efecto eléctrico, los cambios de confianza y la reserva que queda al aceptar cada propuesta. Al 30 % o menos aparece un aviso de nivel crítico. En catorce llamadas las condiciones pueden cambiar con la semilla o el calor inicial. Podés repetirlas en las mismas condiciones. Ver [Decisiones y balance de la radio](docs/DECISIONES-44.md).

**Operación avanzada.** Puede sobrar potencia en la ciudad mientras una estación empieza a calentarse. Abrí **U** y elegí **Practicar** para ensayar sin tocar tu partida. Vero calcula traspasos, pares de maniobras, uso del grupo y rearme. En Madrugada y El Bracho hay una restricción temporal local. El diagrama indica estación, causa, capacidad y hora de recuperación. Ver [red](docs/RED.md) y [práctica avanzada](docs/UNIFILAR-VERO.md).

**La ciudad y la casa.** Un reclamo atendido, una promesa al aire o un encargo cumplido pueden cambiar la confianza inicial de la guardia siguiente si aceptás el relevo. El chat de Mamá y Fede afecta el vínculo familiar y puede dejar un recuerdo privado en la guardia siguiente. El contenido del grupo queda fuera de la prensa. Ver [Familia](docs/FAMILIA.md), [Teléfono](docs/TELEFONO.md), [Cuadrillas](docs/CUADRILLAS.md), [Crisis urbanas](docs/CRISIS.md) y [La calle](docs/CALLE.md).

## Qué significan las siglas

Abrí **Créditos** desde la portada o **Teléfono → Prensa → Entrevistas** durante la guardia y tocá **¿Qué significan las siglas?**. En las cuatro fichas se resaltan las letras que forman cada nombre.

| Sigla | Nombre ficticio | Función en la historia |
| --- | --- | --- |
| EDETA | Empresa Distribuidora de Excusas y Tarifas Altas | Lleva la luz a cada cuadra y la boleta a cada casa. |
| TRANSNOHAY | Transportadora del Noroeste «Hay que esperar» | Recibe la energía y la reparte por la región. |
| TRANSENERO | Transporte de Energía en Receso Obligatorio | Maneja la red nacional de alta tensión. Se toma el verano. |
| ERSIESTA | Ente Regulador de la Siesta Tucumana | Controla el servicio y pone el sello a los reclamos. |

Con cualquiera de los tres diarios, entrevistá a una empresa y seguí las derivaciones hasta volver al primer vocero. Al llevar las tres respuestas al ERSIESTA recibís una constancia con el recorrido de tu llamada. Si vas directo al ente, te atiende sin ese trámite. Las declaraciones se basan en el parte público. La ronda es opcional, deja en pausa la guardia y conserva el puntaje.

## Atención, radio y ayuda

- **Próximo aviso** procesa la simulación minuto por minuto. Se detiene ante peligros, averías, servicios comprometidos, llamados, mensajes importantes y plazos. No da órdenes por vos. Leé el motivo de la pausa antes de reanudar.
- **R** abre el registro. Las alertas pendientes conservan prioridad y los mensajes cotidianos pueden leerse agrupados. **T** abre el teléfono y **F** el grupo familiar. Los indicadores de lectura son independientes.
- **V** abre una cuadra, **C** muestra el tránsito y **L** lista los sectores. **Esc** cierra el panel actual cuando no hay una respuesta obligatoria.
- En **☰** podés regular o silenciar las 55 grabaciones de Vero, repetir el recorrido y ajustar sugerencias, movimiento y pausa automática. A 2× o 4×, si la ayuda y la pausa de emergencia están activas, Vero detiene el reloj cuando detecta un nuevo déficit o calentamiento de una estación.

Ver [Reloj, radio y controles táctiles](docs/RITMO-44.md), [práctica inicial](docs/PRACTICA.md) y [voz de Vero](docs/VERO-43.md).

## Campaña y guardados

- Hay un turno en curso por episodio. La portada busca el guardado reciente. Si ya terminaste y no hay guardado en ese episodio, ofrece el siguiente. La campaña permite jugar en cualquier orden.
- Ganás una estrella por cerrar la guardia, dos por completar la misión y tres si además llegás a 83 puntos en Brava o 85 en Normal y Tranquila y entregás todos los sectores a pleno. El encargo da una consecuencia adicional y no te quita estrellas.
- **Tranquila, Normal y Brava** tienen marcas separadas para **Simple y Avanzado**. Cada combinación admite hasta 18 estrellas. El histórico reúne la mejor marca por episodio y conserva las anteriores a la v4.4, cuya categoría se desconoce. El epílogo recuerda los últimos seis informes.
- **Repetir igual** conserva semilla, dificultad, modo y relevo. **Nueva variante** cambia la semilla. Dos variantes pueden compartir algún incidente por azar.
- **Portada → Ajustes → Copias de la campaña** permite exportar y restaurar el progreso en JSON. También podés exportarlo durante la guardia desde el menú. La importación valida el archivo y pide confirmación antes de reemplazar el conjunto de guardados y marcas. Guardá una copia antes de cambiar de dispositivo.
- El juego usa el almacenamiento del navegador. Si otra pestaña actualiza el turno, la copia que quedó atrasada se pausa. Para evitar conflictos con ediciones anteriores, cerrá la versión vieja antes de seguir en la nueva. Ver [compatibilidad](docs/GUARDADOS.md).

## Guía para quien continúe el desarrollo

El [manual de desarrollo](docs/MANUAL.md#desarrollo) reúne los comandos para instalar herramientas, compilar, ejecutar pruebas y verificar el portátil. El [motor](docs/MOTOR.md) debe conservar reglas deterministas, órdenes con previsión y validación al recuperar turnos.

| Área | Ubicación | Qué conviene preservar |
| --- | --- | --- |
| Simulación | `src/core/` | Una misma semilla, relevo, reglas y órdenes producen la misma partida. |
| Argumento y territorio | `src/content/tucuman/` | Episodios, sectores, plazos, reclamos, pedidos, memoria, equipos, voces y prensa se definen como contenido de la ciudad. |
| Campaña | `src/campaign.ts`, `src/session.ts`, `src/saves/` | Conservar marcas previas y comprobar la compatibilidad de los turnos. |
| Ayuda y tiempo | `src/coach/`, `src/rhythm/` | Dar pistas sobre información disponible. El salto no consulta el guion futuro para elegir una orden. |
| Presentación | `src/App.vue`, `src/dialogs/`, `src/Dialogs.vue` | Foco y teclado, controles cómodos, alertas visibles y texto para cada intervención de voz. |
| Ciudad y mapa | `src/geo/`, `src/terrain/`, `tools/geo/` | Mantener la atribución cartográfica y distinguir sectores de juego de límites reales. |

Para agregar otra ciudad todavía habrá que registrar su mapa, presentación y catálogo, y preparar sus propias historias y reglas locales. El producto actual ofrece Tucumán. El [seguimiento](docs/ESTADO-44.md) distingue las correcciones de las decisiones de diseño y las limitaciones pendientes.
