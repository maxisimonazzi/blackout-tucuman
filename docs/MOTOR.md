# Cambios de reglas y compatibilidad

Desde la v4.2 rigen [los criterios de puntaje y misión del clásico](BALANCE-42.md) y [el guardado de formato 2](GUARDADOS.md). Las descripciones históricas de esos dos temas quedan como referencia de la v4.0.

# Motor de BLACKOUT

La [guía principal](../GUIA.md) describe la experiencia de juego. Este documento indica dónde cambiar una regla, cómo reproducir una guardia y cómo probar un episodio distinto sin abrir el mapa.

## Recorrido del código

| Archivo | Responsabilidad |
| --- | --- |
| [types.ts](../src/core/types.ts) | Contratos públicos para datos, guardado, órdenes y lecturas. |
| [index.ts](../src/core/index.ts) | Ciclo de vida, reloj de simulación, eventos y validación de órdenes. |
| [model.ts](../src/core/model.ts) | Curvas, potencias, arranques, tiempos de viaje y puntuación. |
| [sources.ts](../src/core/sources.ts) | Condiciones del refuerzo hidráulico, aporte, vencimiento y lectura del cupo. |
| [missions.ts](../src/missions.ts) | Objetivo por fecha, resultado de cada hito, estrellas y memoria del cierre. |
| [finale/story.ts](../src/finale/story.ts) | Desenlace en función de los últimos informes del verano. |
| [validation.ts](../src/core/validation.ts) | Compatibilidad de ciudad e historia y lectura de partidas. |
| [city.ts](../src/content/tucuman/city.ts) | Los siete sectores ficticios del área urbana, sus perfiles, servicios y usuarios. |
| [guardia.ts](../src/content/tucuman/guardia.ts) | La oferta, el clima, los mensajes, las averías, las decisiones y los titulares. |
| [content/index.ts](../src/content/index.ts) | Registro de pares de ciudad e historia. |
| [engine.test.ts](../tests/engine.test.ts) | Pruebas de reglas y dos recorridos completos de referencia. |

## Sesión de campaña

Para reproducir el turno tal como se juega, usá [scenario](../src/campaign.ts). El método `fresh()` incluye las reservas y la confianza heredadas. Conservar la configuración completa es importante cuando volvés a cargar.

```ts
import { scenario } from './src/campaign'

const run = { chapter: 5, seed: 42, difficulty: 'normal', advanced: true } as const
const {engine, fresh} = scenario(run)
const start = fresh()
const raw = engine.save(engine.step(start))
const restored = scenario(run).engine.load(raw)
```

El núcleo acepta `createEngine(city, story, {advanced, claim, blackout, teams, urban, family, sources})`. El episodio final registra los cortes de arranque en el minuto cero, de modo que también aparecen en la repetición. La [referencia de red](RED.md) explica los comandos de red, inspección y promesa. Los desenlaces de una guardia alimentan el [relevo](HISTORIAS.md) y el cuaderno final.

### Opciones de la cuarta edición

La campaña de Tucumán activa `sources`. Los planes `peak` y `steady` se solicitan mediante `engine.order(game, {type:'hydro', plan:'peak'})`. El [despacho](FUENTES.md) suma el apoyo una sola vez. Si el episodio empieza en apagón y todavía no llegó el cupo, la previsión exige que el grupo local cubra cualquier demanda nueva, incluido el pico de arranque.

Los mensajes registran disparos y cambios de disponibilidad del hospital en `incident`. Para recuperar partidas v3.1 se identifican los partes antiguos y, cuando se puede demostrar, el minuto en que volvió el respaldo. Se conservan la secuencia y los identificadores. Un guardado previo sin `sources` y sin pedidos recibe el cupo intacto.

Cada episodio conserva sus mejores estrellas por dificultad y modo y un máximo histórico conjunto. El campo opcional `summary.extra` registra si se completó el encargo. El campo opcional `summary` del informe contiene los datos de la última partida para el [epílogo](FINAL.md). Las partidas de la primera edición en modo clásico mantienen sus reglas. La [práctica](PRACTICA.md) usa una instancia independiente del motor. El [balance](BALANCE.md) detalla la reproducción automática de las seis fechas.

### Opciones de la tercera edición

