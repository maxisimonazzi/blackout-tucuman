> Archivo de la v4.3. Para jugar o desarrollar usá la [guía vigente](../GUIA.md).

# BLACKOUT · ¿A vos ya te volvió?

**Guía principal de diseño y desarrollo · Edición Tucumán · v4.3 · La voz de Vero**
**Ciudad** San Miguel de Tucumán y Yerba Buena · **Campaña** Seis guardias · **Formato** Juego web individual, en español rioplatense, con pausa y guardado local.

> «Acá en la otra vereda volvió. En esta cuadra todavía estamos a oscuras».

Quien reciba este documento tiene que poder explicar una partida, programar sus reglas y decidir si un cambio ayuda al juego. Las secciones 1 a 13 explican el juego base y la primera guardia. Las secciones 14 a 19 presentan la campaña. Las secciones 20 a 26 definen la tercera edición. Las secciones 27 a 32 describen la v4.0. **La sección 33 explica la ayuda de Vero. La sección 34 recoge las reglas vigentes de puntaje y guardado.** Las cifras del escenario sirven para jugar. El juego no representa el funcionamiento efectivo de empresas, instalaciones ni personas reales.

## 1. El papel del jugador

**Edición vigente.** Las reglas actuales se resumen en la sección 34 y la ayuda hablada en la 35. Consultá [los resultados de los jugadores simulados](VERO-43.md) y [el balance del puntaje](BALANCE-42.md).

El 23 de diciembre a las 13:30 te hacés cargo de una guardia metropolitana ficticia. Hay calor, heladeras llenas para las fiestas y una tormenta que se anuncia sobre el cerro. Desde la central ves la ciudad completa, recibís mensajes y decidís qué hacer con la potencia y las cuadrillas disponibles. La guardia termina a las 03:30 del día siguiente.

Cada decisión tiene dos lecturas. Desde arriba, apagar un sector devuelve margen a la red. A nivel de calle, puede parar las bombas de agua, dejar un edificio sin ascensor o hacer que un hospital use sus reservas. La escena final vuelve a la escala de esa primera cuadra.

La pregunta que debe aparecer durante la partida es **a quién le devuelvo la luz ahora y qué le va a pasar al resto si lo hago**. La respuesta cambia con los minutos. Un buen turno cuida servicios, reparte el costo de las restricciones y recupera el suministro de forma sostenida. El jugador siempre llega al informe, incluso si perdió el control de la red.

## 2. El tablero y la fantasía visual

El mapa ocupa la pantalla. El oeste arranca en las laderas de San Javier. Yerba Buena se reconoce por el verde y el eje Aconquija. Hacia el este, Mate de Luna lleva a la trama densa de la Capital, al parque 9 de Julio y al río Salí. El norte queda arriba. La diferencia de densidad, los parques, las curvas del río, el trazado de las avenidas y las luces de las calles tienen que orientar incluso sin etiquetas.

La vista de despacho traduce la energía a luz ámbar sobre azul profundo. Es una convención cartográfica también durante la siesta. La temperatura, la hora, las sombras y el tiempo atmosférico indican el paso de las horas. En un corte se apagan las manzanas correspondientes. Siguen visibles las calles, los límites y las referencias necesarias para recuperar la zona. Los vehículos, los destellos y la lluvia dan vida al plano sin tapar los textos.

**Dos capas distintas** comparten coordenadas geográficas.

- La base geográfica se obtiene de cartografía real. Conservar la relación espacial de calles, parques y municipios. Usar un recorte urbano continuo, incluyendo contexto alrededor del área jugable. Rotular lugares como el parque Percy Hill, la plaza Independencia, los estadios de Atlético y San Martín, el parque Guillermina y el parque 9 de Julio. Ajustar la cantidad de rótulos al zoom. Las referencias sirven para ubicarse y ofrecen una nota breve al seleccionarlas.
- La simulación agrupa el tejido urbano en siete sectores ficticios. No modelar circuitos ni dependencias reales de infraestructura. Cada zona tiene una posición de selección, un área de influencia, usuarios, potencia y una función para la partida. El exterior queda como contexto.

| Sector de juego | Identificador | Decisión que propone |
| --- | --- | --- |
| YB Oeste | `yerba` | Una avería hacia el cerro puede demorar a una cuadrilla durante el temporal. |
| YB Este | `marcos` | Villa Marcos Paz y alrededores. Conviene anticipar el aumento de demanda residencial al atardecer. |
| Oeste | `oeste` | El bombeo sostiene la reserva de agua compartida. |
| Norte | `norte` | La continuidad sanitaria depende del respaldo durante cortes largos. |
| Centro | `centro` | Los comercios consumen durante la siesta. Limitar aquí libera mucha potencia. |
| Sur | `sur` | Muchas familias comparten el costo de una restricción prolongada. |
| Este | `este` | La menor carga permite una recuperación temprana. También consume margen. |

