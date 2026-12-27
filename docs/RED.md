# BLACKOUT · Red avanzada, reclamos de cuadra y promesas de radio

Complemento de la [guía de juego](../GUIA.md) y el [contrato del motor](MOTOR.md). Todos los equipos, sus conexiones y sus reglas son ficticios. El diagrama distribuye fichas de carga sin consultar coordenadas, calles ni instalaciones. Sus porcentajes y plazos sirven exclusivamente para jugar.

En la v4.4, Bruma y Cuarzo sufren limitaciones temporales en las dos últimas guardias de Avanzado. El unifilar indica la capacidad disponible y hasta cuándo dura la restricción. Ver [horarios y condiciones](DECISIONES-44.md) y [ensayo sin afectar el turno](UNIFILAR-VERO.md).

## Cómo leer el unifilar

El diagrama se abre en operación avanzada y pausa el reloj. Arriba aparecen el consumo, el aporte del grupo, el margen general y el aporte regional. Cada columna representa una subestación inventada con su línea, su transformador y los sectores que alimenta.

Hay dos riesgos independientes. El **margen general** puede volverse negativo si la ciudad consume más de lo disponible. La protección general conserva el plazo del juego simple. Una **sobrecarga local** aparece cuando el flujo de una rama supera la capacidad de alguno de sus equipos, aun si sobra potencia en la ciudad.

- Tocá **Aurora**, **Bruma** o **Cuarzo** para ver los MW de cada equipo, su límite y el calor acumulado. Los minutos hasta el disparo son una estimación con la carga y el clima actuales.
- Elegí un sector. Cada destino muestra el porcentaje de uso que tendría después de la transferencia. Si aparece **Exceso**, el equipo empezará a calentarse. El cambio conserva el modo de suministro y el pico de reconexión del sector.
- Podés limitar al 50 % un sector que consume demasiado. Si el problema es temporal, conectá el grupo de emergencia en esa estación. Moverlo deja a la anterior sin su aporte. Apagalo a tiempo para conservar combustible.
- El botón con el nombre del sector vuelve a la ficha del mapa, donde también se pueden despachar cuadrillas ante una avería.

### Cómo recuperarse de una cascada

1. Cuando el calor llega a 100 %, la protección aísla la estación. Si quedan otras activas, los sectores pasan en bloque a la de mayor margen local. Revisá la receptora enseguida. Una segunda sobrecarga puede iniciar otro disparo.
2. Cerrá el diagrama y dejá correr el reloj. La estación aislada se enfría durante 20 minutos. Al terminar aparecen un aviso y el botón **Rearmar** tanto en la columna como en el detalle.
3. Rearmar habilita el equipo y conserva las rutas actuales. Transferí algunos sectores a la rama recuperada o, con las tres activas, elegí **Reparto inicial**. Esto conserva los modos de suministro y los picos que ya estaban en curso.
4. Si todas quedaron fuera, los sectores pasan a estar sin luz. Podés empezar apenas se recupere una estación. Asignale un sector apagado y elegí **Devolver el 50 %** o **Reconectar**. Mirá el margen y los picos antes de seguir. Una avería de sector todavía necesita cuadrilla.

Un disparo térmico resta tres puntos de confianza. La radio explica la causa, la transferencia y el momento en que se puede rearmar. La repetición solo registra un corte si efectivamente cambió el suministro.

## Integración

Las opciones son independientes. Con el tercer argumento omitido, el motor conserva el juego simple. El modo avanzado requiere una partida creada en ese modo. El apagón inicial también se puede usar en simple. Cada escenario puede programar un reclamo de cuadra.

```ts
import { createEngine, type ClaimSpec, type GridCommand } from './core'
import { city, story } from './content'

const claim: ClaimSpec = {
  at: 40, zone: city.zones[0].id, real: true, repair: 24,
  from: 'Centro vecinal', text: 'Volvió en la esquina, pero acá seguimos a oscuras.',
}
const engine = createEngine(city, story, { advanced: true, blackout: false, claim })
let game = engine.createGame()
const cmd: GridCommand = { type: 'generator', at: 'A' }
const before = engine.grid(game)
const preview = engine.preview(game, cmd)
if (preview.ok) {
  const predicted = engine.grid(game, cmd)
  game = engine.order(game, cmd)
}
```

Usá `engine.preview` para decidir si habilitar una acción. Su resultado informa el motivo de bloqueo, el margen esperado y, para una inspección, los minutos hasta el primer parte. `engine.grid(game, cmd)` calcula el estado del diagrama tras una maniobra sin modificar la partida ni avanzar el reloj. Las acciones requieren resolver primero cualquier llamada pendiente.

| Orden | Efecto |
| --- | --- |
| `{type:'transfer', zone, to:'B'}` | Asigna un sector a una estación activa. |
| `{type:'generator', at:'C'}` | Conecta o traslada el único grupo. Con `at:null` lo apaga. |
| `{type:'resetGrid', station:'A'}` | Rearma una estación aislada que ya se enfrió. |
| `{type:'inspect'}` | Reserva la primera cuadrilla libre para la denuncia pendiente. |
| `{type:'promise', zone}` | Compromete suministro pleno en ese sector dentro de una hora. |
| `{type:'mode', zone, mode:'limited'}` | Cambia el suministro. También acepta `full` y `off`. |

`engine.grid(game)` devuelve `undefined` en simple. En avanzado entrega las tres ramas en `buses`, el aporte regional en `upstream`, el aporte local efectivo en `injection`, la potencia máxima en `capacity` y la autonomía inicial en `reserve`. La cadena `alert` prioriza disparo próximo, enfriamiento o rearme, y por último reserva baja. Queda vacía sin novedades.

