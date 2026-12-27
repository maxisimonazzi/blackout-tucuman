# BLACKOUT v4.4 · Encargos y relevos

En el tablero, tocá **Misión** o presioná **G**. Una vez que el barrio pida ayuda, el botón muestra un contador de minutos y la ficha dice a quién darle luz, en qué nivel y hasta qué hora. El informe de cierre conserva los dos resultados por separado.

Un encargo es opcional. Completarlo aporta **4 puntos de confianza al siguiente relevo** si elegís heredar la guardia anterior. La última noche queda registrada en el balance de La Garcheta al cierre del verano. El conteo publicado sólo considera los turnos que registraron un encargo.

En un momento de calma, Vero aprovecha la sugerencia de Misión para recordarte el encargo, el sector y los minutos que faltan. Si hay un déficit, una avería, una rama en riesgo o una reconexión prioritaria, primero te ayuda con la red.

## Cómo se acumulan los minutos

Los minutos cuentan mientras se cumpla la condición. Un corte interrumpe la cuenta, pero se conserva el tiempo ya ganado. Cuando hacen falta dos sectores, los dos deben recibir el suministro indicado en el mismo intervalo. Dar dos órdenes en pausa no hace correr el reloj. Si ya no quedan minutos suficientes, la ficha lo indica de inmediato.

| Guardia | Cuándo se activa | Qué pide |
| --- | --- | --- |
| Diciembre | Al superar la siesta, 15:48 | Frío para los puestos del Mercado del Norte. Centro a pleno durante 330 min. |
| Navidad | Al superar el brindis de las 00:00 | Ventiladores para la sobremesa del club. Sur a pleno durante 100 min. |
| El cerro | A las 18:18, mientras sigue la misión principal | Mantener a pleno durante 240 min el sector de Yerba Buena que más esperó hasta esa hora. |
| El clásico | Al superar el partido a las 20:45 | La desconcentración del Monumental requiere que Norte y Centro reciban al menos media carga durante 135 min. |
| Madrugada | Al resolver el reclamo o al llegar a las 04:30, lo que ocurra primero | Sostener a pleno el Oeste para las paradas del primer colectivo durante 80 min. |
| El Bracho | Desde las 01:24, al salir de la segunda restricción | Mantener simultáneamente las bombas del Oeste y el hospital del Norte a pleno durante 225 min. |

Si perdés la siesta, el brindis o el partido, se activa **Recuperación**. En diciembre te pide volver al sector que cortó la protección y darle 340 min a pleno. En Navidad y el clásico te pide ocuparte del sector con más tiempo sin servicio hasta el instante de la derrota, durante 55 y 85 min a pleno respectivamente. Se cuentan medias cargas como media espera. En un empate se usa el orden del mapa. Ganar la recuperación conserva el resultado de la misión original. Se mantiene una estrella por terminar, dos por cumplir la misión principal y tres al sumar 85 puntos y cerrar con la ciudad a pleno.

## Qué se lleva la siguiente guardia

El relevo distingue la decisión de radio de los compromisos posteriores. Antes de heredar podés leer el desglose. Cada efecto se aplica una sola vez al iniciar un turno nuevo. La confianza tiene un máximo de 100.

| Resultado del turno anterior | Ajuste de confianza |
| --- | ---: |
| Cuadra verificada o reparada | +6 |
| Reclamo sin resolver | −5 |
| Promesa al aire cumplida | +6 |
| Promesa al aire incumplida | −6 |
| Sin promesa | 0 |
| Encargo cumplido | +4 |
| Sin encargo cumplido | 0 |

La red de vecinos recuerda si se cumplió la hora anunciada y si se verificó la cuadra. El grupo familiar recibe una respuesta privada en el turno siguiente si el vínculo anterior llegó a 72 o bajó de 60. El vínculo de cada turno sigue comenzando en 60. En el epílogo, Mamá también recuerda si la relación fue cercana o distante en tres o más turnos. Los diarios y la confianza pública usan sólo resultados de servicio y compromisos públicos.

## Continuidad y pruebas

El progreso se reconstruye desde los mensajes de modo y los hitos ya guardados. El texto de un parte no altera el cálculo. Un guardado anterior puede mostrar un encargo ya avanzado al retomar la partida. Los partes cerrados sin el campo opcional `summary.extra` mantienen el ajuste de inspección original (+4 o −3) y no reciben un encargo retroactivo. La edición clásica de una guardia queda excluida.

```powershell
node --import tsx --test tests/encargos.test.ts
node --import tsx tools/gridCoach.ts --todas
```

Para ajustar la duración se observó el suministro en 240 guardias de prueba en Normal. Se combinaron los dos modos de operación, las dos políticas de respuesta a llamadas, diez semillas y seis guardias. El jugador consultó a Vero cada ocho minutos y siguió sus recomendaciones. Por ejemplo, en la primera guardia los puestos del Centro recibieron suministro pleno entre 280 y 536 minutos después de la siesta. El primer objetivo de 480 era demasiado exigente para esa estrategia y se ajustó a 330. La simulación mide el efecto de priorizar las obligaciones de la red. Un jugador puede elegir otras rotaciones para favorecer un encargo.

Con los objetivos ajustados, el perfil guiado completó **220 encargos de 240**. Completó 239 misiones principales y cerró las 240 guardias a pleno. No hubo disparos térmicos. En Navidad se perdió una misión principal y se logró su recuperación. Esta última cuenta entre los 40 encargos cumplidos de esa guardia.

| Guardia | Misiones principales | Encargos |
| --- | ---: | ---: |
| Diciembre | 40/40 | 32/40 |
| Navidad | 39/40 | 40/40 |
| El cerro | 40/40 | 39/40 |
| El clásico | 40/40 | 35/40 |
| Madrugada | 40/40 | 40/40 |
| El Bracho | 40/40 | 34/40 |

Los horarios y las zonas se definen en [misiones](../src/content/tucuman/misiones.ts) y [encargos](../src/content/tucuman/encargos.ts). El [relevo](../src/content/tucuman/relevo.ts), la [familia](../src/content/tucuman/familia.ts), la [prensa](../src/content/tucuman/prensa.ts) y el [desenlace](../src/content/tucuman/desenlace.ts) tienen su propio contenido de Tucumán.

[Volver a la guía](../GUIA.md)
