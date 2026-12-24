# BLACKOUT · Cuadrillas de guardia

En la campaña de Tucumán, la central tiene dos móviles titulares y un refuerzo de una sola salida. La misma dotación atiende las averías de sector y las denuncias de cuadra. Una inspección que se convierte en reparación sigue ocupando al equipo enviado.

## Decidir a quién mandar

Abrí un sector con avería o una denuncia pendiente. **Enviar cuadrilla** y **Verificar cuadra** muestran el equipo propuesto, los minutos de viaje y los de trabajo. El envío rápido elige al titular disponible que termina antes. Solo propone al refuerzo cuando ningún titular está libre.

Con **Elegir móvil y comparar** podés elegir otro equipo. Cada fila indica el total y cuánto corresponde al viaje y a la intervención. La vista de **Horas extra** muestra los minutos que ganás y el costo de apurar el trabajo. Tocá la fila para confirmar el envío. Al aceptar la previsión, quedan fijados los horarios de llegada y de finalización.

| Móvil | Ventaja | Cuándo conviene |
| --- | --- | --- |
| El Turco y Pablito | Reparaciones | Una avería de sector sin servicio esencial. |
| La Colo y Ramón | Emergencias | Inspecciones de cuadra o averías en sectores de hospital o agua. |
| Don Cacho | Atajos | Viajes largos o una tercera tarea simultánea. Solo puede salir una vez por guardia. |

En **Cuadrillas** aparecen las fichas de los móviles. Los que están en servicio permiten volver al sector. La ficha indica el trabajo en curso y cuánto falta. El botón **Descansar** aparece cuando el titular está libre y tiene cansancio. Cada equipo avisa por radio al salir, llegar y terminar. En la guardia quedan registrados también el fin del descanso y el agotamiento del apoyo.

## Tiempos y costos

- El viaje toma los minutos base de la zona, incluido cualquier efecto del episodio anterior. Se multiplica por 1,25 con lluvia o por 1,5 en tormenta y se redondea hacia arriba. Don Cacho tarda el 55 % de ese trayecto, redondeado al minuto más cercano.
- Se suma a todos la demora del sector devuelta por `travelDelay`. Por ejemplo, con un viaje base de 20 min, tormenta, semáforos fuera y desvíos, un titular tarda 48 min y Don Cacho 35. Si abrís un corredor antes de salir, tardan 30 y 17 min respectivamente. Abrirlo después conserva la hora de llegada ya acordada.
- El trabajo parte de los minutos de reparación de la avería, o de 8 min de comprobación en una denuncia. La especialidad correspondiente reduce ese tiempo un 30 %. Los minutos de trabajo se multiplican por `1 + cansancio × 0,006 − experiencia × 0,001`. Con horas extra se aplica además un factor de 0,70. El resultado se redondea al minuto más cercano, con mínimo 1.
- Si se confirma una falla de cuadra, el primer parte informa los minutos adicionales que requiere la reparación puntual, definidos en el guion. La previsión inicial cubre el viaje y la verificación. El desenlace permanece oculto hasta ese primer parte.
- Cada dos minutos en servicio se suma un punto de cansancio, redondeando hacia arriba el tiempo trabajado. La salida completada suma 20 puntos de experiencia. Ambos indicadores se acotan entre 0 y 100 y persisten durante la guardia.
- Las horas extra corresponden a los titulares. Al terminar, agregan 25 puntos de cansancio. Desde 80 de cansancio la opción queda bloqueada. El trabajo normal sigue disponible. Si las horas extra no reducen el plazo de una tarea breve, la opción también se desactiva.
- El descanso dura 20 min del reloj de juego. Mientras dura, el móvil queda fuera de servicio y recupera tres puntos de cansancio por minuto, hasta 60. Si la guardia termina antes, no se puede iniciar otro descanso.

## Integración para nuevas ciudades

En `src/core/tucumanTeams.ts` se define la nómina de campaña. La configuración es independiente de la red avanzada, de las crisis y del teléfono familiar.

```ts
import { createEngine } from './core'
import { tucumanTeams } from './core/tucumanTeams'

const engine = createEngine(city, story, { teams: tucumanTeams, urban: true, claim })
let game = engine.createGame()
const cmd = { type: 'dispatch', zone: 'centro', crewId: 1, overtime: true } as const
const quote = engine.preview(game, cmd)
if (quote.ok) game = engine.order(game, cmd)
```

Una nómina nueva tiene primero `city.crewCount` titulares y después los refuerzos con `limit` positivo. Cada ficha declara `name`, `skill` y tres textos para salida, llegada y finalización. La configuración sin `teams` conserva la dotación convencional de la ciudad.

| Orden | Campos |
| --- | --- |
| `dispatch` | Requiere `zone`. Admite `crewId` y `overtime`. |
| `inspect` | Toma la zona de la denuncia. Admite `crewId` y `overtime`. |
| `rest` | Requiere `crewId` de un equipo que pueda descansar. |

`preview.minutes` indica el tiempo total hasta la finalización o el primer parte. `preview.plan` incluye el móvil, viaje, trabajo, demora, ajuste meteorológico previo al atajo, cansancio de partida y uso de horas extra. Una orden rechazada explica el motivo y conserva el estado anterior. `metrics.freeCrews` cuenta los móviles realmente disponibles, incluido el refuerzo. El tablero separa titulares y apoyo.

## Recuperar una guardia

Una partida previa con dos cuadrillas sin fichas recibe los perfiles titulares en el mismo orden y se incorpora el refuerzo. Las tareas anteriores conservan su móvil, sector, tipo, inicio, llegada, primer parte y hora de fin. El historial queda intacto y los indicadores nuevos arrancan desde cero. Los planes heredados llevan `legacy: true`. La experiencia se calcula a partir de las salidas completadas desde la actualización.

Los guardados nuevos conservan `crew.team` y el plan activo en `crew.plan`. La carga verifica los tiempos y el costo aceptado de cada tarea, los descansos pendientes y la disponibilidad del refuerzo. Al terminar una reparación de sector sigue haciendo falta la orden de reconectar. Atender una cuadra tampoco cambia el suministro de todo el sector.

Ejecutá las pruebas específicas desde la raíz del proyecto.

```sh
node --import tsx --test tests/teams.test.ts
```