**Criterio para leer las zonas.** Los contornos de San Miguel de Tucumán y Yerba Buena y los ejes de las calles proceden de [OpenStreetMap](https://www.openstreetmap.org/copyright). Para que el jugador pueda orientarse, los límites interiores siguen avenidas y calles, con prolongaciones en los tramos sin traza. Un sector puede abarcar varios barrios. Las siete agrupaciones y sus servicios son una decisión de diseño. Evitar inferir de ellas fronteras catastrales o tendidos eléctricos.

En **Explorar mapa** hay tres vistas. Lugares señala 15 puntos de referencia. Sectores muestra las siete áreas jugables. Distritos SMT permite consultar, con su propia numeración, los [20 distritos del Presupuesto Participativo municipal](https://presupuestoparticipativo.smt.gob.ar/distritos). Cambiar de vista conserva las reglas y el progreso de la partida.

- **Centro** sigue el [área central de las cuatro avenidas](https://www.arq.unne.edu.ar/cuaderno-urbano-nro-30-3/). La línea amarilla sigue Sarmiento al norte, Roca al sur, Mitre y Alem al oeste, Avellaneda y Sáenz Peña al este. El sector contiene las plazas Urquiza, Independencia y San Martín. El parque 9 de Julio queda en Este.
- **Microcentro** aparece dentro del Centro en celeste discontinuo. Adoptamos la [delimitación de 54 manzanas](https://www.lagaceta.com.ar/nota/979688/opinion/gran-capital-implora-identidad.html) entre Santiago del Estero, General Paz, Salta–Jujuy y Virgen de la Merced–Las Heras. Al compararlo con el distrito 10 se ve por qué el área central y los distritos municipales se dibujan por separado.
- **Norte, Oeste, Sur y Este** reparten el resto de la Capital. Siguen los corredores Belgrano–Sarmiento, Mitre–Alem, Juan B. Justo–Avellaneda–Sáenz Peña y Kirchner–Roca–Pedro Miguel Aráoz hasta los bordes del municipio.
- **YB Oeste y YB Este** se dividen sobre el eje Pedro Maderuelo–Solano Vera. En YB Este se destaca el casco histórico de Villa Marcos Paz según el [Código de Ordenamiento Urbano, art. 81](https://yerbabuena.gob.ar/wp-content/uploads/2026/03/COU-2025.pdf#page=41). Se mantienen las dos áreas jugables al acercarse al casco.

El control de calidad debe comprobar la continuidad de los contornos, las superficies y la posición de las referencias a ambos lados de las avenidas. Una división por mera cercanía a los marcadores rompería esta relación con la ciudad.

## 3. Una partida de principio a fin

1. **Reconocer la ciudad.** La primera pantalla deja ver el mapa activo, el objetivo, la hora y el botón para entrar de guardia. Se puede recorrer antes de empezar. Si hay una partida guardada, se ofrece continuar o empezar de nuevo con confirmación.
2. **Leer el margen.** Al iniciar, el reloj avanza. La radio introduce la guardia. Hay tiempo para seleccionar una zona, ver qué consume y conocer los mandos. La primera alerta importante tiene que indicar una acción posible.
3. **Contener el déficit.** La restricción regional llega a las 14:25. El jugador administra la potencia que recibe. Puede limitar sectores, rotar interrupciones y aceptar decisiones excepcionales. La demanda sin atender sigue visible. Superar el límite sostenidamente tiene consecuencias.
4. **Recuperar sin precipitarse.** La potencia vuelve en etapas. Equipos que arrancan juntos producen un pico temporal. Conviene mirar el costo previsto antes de restituir, conectar una zona y aguardar que baje el pico.
5. **Preparar la noche.** Cambia la demanda. La guardia recibe mensajes de comerciantes, vecinos y servicios. Las decisiones tienen ventajas, costos y un resultado observable. El historial conserva lo que pasó.
6. **Responder a la tormenta.** Cerca de las 23:00 aparecen averías locales. La potencia disponible ya no resuelve todo. Hay dos cuadrillas, trabajos que compiten por ellas y tiempos de viaje y reparación.
7. **Llegar a la última cuadra.** Un reclamo tardío pone a prueba la reserva de personal. Una avería reparada requiere revisar si se puede restituir el servicio. El tiempo acumulado sin luz sigue pesando.
8. **Entregar el turno.** A las 03:30 el reloj se detiene. Una portada ficticia y el informe explican los resultados y muestran el sector peor atendido. Se permite volver a jugar y comparar con la mejor marca local.

El guion condensa sucesos de varios días en una sola guardia. Los puntos de giro son reproducibles. Las consecuencias de las elecciones y las zonas que quedaron a oscuras varían según el jugador.

## 4. Ritmo y controles

La primera guardia tiene **840 minutos simulados**. A velocidad normal pasa un minuto de juego por segundo activo, unos 14 minutos sin contar pausas. Ofrecer pausa, ×1, ×2 y ×4. Una decisión pendiente, un diálogo de ayuda o la pérdida de visibilidad de la pestaña deben detener el avance. Volver de una pausa no puede consumir tiempo atrasado.

- Arrastrar para mover el mapa. Rueda, gesto de pinza o botones para acercar y alejar. Un mando repone el encuadre de las dos ciudades.
- Seleccionar una zona desde el plano o desde una lista accesible. El panel identifica su estado, usuarios, carga, costo de reconexión, servicio especial, tiempo sin luz y acciones disponibles.
- Cambiar de vista para distinguir suministro, intervención de cuadrillas y puntos de referencia. Las capas no cambian el cálculo.
- Espacio pausa o reanuda. Las teclas 1, 2 y 4 fijan la velocidad. Escape cierra la vista secundaria cuando se puede salir. Respetar el foco de botones y diálogos.
- T abre el teléfono. U muestra el unifilar en avanzado. L abre los sectores y R, los últimos partes. M conmuta el sonido. Para ver el pronóstico, tocá el paisaje de la bandeja del teléfono.
- Los cambios de operación se admiten en pausa para planificar. Ningún minuto avanza mientras se elige una respuesta narrativa. No ejecutar una orden bloqueada y explicar el motivo.

## 5. Reglas de energía y averías

El motor trabaja con pasos enteros de un minuto y magnitudes en MW, minutos, usuarios y porcentajes. La presentación redondea. La simulación conserva precisión. Se trata de un modelo estratégico simplificado.

| Magnitud | Regla |
| --- | --- |
| Demanda solicitada | Carga base de la zona multiplicada por el perfil horario y el efecto del calor. Incluye a quienes están esperando la restitución. |
| Potencia disponible | Aporte regional del capítulo, con los cambios temporales concedidos por el relato. |
| Potencia tomada | Suma de la demanda atendida de cada zona y los picos temporales de restitución. |
| Margen | Potencia disponible menos potencia tomada. Si queda negativo, comienza una cuenta visible de sobrecarga. |
| Modo | Pleno, limitado o corte. Limitar atiende una parte de la carga. Una avería deja el sector sin suministro cualquiera sea el modo pedido. |
| Reconexión | Subir el modo añade un pico transitorio proporcional a la parte que vuelve. Se disipa con los minutos. Alternar mandos no debe borrar el costo. |
| Protección | Un exceso sostenido provoca una desconexión automática y un aviso. El contador baja cuando hay margen. Se debe poder recuperar el sistema sin reiniciar la partida. |
| Avería local | Requiere una cuadrilla. Enviar el equipo lo ocupa hasta terminar su tarea. Impedir duplicados, tiempos negativos y trabajos sin falla. |
| Reparación | Libera al equipo y deja la zona lista para revisar y reconectar. Reparar y energizar son decisiones separadas. |

**Ejemplo didáctico.** Hay 36 MW libres y una zona apagada pide 32 MW. Con un pico ilustrativo del 25 % necesita 40 MW durante el arranque. El modo limitado deja margen para que el pico se disipe antes de completar la restitución. La interfaz debe mostrar el costo antes del clic.

## 6. Ciudad, personas e información

El bombeo hace subir el agua disponible. Con poca alimentación, las reservas bajan y la ciudad empieza a sufrir falta de presión. La reserva sanitaria cubre interrupciones en el sector hospitalario y se recupera cuando vuelve la alimentación. La confianza responde a la cobertura, los problemas de los servicios y las elecciones públicas. Todos los indicadores se acotan entre 0 y 100.

Cada minuto sin atender una fracción del sector suma esa fracción a sus minutos equivalentes sin servicio. Un minuto al 50 % equivale a medio minuto de corte completo. Ponderar por usuarios al calcular el promedio metropolitano. Mantener también el peor sector para que sacrificar siempre el mismo tenga un costo.

**Radio y mensajes.** Cada entrada indica hora, origen y texto. Distinguir una alerta, una novedad operativa y una conversación. Evitar repetir el mismo aviso cada minuto. El humor se reserva para situaciones cotidianas. Las voces son personajes inventados y ningún texto se atribuye a una empresa real. Ejemplo de decisión de diseño, con efectos que deben anunciarse antes de elegir, es pedir ahorro voluntario a los comercios o aceptar el costo social de limitar el consumo por más tiempo.

## 7. Evaluación del turno

Objetivo de diseño para el informe, en una escala de 0 a 100. Medir el desempeño a lo largo del turno, además de la foto final.

| Dimensión | Peso | Qué recompensa |
| --- | ---: | --- |
| Servicios esenciales | 30 | Que la población conserve atención y respaldo durante el turno. |
| Continuidad | 25 | Menos tiempo sin luz por usuario y menos consumo sin respaldo. |
| Equidad | 15 | Repartir los cortes. La nota queda limitada por el servicio efectivamente sostenido. |
| Agua | 10 | Sostener reservas y evitar períodos de presión crítica. |
| Red | 10 | Evitar disparos, atender averías y reducir la duración y la magnitud del déficit. |
| Confianza | 10 | Cumplir compromisos y tomar decisiones públicas coherentes. |

Una guardia excelente debería ser alcanzable con buena administración. Quedarse mirando tiene que producir un resultado claramente peor. Una falla generalizada debe dejar margen para remontar. Mostrar el puntaje, sus componentes y el nombre del sector con más minutos perdidos. El cierre incluye una noticia relacionada con lo que pasó.

## 8. Dirección de arte, sonido y accesibilidad

El mapa es el protagonista. La marca BLACKOUT, el reloj, el estado de la red y las acciones tienen prioridad. Usar tipografía compacta para títulos, números tabulares para instrumentos, fondo azul carbón y amarillo de alta visibilidad para la acción principal. Separar estados normales, restricciones y fallas mediante símbolos y texto además del color. El contraste tiene que resistir luces, lluvia y zoom.

Diseñar para monitor y notebook y permitir operar todo en un teléfono. En una pantalla angosta, reemplazar columnas por paneles inferiores y dejar espacio para volver al mapa. Controles con nombres accesibles, teclado, foco visible y alternativa a gestos. Reducir movimiento con la preferencia del sistema. Sonidos de confirmación, radio y alerta breves, con silencio accesible. No depender del audio para entender una emergencia.

## 9. Arquitectura y contratos

Separar cuatro responsabilidades. El motor debe poder completar un turno en una prueba sin navegador.

| Área | Contrato |
| --- | --- |
| Motor | TypeScript sin DOM. Recibe ciudad, historia, estado y órdenes. Devuelve un estado serializable, indicadores y eventos. No conoce el nombre de una avenida ni contiene textos de un episodio concreto. |
| Contenido | Una ciudad contiene identificadores, geografía, funciones de las zonas y consumos. Una historia declara duración, clima, oferta, avisos, elecciones y averías. Los eventos apuntan a identificadores validados. |
| Representación | La cartografía transforma coordenadas en píxeles, gestiona cámara y dibuja luces, límites y referencias. Recibe un resumen de estados. El render nunca decide una avería. |
| Aplicación | Vue y TypeScript. Gestiona reloj, órdenes, sonido, paneles, ayuda, foco, persistencia y final. Vite empaqueta los recursos locales. |

Usar una sola fuente de verdad por partida. Ante un comando, validar destino y estado antes de modificarlo. En cada minuto aplicar eventos una sola vez, resolver vencimientos, actualizar carga, protecciones, reservas y estadísticas, y comprobar el cierre. Una elección debe interrumpir también la reproducción acelerada. La misma secuencia de órdenes en los mismos minutos debe reproducir el resultado.

Guardar versión del formato, ciudad, episodio, minuto, estado de las cuadrillas, efectos activos, elecciones, historial y estadísticas. Volver a cargar en pausa. Ignorar con aviso las partidas incompatibles o dañadas. Conservar la mejor puntuación por episodio. Los recursos necesarios para jugar quedan locales, con caché para partidas posteriores sin conexión.

## 10. Agregar otra ciudad u otra historia

1. Para otra ciudad, elegir un identificador estable, un área de encuadre y una proyección común. Preparar calles, áreas verdes, agua, puntos de referencia y créditos verificables.
2. Definir sectores de juego, áreas, centros, usuarios, cargas, perfiles y funciones. Comprobar que las áreas coincidan con las luces. El mapa de fondo y la red jugable pueden evolucionar de manera independiente.
3. Para otra historia en la misma ciudad, reutilizar la geografía. Definir un episodio con título, hora de inicio, duración, curvas de clima y disponibilidad, eventos identificables, decisiones y desenlaces.
4. Registrar la combinación disponible. Comprobar que las órdenes, eventos y objetivos referencien sectores existentes y que el episodio pueda terminar. Un contenido incompatible debe producir un diagnóstico comprensible.
5. Probar una guardia pasiva y una activa. Ajustar en los datos hasta que cada alternativa implique un costo comprensible. Una regla nueva, como almacenamiento para Puerto Cero, se introduce con su propio estado y pruebas, sin condicionar el motor a un nombre geográfico.

## 11. Criterios para dar por jugable una entrega

- Sin interacción se ve una ciudad reconocible y se entiende cómo comenzar. El mapa permite llegar desde Yerba Buena al Salí y volver al encuadre inicial.
- Un cambio de suministro modifica al mismo tiempo las luces, el tablero y la ficha de zona. El jugador puede comprobar el motivo de un corte.
- La única manera de reparar una avería es usar los recursos apropiados. Hay momentos con más trabajo que equipos.
- Elegir una respuesta produce un efecto verificable. No se repite al guardar, reabrir o acelerar.
- Una prueba automática cubre déficit, protección, reconexión, despacho, reserva, puntuación y fin de turno. Otra usa datos distintos de los de Tucumán.
- En el navegador se comprueban el inicio, la cámara, los modos, los controles, el guardado, el informe y una nueva partida. Verificar la pantalla de teléfono y el funcionamiento offline.

## 12. Juego base y evolución

**Primera entrega.** Un episodio completo en la zona urbana de San Miguel y Yerba Buena. Siete sectores, dos cuadrillas, cambios de demanda y oferta, servicios, calor, tormenta, decisiones, mapa navegable con referencias, guardado y cierre.

### Funcionamiento de la versión jugable

Abrir `Jugar.html` directamente en el navegador. El archivo contiene mapa, fuentes, gráficos, programa y sonido. La versión para servidor está en `dist/`. Cada ubicación guarda sus propios avances en el navegador. Iniciar una partida nueva reemplaza la anterior tras confirmar. La mejor marca se conserva por episodio, dificultad y modo. Cada fecha tiene su propia partida en curso.

La primera guardia reúne cuatro decisiones de dos alternativas y cuatro titulares posibles. En campaña se sortean los horarios de averías y puede aparecer una adicional. El primer déficit detiene la simulación si el margen sigue negativo después de elegir. El modo limitado atiende al 50 %. La protección se dispara a los 20 minutos de sobrecarga acumulada. Cada minuto con margen recupera dos de ese contador. El pico máximo es del 25 % y cae a cero en 15 minutos. Tras reparar hay que dar la orden de reconexión. El puntaje y los usuarios pendientes determinan el titular del cierre.

El mapa se dibuja con Canvas 2D y relieve sombreado. Las cuadras, las luces, el tránsito y el clima son una interpretación artística que cambia con la partida. Las voces de la ciudad llegan como mensajes escritos, con ambiente de central, señales sonoras y una apertura de radio en audio por episodio. En una zona abierta, **Ver límites** la encuadra sin detener la guardia. En el menú, **Explorar mapa → Sectores → Centro** permite identificar las avenidas sin presión de tiempo.

### Relevo para quien continúe el proyecto

1. Leer esta guía y jugar una guardia completa. Consultar `README.md` para iniciar el entorno y `docs/MOTOR.md` para los cálculos exactos, el formato de las órdenes y el guardado.
2. En `src/content/tucuman/`, los archivos `city.ts`, `guardia.ts` y `map.ts` definen ciudad, episodio y presentación geográfica respectivamente. Registrar nuevos episodios en `src/content/index.ts` y mapas nuevos en `src/geo/index.ts`. El enlace `?episodio=guardia-diciembre` selecciona esta historia.
3. Para regenerar contornos o cambiar el relieve, seguir `tools/geo/README.md` y `src/terrain/README.md`. El material ya procesado está en `public/geo/`. El motor de reglas puede probarse sin abrir un navegador.
4. Ejecutar `npm test` y `npm run build`. Comprobar el archivo portátil y la versión web, la persistencia tras recargar, las tres vistas del plano y un turno completo. Al modificar los datos de una ciudad, revisar los puntos de referencia con `tests/geography.test.ts`.

**El turno visto desde cada sector.** En el informe, abrir **Repetición por sector**. Se puede recorrer minuto a minuto o reproducir el turno acelerado. Cada línea distingue suministro pleno, limitado y cortado. La radio muestra el último aviso de ese momento. El total de la derecha conserva el tiempo equivalente de corte de la guardia entera. Para comparar estrategias, revisar primero el tramo con más rojo, luego la duración de las restricciones del sector más postergado.

**Fuera de alcance por ahora.** Inversiones plurianuales, otras ciudades, edificios icónicos modelados individualmente y recorridos físicos de vehículos de emergencia.

## 13. Referencias de contexto

La cartografía de control son los planos provinciales de [San Miguel de Tucumán](https://rides.producciontucuman.gob.ar/wp-content/uploads/2025/05/Municipio-de-San-Miguel-de-Tucuman.pdf) y [Yerba Buena](https://rides.producciontucuman.gob.ar/wp-content/uploads/2025/05/Municipio-de-Yerba-Buena-Prov.-de-Tucuman.pdf). Los [distritos del Presupuesto Participativo](https://presupuestoparticipativo.smt.gob.ar/distritos) ofrecen contexto barrial. El mapa de la partida debe acreditar su fuente de geometría efectiva.

Como inspiración narrativa sirven [el corte en el oeste del 19 de diciembre](https://www.lagaceta.com.ar/nota/1167687/sociedad/edet-confirmo-se-restablecio-servicio-electrico-yerba-buena-oeste-capital.html), [los comunicados sobre el apagón regional del 23](https://www.lagaceta.com.ar/nota/1168206/sociedad/colapso-tension-masivo-corte-luz-afectan-tucuman-otras-provincias-noa-se-sabe-situacion.html), [la madrugada sin luz](https://www.eltucumano.com/noticia/actualidad/329814/nuevos-cortes-miles-de-tucumanos-pasaron-gran-parte-de-la-madrugada-de-este-jueves-sin-luz) y [el efecto del corte sobre los pozos de agua](https://www.eltucumano.com/noticia/actualidad/329817/tras-los-cortes-de-luz-la-sat-dio-un-informe-sobre-el-servicio-de-agua-en-san-miguel-de-tucuman). Las causas y responsabilidades reales quedan fuera del argumento.

## 14. Dirección de la campaña · ¿A vos ya te volvió?

La campaña cuenta un verano desde la misma mesa de despacho. La ciudad cambia de ánimo. A la siesta preocupan las heladeras, a la noche las mesas familiares en la vereda y después de la tormenta, el agua que no sube al tanque. Al terminar un episodio, la próxima guardia recibe parte de las consecuencias. Cada episodio también se puede probar por separado.

Una luz en el panel indica lo que sabe la central. Un mensaje acerca lo que vive la cuadra. La tensión entre esas dos cosas sostiene la historia. El jugador debe tener al menos una ocasión de dudar del tablero, atender una denuncia que parecía menor y escuchar después cómo terminó.

| Guardia | Escena y decisión distintiva |
| --- | --- |
| 01 · La guardia de diciembre | Calor, restricción regional y tormenta. Aprender a rotar, sostener el agua y responder al primer reclamo. |
| 02 · Navidad a oscuras | En Nochebuena sube la demanda antes del brindis. Los comerciantes, las familias y las guardias médicas piden prioridades distintas. |
| 03 · El cerro desapareció | San Javier desaparece detrás de la lluvia. Un pronóstico incierto y demoras de viaje hacen costoso mandar los dos equipos al mismo lado. |
| 04 · El partido del año | El clásico reparte la atención entre el Monumental y La Ciudadela. La salida y el regreso a casa cambian el consumo. |
| 05 · La madrugada | Cuadrillas cansadas, pocos testigos y llamadas que contradicen los indicadores. El jugador decide cuándo creerle a una cuadra. |
| 06 · BLACKOUT | Se pierde el aporte. Hay que reconstruir el servicio por etapas, conservar reservas y cerrar las historias de los vecinos. |

**Personajes.** Beto habla desde el Sur, Rocío desde Marcos Paz y Marta desde las galerías del Centro. Vero despacha, la guardia sanitaria pide combustible, la radio busca un parte y los equipos cuentan lo que vieron. Cada voz debe tener un interés y un modo de hablar propios. Usar voseo argentino, frases cortas y humor de situación. El acento, la pobreza y la necesidad de atención médica nunca son el remate. La Mate de Luna, el cerro, una mesa bajo la galería, el sánguche de milanesa y los dos estadios aparecen cuando aportan información o recuerdan consecuencias. Evitar disfrazar un diálogo genérico con modismos.

## 15. Teléfono, radio y la última cuadra

El teléfono del operador es parte del juego. Abre con un botón y pausa el reloj. Reúne conversaciones de vecinos, reclamos, avisos de las cuadrillas, partes y la radio local. Permite volver a una zona, distinguir novedades, leer una transcripción y reproducir audios. Hay humor gráfico original y noticias que dependen de la situación. Las llamadas con decisiones detienen la partida, ofrecen al menos dos respuestas y muestran sus consecuencias. Los comunicados contradictorios pertenecen a entidades ficticias. Nada se envía a otras personas ni se requiere una cuenta.

**La última cuadra.** Una denuncia entra aunque la central pueda mostrar suministro normal. El punto afectado es más pequeño que un sector. Destinar un equipo para verificarlo ocupa un recurso que puede hacer falta en otra parte. Hasta recibir el parte no se sabe si hubo un problema persistente o si la luz ya volvió. Una falla local puede necesitar más trabajo. La radio debe informar el resultado y el cierre recordar lo que pasó. Si el sector mayor está cortado, la verificación de la cuadra no devuelve el servicio al resto de la zona. Evitar descontar dos veces a los usuarios. Esta mecánica mide atención al reclamo y confianza, separadas del indicador agregado de cobertura.

**Tu palabra al aire.** Una vez por guardia, si queda al menos una hora, en la ficha de un sector cortado o limitado y libre de avería aparece **Prometer luz en una hora**. Al confirmar con **Salir al aire** empieza una cuenta regresiva de 60 minutos simulados. La radio vuelve a avisar a diez minutos del vencimiento. El sector debe estar al 100 % al cumplirse la hora, después de las protecciones y averías de ese minuto. El resultado vale +8 o −8 de confianza. Una reconexión anticipada seguida de un nuevo corte puede hacer fallar la promesa. Una reconexión tardía deja registrado el incumplimiento. La promesa aparece en el plano, el teléfono y el informe.

**FM del Parque.** Cada guardia tiene su propia ilustración y su apertura de unos 6 a 12 segundos. Entrá en **Teléfono → Radio** y tocá reproducir. Se puede leer la transcripción con el sonido apagado. Las llamadas narrativas y los mensajes son texto. La radio ficticia usa audio generado con Sound. Las tomas 02 y 03 tienen un timbre masculino y las demás una locutora. El voseo es argentino y queda por afinar la tonada local.

## 16. Dos niveles de operación

En **simple** se conservan los controles de suministro, la recuperación escalonada, las protecciones generales y el despacho. En **avanzado** se suma un diagrama unifilar jugable de una red inventada. Muestra aportes, líneas, subestaciones, transformadores, carga, estado térmico y equipos de emergencia. Permite transferir carga y activar generación de reserva limitada. El exceso sostenido calienta los equipos. Una protección puede trasladar carga y provocar una segunda desconexión. La interfaz explica la causa, el tiempo de recuperación y las acciones posibles, con avisos antes de perder el control.

La dificultad y el nivel de operación se eligen por separado. El unifilar, los valores, la ubicación funcional de los servicios y los incidentes son una ficción estratégica. Las calles sirven para orientarse. Evitar reconstruir infraestructura eléctrica real o presentar estas reglas como un procedimiento de operación.

## 17. Variación y memoria

Cada nueva guardia se identifica con una semilla reproducible, un episodio, una dificultad y un modo. Para probar una estrategia se puede repetir la misma situación. Una nueva semilla modifica contingencias, tiempos, pronósticos y averías sin quitar los momentos que definen el episodio. Tres dificultades regulan el margen y la presión de las incidencias. El pronóstico expresa incertidumbre. El jugador debe poder planear con la información que tiene, sin acceso a la lista futura de eventos.

**Relevo.** Al terminar se conserva el resultado, las decisiones y el trato dado a la última cuadra. El capítulo siguiente resume qué recibe y aplica consecuencias acotadas. Las elecciones anteriores influyen en el estado inicial o los apoyos y generan respuestas de las personas. Evitar que una partida difícil deje la siguiente sin salida. El informe distingue puntaje, mejor marca, tiempos de corte y resultado social. Se puede consultar la repetición por sector. No exigir una victoria perfecta para avanzar.

**El cuaderno de Lili.** Al registrar las seis guardias, el selector muestra el cierre del verano. La nota de Lili retoma la última decisión de BLACKOUT y las cuadras verificadas. Consigna el puntaje promedio de los últimos cierres, los reclamos comprobados y las promesas cumplidas entre las asumidas. Al repetir una fecha, se reemplaza su cierre, sin sumarla dos veces. Se puede completar la colección en cualquier orden.

## 18. Interfaz y contratos

En el inicio se accede al selector de episodios con sus fechas, argumento, configuración y progreso. El plano mantiene el protagonismo. En partida se priorizan margen, reloj, averías y avisos. La información secundaria se abre a demanda. Teléfono y unifilar deben poder operarse en pantalla angosta. Al restaurar, conservar el mismo guion generado y entrar en pausa. Al cambiar de episodio, proteger los avances existentes.

- La campaña completa dura 53 minutos de reloj activo en ×1 y 13 minutos con 15 segundos en ×4, sin contar pausas. Los capítulos duran 14, 8, 8, 7, 6 y 10 minutos respectivamente.
- El catálogo declara las historias. Una función determinista prepara el turno con sus parámetros, clima y efectos de la guardia anterior.
- El motor recibe datos. Los subsistemas de inspección y red avanzada conservan sus propios estados serializables. Los avisos se guardan con hora y origen. Los comandos se validan también en pausa.
- La interfaz guarda la configuración y los avances localmente. Las transcripciones sobreviven al silencio. La versión portátil incluye los recursos necesarios para jugar sin red.
- No introducir reglas tucumanas rígidas en el motor. Otro lugar puede definir sus propios personajes, sistema de zonas, temas de radio y eventos.

## 19. Criterios de aceptación de la campaña

1. Completar los seis capítulos, iniciar y retomar una guardia sin variar sus acontecimientos, llegar al próximo episodio y comprobar al menos una consecuencia de una decisión.
2. Verificar en una misma semilla que el estado se reproduce. Comparar otras semillas y dificultades. El último episodio debe permitir volver a encender la ciudad.
3. Probar una denuncia real y otra transitoria. Reservar una cuadrilla, impedir la doble asignación, guardar durante la intervención y comprobar el desenlace de atenderla o postergarla.
4. Provocar y contener una sobrecarga en la red ficticia. Confirmar límites de recursos de emergencia, transferencias y recuperación. El modo simple debe seguir siendo jugable.
5. Recorrer teléfono, unifilar, informe y mapa con mouse y en pantalla de teléfono. Escuchar la radio y probar el silencio. Verificar el HTML portátil y la recarga web sin conexión.
6. Probar una promesa cumplida y una incumplida, cruzar la medianoche y volver a cargar antes y después del vencimiento. Confirmar que al cerrar las seis fechas se habilite el cuaderno de Lili.

### Archivos para continuar

- `src/content/tucuman/campania.ts` registra las seis guardias. `variantes.ts` ajusta las curvas y las incidencias. `cuaderno.ts` escribe el epílogo.
- `src/campaign.ts` enlaza semilla, historia, opciones, reclamo y relevo. `session.ts` administra reloj, pausa y guardado. `Root.vue` reemplaza la sesión al cambiar de capítulo.
- `src/core/` mantiene el modelo de energía, la red avanzada, la verificación de cuadras y las promesas. `src/phone/` contiene las conversaciones, la radio y la prensa.
- `docs/HISTORIAS.md`, `docs/RED.md`, `docs/TELEFONO.md` y `docs/MOTOR.md` detallan los contratos. El proyecto se entrega con mapas y audios locales. Se regenera con `npm ci`, `npm test` y `npm run build`.

## 20. Del tablero a la vereda · tercera edición

El jugador puede reconocer su propia casa dentro de la ciudad que administra. El costo de favorecerla se ve en la demora de otra cuadrilla o en el margen que falta para el hospital. El objetivo sigue siendo brindar un servicio justo durante las seis guardias. El chat es opcional y las herramientas principales siguen disponibles en pausa. Mantener las veinte decisiones de campaña y sus relevos. Quedan para otra edición la carrera con inversiones, el desafío diario y el multijugador.

**Ejemplo de partida.** En la previa del clásico, la familia pregunta si va a poder ver el partido en casa. Se corta la luz. Al acercarse al mapa, se ven las reposeras en la vereda. Los semáforos apagados hacen más lento un viaje. El jugador puede facilitar el paso, responderle a su mamá y decidir si reconecta de a poco o usa todo el margen ahora. Una hora después la familia recuerda lo que le contestó. En el informe importa quién esperó y qué sucedió con los equipos.

## 21. La ciudad cobra vida

La vista general conserva el plano real. Al acercarse se descubren escenas ilustradas y animadas ligadas al estado del sector. Deben poder encontrarse también desde su ficha, sin adivinar un nivel de zoom. Las escenas cuentan una historia pequeña antes, durante y después de un corte. Las reposeras y vecinos en la vereda, la luz de los comercios, el generador de respaldo, el tránsito en cruces con semáforos, los estadios durante el clásico y las tormentas sobre San Javier permiten reconocer la hora y el lugar.

Con **V**, los binoculares, la miniatura al acercar el mapa o **Ver la cuadra** se abre la vista de calle. Las flechas y el gesto horizontal recorren los siete sectores sin que avance la guardia. Hay nueve ilustraciones. Durante el clásico, el Monumental y la pantalla de La Ciudadela ocupan el lugar de la guardia hospitalaria y la sanguchería. El resto de la ciudad conserva el pasaje del Sur, el cruce céntrico, el café de Marcos Paz, la ladera de San Javier y el lago del parque.

Al volver a suministro pleno las ventanas se encienden por tandas. Se escucha el festejo del barrio y aparece «¡Volvió!» en el tablero si no hay una alerta de mayor prioridad. El audio deja pasar al menos 11,5 segundos entre festejos, respeta el silencio del juego y se omite al cargar. Se puede detener la animación de la cuadra y se respeta la preferencia de movimiento reducido. Las fachadas son ilustraciones representativas de cada sector.

## 22. El grupo de la familia

El teléfono incluye un grupo familiar ficticio con Mamá, Fede, tu hermano, y vos. Tiene la naturalidad de un chat de WhatsApp, con identidad gráfica propia, sin conexión a la aplicación real, contactos, cuentas ni mensajes externos. La tecla **F** abre el grupo. Tocá **Casa · Sur** para encontrar tu barrio en el mapa.

Hay dos conversaciones opcionales por guardia. Cada pregunta admite dos respuestas durante una hora a partir de su recepción. Una hora después de que la familia recibe tu respuesta, revisa lo que pasó. El vínculo empieza en 60 por episodio. Sube 7 al acordar un plan alternativo o 13 al cumplir una promesa de luz plena. Si falta luz a la hora pactada, baja 10. El efecto se aplica cuando llega el mensaje de seguimiento. Dejar pasar la pregunta no tiene penalización. Los compromisos públicos en FM tienen su propia cuenta.

Cada episodio tiene texto propio. La familia reacciona a la hora, a los cortes, a los retornos y a las respuestas. Usar modismos con medida y detalles concretos, por ejemplo la comida que está por descongelarse, el partido o la noche en la galería. Se puede contestar con alternativas, ver después una consecuencia y dejar el teléfono cerrado sin bloquear la partida. La confianza familiar es independiente de la confianza pública. Darle luz a casa se hace con los mismos comandos y el mismo costo que en el resto de la ciudad. La pantalla de cierre recuerda cómo les fue. Una demora de señal se explica y se conserva al guardar.

## 23. Cuadrillas con personalidad

Hay dos móviles titulares. El Turco y Pablito se destacan al reparar. La Colo y Ramón tienen ventaja en emergencias. Don Cacho conoce los atajos y cubre una salida de apoyo por guardia. Las fichas muestran nombres, especialidad, experiencia, cansancio y estado. La voz de cada equipo se reconoce en los partes. Los titulares pueden descansar 20 minutos o hacer horas extra para acelerar un trabajo a cambio de 25 puntos adicionales de cansancio. Desde 80 de cansancio se bloquean las horas extra.

Al asignar una tarea, comparar los tiempos estimados de los equipos, incluidos el clima y las dificultades del trayecto. Hay una opción rápida y otra de elección explícita. El trabajo sostenido acumula cansancio, que empeora el rendimiento. El descanso recupera al equipo mientras lo retira del servicio. Las horas extra tienen un beneficio visible y un costo posterior. Evitar que un equipo quede ocupado dos veces, que una espera se borre al recargar o que el jugador pierda un móvil sin explicación. La previsión que se acepta fija los tiempos del trabajo.

## 24. Crisis encadenadas

Con **C** se abre Tránsito y señal. Un sector que parte sin problemas y permanece apagado cruza tres umbrales a los 10, 35 y 75 minutos. Primero se suman 6 minutos al viaje de las cuadrillas. Después los mensajes no urgentes pueden tardar hasta 12 minutos por trayecto. Por último una protesta agrega 12 minutos de desvío, 18 en total. **Abrir corredor** permite evitar esas demoras viales en un solo sector por 45 minutos o hasta el final del episodio. La recuperación de las antenas depende de la energía.

Un apagón sostenido altera el sector, aunque la potencia de la ciudad alcance. Los semáforos sin servicio agregan minutos de viaje. Si se agota el respaldo de las antenas se demoran mensajes no urgentes. Un corte prolongado puede provocar protestas y desvíos. Las alertas operativas, decisiones, avisos de seguridad y partes de las cuadrillas siempre llegan. Mostrar el origen, el impacto, la recuperación y el tiempo que falta para el próximo problema. Los efectos se revierten de forma gradual cuando mejora el suministro. Un cambio de modo durante la pausa no borra la crisis.

La guardia dispone de un operativo de tránsito para abrir un corredor por tiempo limitado. Hay que elegir qué sector lo aprovecha. El recurso ayuda a los nuevos viajes y no cambia en mitad del trayecto los tiempos ya aceptados. Se conservan la caída de reservas de agua y hospital, las protecciones de red y el pico de consumo de los equipos al reconectar. El 50 % ofrece una salida intermedia con costos físicos y sociales. Revisar los efectos desde un panel accesible tanto en simple como en avanzado.

## 25. Integración y criterios de aceptación

1. Los módulos de ciudad, familia, equipos y crisis se activan mediante configuración. El núcleo acepta ciudades sin componentes tucumanos. El reloj de la simulación es la referencia de todos los plazos.
2. Guardar y recuperar chats, respuestas, demoras, tareas, descansos y efectos pendientes. Al cargar una partida anterior conservar su avance y respetar las órdenes ya aceptadas. No reproducir mensajes ni celebraciones por duplicado.
3. Probar hogar con luz, limitado, con avería y a oscuras. Verificar reacciones y efectos de distintas respuestas, llegada con demora, ausencia de favorecimiento automático y noticia de cierre.
4. Comparar dos especialistas y el apoyo de reserva. Comprobar desplazamiento con y sin desvíos, cansancio, descanso, horas extra y liberación de equipos. Forzar y revertir una cadena de crisis sin perder mensajes.
5. Comprobar en pantalla grande y angosta la vista de calle, el mapa, el grupo familiar y el despacho. Verificar sonido, silencio y movimiento reducido. Ensayar las seis fechas, los modos simple y avanzado, la edición portátil y la web sin conexión.

## 26. Tres diarios, una misma ciudad

En **Teléfono → Prensa** y al terminar una guardia se pueden comparar tres portadas ficticias. El reloj queda quieto al leerlas. Cada medio trabaja con los mismos hechos públicos del turno, con redacción, jerarquía y diseño propios. La selección de diario no modifica la confianza ni los resultados.

| Medio | Pregunta de la redacción | Diseño |
| --- | --- | --- |
| La Garcheta | ¿Qué pasó, dónde y a cuántos usuarios afecta? | Papel claro, cabecera azul, tipografía con serifas y reservas de los servicios. |
| el tucumeño | ¿Qué le va a responder el Gobierno a la gente del barrio? | Letras geométricas blancas y turquesas sobre petróleo. Compara esperas por sector. |
| Sintexto Tucumán | ¿Qué imagen de la ciudad se va a compartir en todos los grupos? | Cabecera roja, títulos de impacto y una tribuna de lectores. |

**Cómo se construye una tapa.** Un hecho verificable de la partida determina la zona y los datos. Puede ser un corte, una promesa hecha en la radio, una protesta, un corredor, una reserva agotada o la vuelta de la luz. Durante el clásico importa qué ocurre en el Monumental y en La Ciudadela. La ilustración refleja el estado de esa zona. Desde la noticia se puede ubicar el sector en el tablero. La última llamada resuelta aporta una segunda nota con el titular que corresponde a la decisión elegida.

**El pase de factura.** Es una crónica desplegable dentro de cada tapa. En La Garcheta se cuentan el reparto de responsabilidades y la reserva de agua. En el tucumeño un cronista recorre las ventanillas y sigue sin conseguir una fecha para las obras. En Sintexto una vecina encuentra dos boletas en el cajón de los repasadores. El dato de cobertura se toma siempre del tablero.

**Entrevistas.** Cada medio ofrece siete notas. Hablan la vocera de EDET, el jefe de turno de TRANSNOA, el vocero de TRANSENER, el interventor del ERSEPT, el gobernador, la intendenta y un legislador opositor. La redacción propone cuatro intercambios por persona. El jugador puede repreguntar, leer la nota completa o cambiar de diario para tratar el mismo asunto desde otro ángulo. Las evasivas sobre el próximo verano conviven con los datos de esta guardia, como la promesa pública, la espera más larga, el margen de la central y la llegada de los móviles. La pregunta sobre el costo de la luz vuelve incluso cuando el suministro está normalizado.

**La vuelta completa.** Se puede arrancar por cualquiera de las tres empresas. EDET cuestiona la entrega de TRANSNOA. El jefe de turno de TRANSNOA pide los registros de TRANSENER. El vocero de TRANSENER señala el reparto que hizo EDET en los barrios. En cada paso se puede seguir repreguntando o llamar a la empresa señalada. La próxima pregunta recoge la acusación anterior. Las excusas cambian según haya luz, siga el corte o ya se haya restablecido el servicio.

Al volver a la primera empresa, la redacción reúne las tres declaraciones en orden y le pide una última respuesta. El remate depende de quién atendió primero. **Llevar el caso al ERSEPT** abre la entrevista con una pregunta especial sobre las tres versiones. Cambiar de diario conserva el recorrido. Volver a la lista permite empezar de nuevo. Las llamadas se simulan dentro del teléfono, con el reloj en pausa, sin alterar la partida ni determinar la causa técnica de un corte.

**La bronca de la cuadra.** Sintexto publica intervenciones de lectores inventados. En un corte del Centro se puede leer «¡EDET LA CONCHA DE LA LORA!». Las reacciones cambian con el clásico, los desvíos, la vuelta de la luz y los compromisos incumplidos. En el chat privado, Fede se descarga al primer apagón de casa y Mamá lo reta. Ese intercambio ocurre una vez por guardia, tiene un remate por episodio y no altera el vínculo. Hay lenguaje fuerte en ambas secciones.

**Límites de la ficción.** Las tres cabeceras son parodias con ilustraciones y textos propios. Las entrevistas se rotulan como sátira. No corresponden a declaraciones reales de personas, empresas ni reparticiones. Ninguna redacción conoce el grupo de la familia, los incidentes por venir, el resultado oculto de una inspección ni la opción que descartaste. Las tres tapas y las entrevistas se pueden leer sin internet.

**Archivo real.** Esta sección del teléfono está fuera del reloj de juego. Reúne nueve reseñas de noticias de 2022 a 2026 y permite filtrar por cortes, control o boleta. Los resúmenes se guardan en el juego y los enlaces a las publicaciones originales se abren solo por elección del lector. Los antecedentes ayudan a entender la repetición de los reclamos, los límites de las explicaciones oficiales y las diferencias entre el precio de la energía y lo que paga cada casa. No determinan la responsabilidad por las averías simuladas.

**Prueba de referencia.** Cortá el Centro en pausa, mirá las tres tapas y compará sus cifras. Prometé luz en FM, avanzá una hora y revisá qué publican si cumpliste o fallaste. Repetí con el clásico, un corredor activo y el apagón general. Comprobá las dos respuestas de cada una de las veinte decisiones y que el informe de cierre tenga el mismo puntaje al cambiar de diario.

### Referencias y continuidad

En enero de 2022 la Defensoría pidió ayuda para [medir la duración de los cortes](https://www.eltucumano.com/noticia/279242/defensoria-pueblo-controlara-duracion-cortes-programados-luz.html). En diciembre de 2023 volvieron [los reclamos por interrupciones y baja tensión](https://www.eltucumano.com/noticia/296955/actualidad/van-terminar-quemando-todo-cortes-persistentes-bajas-tension-mucha-bronca-contra-edet.html). La Provincia [anunció una sanción a EDET en abril de 2024](https://www.comunicaciontucuman.gob.ar/noticia/gobernacion/226468/provincia-sanciono-edet-233-millones-incumplir-servicio-energia). Al pronóstico del [ente regulador antes del verano](https://www.eltucumano.com/noticia/actualidad/305724/no-tenemos-prevision-de-cortes-de-luz-por-ahora-en-tucuman) le siguió, en febrero de 2025, [un apagón que afectó al oeste del área metropolitana](https://www.lagaceta.com.ar/nota/1070400/sociedad/record-demanda-falla-sistema-causaron-apagon.html).

Para las preguntas sobre boletas se consultaron [la explicación de los aumentos residenciales de 2026](https://www.lagaceta.com.ar/nota/amp/1148652/economia/pregunta-se-hacen-tucumanos-llego-mas-cara-boleta-luz-pasara-tarifas-proximos-meses.html) y [la bonificación de diciembre para hogares alcanzados por el subsidio](https://www.lagaceta.com.ar/nota/amp/1165135/economia/diciembre-llega-alivio-factura-luz-para-miles-tucumanos-75porciento-costo-energia-estara-subsidiado.html). El [ERSEPT](https://ersept.gob.ar/el-ersept-gestiona-ante-nacion-nuevos-beneficios-energeticos-para-tucuman/) identifica a su titular como interventor. El cruce por [la interrupción del bombeo de agua](https://www.primerafuente.com.ar/noticias/134280/apagon-tucuman-sat-culpo-edet-empresa-se-desligo) y [la sensación térmica registrada el 23 de diciembre](https://www.contextotucuman.com/nota/432288/tucuman-supero-los-50-grados-de-sensacion-termica-mientras-seguia-el-apagon-en-el-noa.html) inspiran dos historias distintas del mismo día.

Los detalles de implementación de esta edición están en [Calle](CALLE.md), [Familia](FAMILIA.md), [Cuadrillas](CUADRILLAS.md), [Crisis](CRISIS.md) y [Teléfono y prensa](TELEFONO.md). Las reglas y la migración se explican en [Motor](MOTOR.md).

## 27. Versión 4.0 · Un verano entero

La edición 4.0 conserva las seis historias, el modo simple, el avanzado y el guardado por capítulo. Las secciones 27 a 32 precisan la experiencia de principio a fin. El juego se abre con doble clic y funciona sin conexión. La partida empieza en el área metropolitana. Los aportes de fuera del mapa se explican en el despacho, sin agrandar los polígonos urbanos.

## 28. Misiones y estrellas

Antes del turno, la ficha de campaña anuncia un objetivo. En el tablero hay que poder consultar su estado, su plazo y el motivo del resultado. Al cierre se otorga una estrella por completar el turno, otra por resolver la misión y la tercera por cumplir ambas condiciones y entregar la red con servicio pleno y al menos 85 puntos. La mejor cantidad de estrellas se conserva al repetir. El resultado más reciente sigue determinando el relevo. Se permite entrar a cualquier guardia.

| Guardia | Misión | Cómo se comprueba |
| --- | --- | --- |
| La guardia de diciembre | La siesta de las 14:25 | Atravesar la primera restricción hasta la recuperación de las 15:48 sin disparos automáticos. Un disparo posterior no borra el logro. |
| Navidad a oscuras | El brindis | Llegar a las 00:00 con al menos 90 % de los usuarios con servicio. Vale el suministro efectivo, incluida la mitad atendida en modo limitado. El resultado queda fijado al pasar la medianoche. |
| El cerro desapareció | Después de la lluvia | Reparar las averías de sector y entregar los siete sectores con luz plena al terminar la guardia. |
| El partido del año | Hasta el silbato | De 19:00 a 20:45, evitar el apagón total y sostener la reserva del hospital. Mantener 55 % de cobertura al menos 90 de 105 minutos y reconectar las averías de la previa antes del silbato. |
| La madrugada | La última cuadra | Despachar la inspección del aviso de Lili, verificarlo y resolver el daño si lo hay. Una revisión sin daño también cuenta. |
| BLACKOUT | Antes del amanecer | Llegar al relevo de las 06:00 con los siete sectores en servicio pleno y sin déficit. |

Con **G** se abre la misión y se pausa el reloj. Una partida guardada durante una prueba conserva su avance. Los informes anteriores se conservan sin inventar logros históricos. Los resultados se evalúan con el reloj de la simulación y el estado del motor. Si se dan dos órdenes sobre el mismo sector en pausa, solo la última consume tiempo. En Navidad llega un cupo extra de 90 MW a las 23:42, vigente hasta las 00:16. Hace posible preparar el brindis y absorber el pico de arranque. El juego calcula la cobertura al terminar el minuto anterior a las doce.

## 29. Origen de la energía

En Simple y Avanzado, **E** abre el esquema de aportes a San Miguel y Yerba Buena. El enlace de El Bracho reúne la generación térmica de ese complejo y la potencia que llega de la red nacional. Ese subtotal ya está incluido en el cupo regional, junto con Independencia, Escaba, El Cadillal y Pueblo Viejo. El clima modifica el reparto entre las fuentes. El cupo total de base depende del episodio, la dificultad y la semilla. Los apoyos, los acuerdos temporales y el grupo local avanzado modifican el margen de la guardia. Los valores durante la partida son ficticios. Los nombres reales sitúan la historia y las conexiones de juego son abstractas.

**Reserva hidroeléctrica.** El despacho puede solicitar un único refuerzo de 5 MWh por guardia cuando las condiciones de la red lo permiten. Se elige entre 15 MW por 20 minutos para enfrentar el pico de reconexión y 5 MW por 60 minutos para sostener un sector. Mostrar el efecto previsto, la disponibilidad, el vencimiento y el motivo de los bloqueos. No puede usarse para restituir el primer enlace durante el apagón. Pausar, guardar o recargar no repone el cupo. El grupo a combustible sigue siendo otro recurso.

Las referencias de escala son [YPF Luz](https://www.ypfluz.com/Noticias/NoticiaCompleta/141), el [IDEP Tucumán](https://idep.gov.ar/guia-de-oferta-exportable/perfil-exportador-de-tucuman/infraestructura-energetica/), la [Central Independencia](https://www.albanesi.com.ar/en_central_termica_independencia.php) e [Hidroeléctrica Tucumán](https://hidrotuc.com.ar/info_esc.html). Sobre Escaba, la concesionaria publica 24 MW y la [ficha nacional](https://www.argentina.gob.ar/node/147875) informa 18 MW. No se interpreta ninguna cifra como una garantía de entrega. El [apagón del 23 de diciembre](https://www.lagaceta.com.ar/nota/1168206/sociedad/masivo-corte-luz-afecta-tucuman-otras-provincias-noa-se-sabe-situacion.html) aporta contexto para la ficción.

## 30. BLACKOUT · La caída de El Bracho

El 14 de febrero a las 20:00 la ciudad queda a oscuras. En la ficción falla el enlace regional de El Bracho. Vero explica por qué queda generación fuera del área que todavía no se puede aprovechar. El primer cupo llega a las 20:12. Hay que reconstruir el servicio por etapas y sostener las reservas del Norte y del Oeste. La tormenta y una segunda reducción obligan a revisar las prioridades. El relevo es a las 06:00.

En Simple las órdenes de reposición esperan el primer cupo. En Avanzado se puede usar el grupo local si cubre toda la carga de su rama incluido el arranque. No se puede retirar ese apoyo mientras deje usuarios encendidos sin respaldo. El panel de misión sigue el cupo de la región y el porcentaje de suministro en el Norte y el Oeste. Vero adapta sus consejos según las averías, las restricciones y las decisiones tomadas.

La pantalla distingue la espera del enlace, la reposición parcial, la recaída y la entrega final. Después de la segunda restricción, al estabilizar los siete sectores a pleno, se encienden las luces en cadena y aplauden los vecinos. El festejo respeta los controles de sonido y movimiento. Si todavía falta alguna zona, el cierre refleja las pendientes. El resultado queda fijado al amanecer.

## 31. Práctica y despedida

**Práctica con Vero.** Desde el inicio se ofrece una guardia optativa de unos tres minutos. El jugador reconoce la diferencia entre consumo y disponibilidad, limita carga, despacha una cuadrilla, espera la reparación y recupera el servicio en etapas para evitar el pico de arranque. Recibe indicaciones concretas en cada paso. La práctica se puede abandonar y repetir sin tocar las partidas, las notas ni las estrellas.

**Fin del verano.** Al completar las seis guardias se abre una despedida que también se puede volver a ver en Campaña. El cuaderno de Lili, los titulares de las tres redacciones, el último parte de FM del Parque y el grupo de Mamá y Fede cuentan cómo se vivieron las decisiones. Cinco desenlaces posibles distinguen la gestión excelente, la respuesta institucional, la espera de Yerba Buena, el sacrificio de la cuadra familiar y la crisis general. Cada uno se apoya en resultados medidos. Cuando falta un dato en una partida anterior, se usa un texto que no lo dé por hecho.

Campaña suma las mejores estrellas por episodio. El relato toma el informe más reciente de cada uno. Lograr las 18 estrellas en esos seis informes da prioridad al desenlace de campaña perfecta. El final se puede volver a leer sin gastar recursos ni generar un turno nuevo.

## 32. Pruebas de cierre

- Recorrer las seis misiones en las tres dificultades y los dos modos. Comparar un turno activo con otro sin intervención. Revisar en especial las averías que pueden coincidir con el brindis, la carga de arranque y la segunda restricción del capítulo final.
- Comprobar los minutos anteriores y posteriores a cada hito, el guardado durante una misión, el vencimiento del refuerzo y la protección del mejor resultado.
- Verificar que practicar, volver a leer el final y cambiar de diario no alteren el reloj ni el historial. Validar partidas anteriores, accesibilidad por teclado, pantallas pequeñas, movimiento reducido y silencio.
- Recorrer la edición portátil y la web sin conexión. Distinguir el balance medido en simulaciones de lo que todavía merece una prueba con jugadores nuevos.

Los detalles y resultados están en [Práctica con Vero](PRACTICA.md), [Origen de la energía](FUENTES.md), [Fin del verano](FINAL.md) y [Balance y pruebas de la v4.0](BALANCE-40.md). El último documento incluye el comando para reproducir las 720 guardias simuladas.

## 33. Vero en la guardia · v4.1

Al iniciar o continuar una guardia de campaña por primera vez en la v4.1, Vero aparece sobre el mapa real del turno. El reloj se detiene para que puedas leer. Si hay una llamada que requiere respuesta, atendela primero. Cada indicación señala el control que corresponde y explica para qué sirve. Podés elegir **Omitir** o repetir el recorrido desde **☰ → Recorrer el tablero con Vero**. La práctica independiente de tres minutos sigue disponible. Para jugar directamente, consultá la [guía rápida de Vero](VERO.md).

El recorrido habitual tiene seis pasos. Abrís **Misión**, consultás **Energía** sin gastar la reserva, tocás el cartel de **Centro**, leés la previsión de **Limitar al 50 %**, volvés con **Tablero** y reanudás con **▶**. En el cuarto paso, **Ya lo vi** permite avanzar sin cambiar el suministro. Si tocás **Limitar al 50 %**, la orden se ejecuta en tu partida. Al retomar una guardia, el sector y la previsión pueden cambiar según las condiciones de la red.

**Ayuda en una situación real.** Al llegar la primera restricción de diciembre, atendé la llamada. Si falta potencia, Vero señala un sector que se pueda limitar y te muestra cuánto margen ganarías. Cuando intervenís, revisa el nuevo margen. Si todavía falta energía, puede señalar otro sector. En caso de avería, indica dónde despachar el móvil. Una vez reparada la zona, tiene en cuenta el pico de arranque antes de sugerir la reconexión. Si el enlace regional está caído, la prioridad es entender qué aporte está disponible.

En el tablero, tocá el retrato de **Vero** o apretá **H** para pedir una pista sin esperar. Si te quedás sin actuar, la primera sugerencia puede aparecer a los **25 segundos** o a los **12 segundos** si hay una urgencia. Es tiempo real, incluso en pausa. Algunas situaciones, como el primer déficit después del llamado de la siesta, tienen una indicación inmediata. Podés apagar los avisos en **☰ → Sugerencias de Vero** y seguir pidiendo ayuda.

Las sugerencias por inactividad se espacian al menos 60 segundos, o 30 ante una urgencia. La misma pista espera dos minutos para repetirse. Al descartarla hay 90 segundos de descanso. Estos tiempos cuentan solo mientras el tablero está disponible. Las pistas se actualizan o se retiran al cambiar la situación. Ninguna revela el resultado de una inspección ni usa datos de acontecimientos futuros.

**Criterios de salida.** Comprobar la primera visita y el regreso desde una partida v4.0, omitir y repetir, teclado, pantallas pequeñas y movimiento reducido. Verificar que el indicador no tape el control, que las pistas se puedan silenciar y que ni los consejos ni el recorrido alteren energía, cuadrillas, estrellas o tiempo de simulación por su cuenta.

## 34. Reglas de la v4.2

La portada identifica BLACKOUT como obra de ficción. Al tocar el aviso se abren los créditos. Las marcas pertenecen a sus titulares. Las voces, entrevistados, incidentes y respuestas del juego son ficticios. Las referencias periodísticas se distinguen de los diálogos de la campaña.

Hay cinco minutos de tolerancia acumulada por turno para reaccionar al déficit. A partir de ahí cuentan tanto el tiempo en rojo como la fracción de la carga sin respaldo. El reloj de la protección conserva sus 20 minutos. Que ese reloj retroceda al recuperar el margen no borra la exposición anterior. El informe muestra el tiempo en rojo. Si toda la guardia transcurre a oscuras, Equidad vale cero.

En el clásico, el objetivo de recuperar el servicio exige al menos un minuto de suministro al 50 % o superior antes del silbato en cada sector averiado en la previa. Las averías que aparecen durante el partido afectan a la cobertura. No se exige completar una reparación imposible antes de que termine el partido.

Consultá [las reglas y las simulaciones](BALANCE-42.md) y [la migración de guardados](GUARDADOS.md). La primera lectura de una partida anterior conserva su sobrecarga. Los dos contadores nuevos nacen en cero y empiezan a contabilizarse al jugar. Al volver a guardar se usa el formato 2, que requiere la v4.2 o posterior compatible.

## 35. Vero habla y guía las maniobras · v4.3

En el tablero, H o el retrato de la barra piden un consejo. El retrato dentro del mensaje permite repetir la frase. Las 55 grabaciones usan la voz de FM del Parque y se incluyen en el archivo portátil. El texto y las flechas indican dónde tocar aunque el sonido esté apagado. Los valores variables se leen en el tablero. Al cambiar de situación se interrumpe la grabación anterior.

Al detectar déficit o calor en una estación, la alerta puede adelantarse a las sugerencias por inactividad de la sección 33. La pausa de emergencia en 2× y 4× requiere las sugerencias activas. Se puede desactivar en el menú y el jugador decide cuándo reanudar. En el mismo menú se puede ajustar el volumen de la voz por separado.

En Avanzado, abrí el unifilar con U. Vero calcula una alternativa sobre la red actual y señala dónde tocar. Si la maniobra requiere dos transferencias, mantené el panel abierto hasta completar ambas. Para ensayar, elegí **Practicar**. Los siete pasos usan un estado separado del turno. En Navidad, las pistas previas al brindis tienen en cuenta cuántos usuarios recuperan el servicio.

[Guía del unifilar](UNIFILAR-VERO.md) · [Voz y pruebas de jugabilidad](VERO-43.md)