- `teams` agrega una [nómina](CUADRILLAS.md) a las órdenes de inspección y despacho. La estimación aceptada se conserva durante la salida. El tiempo y la fatiga avanzan con el reloj del motor.
- `urban` activa [el tránsito y las antenas](CRISIS.md). Las órdenes de pausa dejan intactos los plazos. El motor procesa las condiciones viales con el suministro del minuto que acaba de transcurrir, antes de aplicar las averías nuevas.
- `family` habilita [el grupo privado](FAMILIA.md). El guion de Tucumán requiere un hogar en el Sur y un registro en `src/family/scripts.ts`. La familia reacciona al suministro luego de las maniobras. Para otras ciudades el módulo permanece desactivado hasta que se adapte el guion y la ubicación.
- Las [escenas](CALLE.md), las portadas y las [entrevistas](TELEFONO.md) leen la partida. No hacen avanzar el reloj. Las vistas de prensa carecen de acceso a la bandeja familiar en su lógica narrativa.

Los guardados de campaña anteriores sin estos módulos reciben los perfiles, los indicadores urbanos en cero y una apertura de familia en el minuto que se recupera. Las órdenes aceptadas conservan su horario. Un archivo original de la primera edición, sin envoltorio de campaña, usa el modo clásico. La versión del producto y la versión interna del formato de partida se mantienen por separado.

La aplicación mantiene un guardado por fecha con `run`, `raw` y `readId`. El primero conserva los efectos recibidos al entrar, el segundo guarda el estado del motor y el último indica hasta qué mensaje se abrió el teléfono. El contador opcional `radioRead` distingue las alertas revisadas de los mensajes leídos en el teléfono. Al guardar se añade un identificador de pestaña. El puntaje máximo se separa por dificultad y modo. Consultá las [copias y sus validaciones](GUARDADOS.md). La primera guardia admite la partida original y usa su guion sin variaciones para terminarla. El registro de cierre se guarda por separado y al repetir se actualiza. La campaña conserva el último cierre de cada fecha para el promedio.

## Uso mínimo

```ts
import { createEngine } from './src/core'
import { city, story } from './src/content'

const engine = createEngine(city, story)
let state = engine.createGame()

// Cada paso avanza un minuto. Frenar el bucle al recibir una decisión.
while (state.minute < 55 && !state.decision && !state.finished) {
  state = engine.step(state)
}

if (state.decision) {
  const option = state.decision.options[0]
  state = engine.order(state, { type: 'choice', id: option.id })
}

const cmd = { type: 'mode', zone: 'centro', mode: 'limited' } as const
const preview = engine.preview(state, cmd)
if (preview.ok) state = engine.order(state, cmd)
console.log(engine.metrics(state).margin)
```

La aplicación decide cuántos minutos simular por segundo. La velocidad de render y el reloj del sistema quedan afuera de las reglas. En pausa se admiten órdenes. Una decisión abierta bloquea todos los cambios salvo una respuesta válida. Al final se bloquean todos los cambios.

| Operación | Resultado |
| --- | --- |
| `validate(city, story)` | Comprueba identificadores, perfiles, tiempos, alternativas y destinos. Señala el error al crear el motor. |
| `engine.createGame()` | Inicia el minuto cero con sus eventos, las cuadrillas libres y los sectores en servicio salvo averías iniciales. |
| `engine.step(state)` | Devuelve el siguiente estado o la misma referencia si la partida terminó o hay una decisión pendiente. |
| `engine.preview(state, command)` | Anticipa si se puede operar, el motivo de bloqueo, la variación de potencia en MW, el nuevo margen y los minutos de una reparación. |
| `engine.order(state, command)` | Aplica sólo una orden válida y conserva el origen. Una orden rechazada devuelve la misma referencia. |
| `engine.metrics(state)` | Lectura general y detalle por sector. El reloj usa el horario local declarado en la historia. |
| `engine.report(state)` | Evalúa las estadísticas acumuladas. El resultado definitivo se consulta con `state.finished`. |
| `engine.save(state)` | Produce una cadena JSON para que la aplicación la almacene. |
| `engine.load(raw)` | Comprueba formato, versión, episodio, referencias, tiempos y coherencia básica. Devuelve `null` ante incompatibilidad. |
| `formatTime(story, minute)` | Formatea la hora de un evento, una llegada o el cierre como HH:mm. |

