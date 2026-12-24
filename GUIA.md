# BLACKOUT · ¿A vos ya te volvió?

**Guía principal de diseño y desarrollo · Edición Tucumán · v2 · Campaña**  
**Ciudad** San Miguel de Tucumán y Yerba Buena · **Campaña** Seis guardias · **Formato** Juego web individual, en español rioplatense, con pausa y guardado local.

> «Acá en la otra vereda volvió. En esta cuadra todavía estamos a oscuras».

Quien reciba este documento tiene que poder explicar una partida, programar sus reglas y decidir si un cambio ayuda al juego. Las secciones 1 a 13 explican el juego base y la primera guardia. Las secciones 14 a 19 amplían sus reglas para la campaña y tienen prioridad si algo cambia. Las cifras del escenario sirven para jugar. El juego no representa el funcionamiento efectivo de empresas, instalaciones ni personas reales.

## 1. El papel del jugador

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
| Continuidad | 25 | Menos minutos equivalentes de corte por usuario. |
| Equidad | 15 | Evitar que el peor sector concentre las restricciones. |
| Agua | 10 | Sostener reservas y evitar períodos de presión crítica. |
| Red | 10 | Pocas actuaciones de protección y averías atendidas. |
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