`game.grid` contiene las rutas, los índices de calor, la causa de aislamiento, el destino del grupo, el combustible en minutos y los contadores. `grid.transfers` cuenta movimientos manuales, incluidos los que ejecuta **Reparto inicial**. `grid.trips` cuenta protecciones térmicas y `game.stats.trips` incluye también las generales.

## Reglas de cálculo

El motor ordena los sectores por potencia base decreciente y asigna cada uno a la estación con menor suma acumulada, con desempate A, B, C. Esa suma inicial es la referencia de capacidad de la rama durante toda la partida. En una ciudad con menos de tres sectores, las estaciones vacías usan la referencia de la de mayor potencia.

| Magnitud | Regla por minuto |
| --- | --- |
| Carga local | Suma de consumos efectivos de los sectores, incluidos picos. |
| Grupo | Hasta el 14 % de la potencia base total, redondeado a MW enteros con mínimo 1. Solo entrega lo que consume su rama. |
| Autonomía | Un sexto del turno redondeado hacia arriba, máximo 120 minutos. Encendido consume un minuto de reserva por minuto, aun sin demanda. |
| Flujo | Carga local menos aporte efectivo del grupo. La potencia sin usar del grupo queda fuera del margen general. |
| Límite de línea | Referencia × 1,43 × factor de calor × factor de lluvia. El factor de calor baja 0,012 por grado sobre 35 °C, hasta 0,75. Lluvia vale 0,92 y tormenta 0,81. |
| Límite de transformador | Referencia × 1,36 × factor de calor, que baja 0,01 por grado sobre 35 °C, hasta 0,75. |
| Calor en sobrecarga | Con `r = flujo / límite` mayor a 1, sumar `min(8, 1.2 + (r - 1) * k)` puntos. Para línea, `k = 20`. Para transformador, `k = 17`. |
| Enfriamiento | En servicio, si `r ≤ 1`, restar `max(0.75, 3.2 * (1 - r))` puntos. Aislado, restar 4 puntos. |

Los límites se redondean a MW enteros con mínimo 1. El calor de cada equipo se acota entre 0 y 100. Hay aviso al cruzar 55 y disparo al llegar a 100. Ambos equipos deben bajar a 20 o menos para rearmar. El disparo apaga el grupo si estaba en esa rama. Todas las ramas calculan el calor con las condiciones del mismo minuto. Una transferencia automática recién afecta el calentamiento del minuto siguiente.

## Apagón y última cuadra

Con `blackout:true`, la partida arranca sin suministro en todos los sectores y registra cada cambio en el minuto cero con `message.mode`. No crea averías adicionales. El guion controla cuándo vuelve el aporte.

El reclamo aparece en `game.claim` al llegar a `claim.at`. La interfaz recibe el estado visible, sin el desenlace del guion. Una cuadrilla de tipo `inspection` viaja con el mismo ajuste meteorológico que las reparaciones del sector y tarda ocho minutos más en verificar.

| Estado | Resultado |
| --- | --- |
| `pending` | Sin atender. Al cierre resta 10 de confianza. |
| `checking` | Equipo en viaje o verificando. Al cierre resta 3. |
| `clear` | Falla transitoria. La cuadrilla vuelve a estar libre y suma 6 de confianza. |
| `repairing` | Falla confirmada. La misma cuadrilla trabaja `repair` minutos más, 24 por defecto. |
| `fixed` | Falla local resuelta. Libera al equipo y suma 10 de confianza. |

La inspección ocupa una cuadrilla real del juego y puede coincidir con una avería del mismo sector atendida por otro equipo. El resultado queda en la radio y el informe. La cobertura y el modo del sector se conservan para evitar contar dos veces a los usuarios.

## Una promesa al aire

Una vez por turno, en ambos modos, podés anunciar por radio que un sector va a tener luz al 100 % dentro de una hora. Elegí una zona al 50 % o sin luz que esté libre de averías. Podés hacerlo hasta 60 minutos antes del cierre inclusive. Es opcional y no reserva potencia ni cuadrillas.

La emisora publica la hora acordada y recuerda la promesa diez minutos antes. A la hora exacta, después de las protecciones y las averías del guion, un oyente cuenta cómo está el barrio. El servicio pleno suma 8 puntos de confianza. Un corte o un suministro parcial restan 8, siempre dentro de los límites de 0 a 100. Si la luz vuelve antes, hay que sostenerla hasta la hora acordada o recuperarla a tiempo. Una orden posterior a la respuesta del vecino conserva el resultado, incluso si seguís en pausa en ese mismo minuto.

`game.pledge` aparece al confirmar la orden. Guarda el sector en `zone`, el minuto del anuncio en `at`, el vencimiento en `due` y el estado en `status` (`pending`, `kept` o `missed`). Para el contador usá `due - game.minute` mientras esté pendiente. El motor exporta `PLEDGE_MINUTES` y `PLEDGE_TRUST`. En el registro, `message.pledge` identifica el anuncio, el recordatorio (`reminder`) y la respuesta sin depender del texto del mensaje.

## Guardado y pruebas

Al retomar, recreá el motor con la misma ciudad, historia generada y opciones antes de usar `engine.load`. El motor valida rutas, combustible, calor, disponibilidad de las ramas y coherencia entre reclamo y cuadrilla. Los escenarios conservan su propia semilla y configuración fuera de la partida.

```sh
node --import tsx --test tests/engine.test.ts tests/grid.test.ts tests/pledge.test.ts tests/timeline.test.ts
```

Las pruebas cubren el modo simple, la previsión de maniobras, el calentamiento de ambos equipos, la recuperación tras una cascada, el consumo de combustible, los cortes en la repetición y la reanudación de una inspección en curso. También prueban promesas que cruzan la medianoche, coinciden con una avería o vencen justo al cerrar la guardia.