Los comandos admitidos son `{ type: 'mode', zone, mode }`, `{ type: 'dispatch', zone }` y `{ type: 'choice', id }`. La propiedad `zone` corresponde al identificador del sector. El valor de `id` en una respuesta identifica la alternativa dentro de la decisión pendiente.

Se conserva el historial en orden ascendente. Los mensajes tienen identificador numérico, minuto transcurrido, origen, tipo, texto y, cuando corresponde, sector. La presentación puede distinguir avisos de campo, conversaciones y alertas por `kind`. La aplicación debe tratar los objetos recibidos como datos de sólo lectura. La simulación comparte referencias inmutables entre pasos.

## Cálculo por minuto

1. Leer la temperatura interpolada, el aporte regional vigente, el horario local y el último estado del clima.
2. Calcular la demanda de cada sector. La curva diaria se interpola en minutos locales. La temperatura se interpola en minutos transcurridos desde el inicio.
3. Integrar durante el minuto la demanda atendida, los tiempos perdidos, el gasto de reservas y la confianza. Una vez consumidos los cinco minutos de tolerancia, si el margen es negativo se multiplica la fracción alimentada de los servicios y la cobertura usada para la confianza por el cociente entre aporte y carga. Descontar la parte del pico de arranque que ya se disipó.
4. Acumular minutos de sobrecarga o disiparlos con margen suficiente. Si se alcanza el umbral, aplicar una protección.
5. Registrar llegadas y reparaciones, liberar equipos, retirar efectos vencidos y emitir avisos.
6. Ejecutar los eventos del minuto recién alcanzado, en el orden del archivo. Una decisión detiene los siguientes pasos hasta que se responda. Comprobar el fin del episodio.

Al iniciar una partida se procesan también los eventos del minuto cero. Una carga restaura el estado exacto, incluidas las decisiones pendientes, sin volver a ejecutar los eventos del minuto guardado.

### Potencias y protección

```text
factor de calor = acotar(1 + 0,014 × (temperatura − 28), 0,8, 1,35)
demanda de zona = potencia base × perfil local × factor de calor
potencia tomada = demanda × fracción atendida + pico
potencia disponible = máximo(0, aporte regional + ajustes temporales) + refuerzo hidráulico efectivo + inyección local
margen = potencia disponible − suma de potencias tomadas
```

El modo `full` atiende el 100 %, `limited` el 50 % y `off` el 0 %. Una falla interrumpe el sector. Una orden hacia un modo superior agrega un pico del 25 % sobre la parte reconectada. El incremento máximo se disipa linealmente en 15 minutos. Reconectar medio sector genera la mitad de ese pico. El límite de pico depende de la fracción atendida. Bajar y subir un interruptor dentro del mismo minuto conserva el costo.

El primer minuto en déficit suma una unidad de sobrecarga. Cada minuto con margen no negativo resta dos hasta llegar a cero. A los 20 minutos acumulados actúa la protección y el contador vuelve a cero. Se prioriza desconectar una zona sin servicios esenciales y con alta carga relativa al tiempo que ya estuvo privada de energía. Un corte de protección se revierte con una orden de suministro. Una avería requiere despacho y reparación antes de poder reconectar.

Los acuerdos temporales suman o restan MW de margen. La reserva hidráulica y el grupo de emergencia se contabilizan por separado. La inyección del grupo está limitada a la demanda de su rama. La potencia tomada por un sector, la demanda solicitada y los usuarios con servicio son lecturas distintas.

### Servicios y cuadrillas

La reserva de agua varía en `1,14 × fracción de bombeo − 0,78` puntos porcentuales por minuto. El respaldo sanitario varía en `1,28 × fracción sanitaria − 0,90`. Cada función usa la fracción promedio de los sectores que prestan ese servicio. Cuando una ciudad carece de tal servicio se considera abastecido. Se registra cada minuto con una reserva del 30 % o menos y, por separado, cada minuto de agotamiento total.

Una cuadrilla libre tiene su destino en `null`. El despacho le asigna viaje y trabajo. El viaje tarda el tiempo de la ficha de sector con factor 1,25 en lluvia o 1,5 en tormenta, redondeado hacia arriba. El clima de partida fija ese tiempo. Un equipo no puede ocupar dos trabajos y dos equipos no pueden acudir a la misma avería. Si un evento de avería afecta una zona que ya tiene una falla pendiente, se mantiene el primer trabajo. Las cuadrillas libres reciben encargos en orden de identificador.

### Cómo leer el puntaje

Los minutos equivalentes sin servicio suman 1 durante un corte y 0,5 en modo limitado. El promedio pondera la cantidad de usuarios de cada sector. El informe utiliza la duración del turno como referencia y acota cada dimensión antes de redondearla.

| Puntos máximos | Medición |
| ---: | --- |
| 30 | Servicios esenciales. Se penaliza la reserva sanitaria baja y con más severidad el tiempo agotada. |
| 25 | Continuidad. La penalización llega al máximo si la suma del corte promedio y la exposición al déficit alcanza el 44 % del turno. |
| 15 | Equidad. Importa cuánto excede el peor sector el promedio metropolitano y hay un techo proporcional al servicio sostenido. |
| 10 | Agua. Se penalizan las reservas bajas y el agotamiento. |
| 10 | Red. Cada protección resta un 16 % de esta dimensión y cada trabajo pendiente un 20 %. Se suma el riesgo por tiempo y magnitud del déficit tras la tolerancia. |
| 10 | Confianza. Equivale al porcentaje de confianza final aplicado a diez puntos. |

El mejor título requiere un puntaje de al menos 85 y todos los usuarios con suministro al cierre. El siguiente exige 65 puntos y menos del 20 % sin servicio. A partir de 45 hay un tercer titular, y el resto recibe el cuarto. La partida llega al informe aunque todos los sectores se hayan quedado a oscuras.

## Agregar contenido

Crear un objeto `City` con `id`, `name`, `crewCount` y `zones`. Cada zona lleva nombre y descripción, usuarios, potencia base, tiempo de viaje, perfil y opcionalmente una función de agua u hospital. El perfil empieza en cero y sus puntos se ordenan de menor a mayor. Se puede usar `[[0, 1]]` para una carga uniforme. Para evitar saltos a medianoche, cerrar la curva en 1440 con el valor del primer punto.

Crear un objeto `Story`. La hora de inicio se cuenta desde la medianoche local. Duración, eventos, clima, temperatura y aporte se miden a partir de la entrada de guardia. Los eventos pueden incluir mensajes condicionados por modo en un sector, fallas con duración de reparación y decisiones con dos o más opciones. Una alternativa modifica confianza, reserva de agua, reserva sanitaria o margen temporal. Cada decisión usa un identificador distinto y como máximo se admite una por minuto.

Registrar el par en `episodes` y configurar el mapa con el mismo identificador de ciudad en la capa geográfica. La aplicación elige la primera entrada por defecto. Para cargar otra por identificador, agregar `?episodio=guardia-diciembre` a la dirección de inicio y reemplazar ese valor por el del nuevo episodio. Mantener identificadores de episodio únicos entre todas las ciudades. La lógica del episodio no conoce la proyección. Si se cambia la semántica de una historia ya distribuida, asignarle un nuevo identificador. Un cambio de formato general requiere incrementar `VERSION` y resolver la compatibilidad de guardados.

La prueba de la isla en [engine.test.ts](../tests/engine.test.ts) muestra una partida de cinco minutos con una sola zona, una avería inicial y cruce de medianoche. El resto del archivo muestra una estrategia reproducible para la guardia tucumana y una simulación pasiva. Para ejecutar sólo estas pruebas desde la raíz del proyecto con las dependencias instaladas, usar `node --import tsx --test tests/engine.test.ts`.

## Repetición de la guardia

Cada cambio de suministro agrega al mensaje del registro un campo `mode` y el identificador `zone`. Esto incluye averías, protecciones y órdenes del jugador. [timeline.ts](../src/core/timeline.ts) reconstruye los intervalos de suministro de cada zona sin leer las frases ni volver a simular. El intervalo incluye el minuto inicial y excluye el final. Dos órdenes durante una misma pausa no agregan minutos ficticios. La reparación mantiene el corte hasta la orden de reconexión. [Replay.vue](../src/Replay.vue) usa esos intervalos y las horas del registro para recorrer el turno terminado sin modificar el resultado.
