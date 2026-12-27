# Un verano en la mesa de despacho

Las seis historias transcurren en el mismo mapa, entre San Miguel de Tucumán y Yerba Buena. Los teléfonos, las fallas, las autoridades, los diálogos, el calendario deportivo y los partes son ficción. Los avisos hablan de potencia de juego y de sectores imaginarios. El mapa sirve para reconocer lugares.

| Capítulo | Turno local | Qué cambia en la guardia |
| --- | --- | --- |
| 01 · La guardia de diciembre | 23 dic · 13:30–03:30 | Una siesta de calor, la restricción regional y varios trabajos que se superponen durante la tormenta. |
| 02 · Navidad a oscuras | 24 dic · 18:00–02:00 | El Centro baja las persianas mientras los hornos del Sur y de Yerba Buena llevan el consumo doméstico al máximo antes del brindis. |
| 03 · El cerro desapareció | 6 ene · 15:00–23:00 | Dos frentes de tormenta. Los viajes de base tardan un 18 % más, con redondeo hacia arriba. La lluvia y la tormenta los demoran todavía más. |
| 04 · El partido del año | 17 ene · 17:00–00:00 | El clásico empieza a las 19:00 en el Monumental. Hay pantalla en La Ciudadela. Después del silbato la demanda se desplaza del Norte y el Oeste a las casas. |
| 05 · La madrugada | 30 ene · 00:00–06:00 | Partes contradictorios, veredas a oscuras y viajes un 42 % más largos. En seis horas hay que resolver qué merece la atención de cada móvil. |
| 06 · BLACKOUT · La caída de El Bracho | 14 feb · 20:00–06:00 | Los siete sectores arrancan apagados. El primer cupo llega a las 20:12. El suministro vuelve por orden del jugador y otro temporal pone a prueba las reservas. |

Cada fecha incorpora una misión opcional y tres estrellas. La [guía principal](../GUIA.md) incluye los seis objetivos y sus plazos. En la [despedida](FINAL.md) importan los resultados y las decisiones de los últimos seis informes, uno por fecha.

## Quién llama

Vero despacha y ayuda a leer el tablero. Lili trabaja en enfermería y lleva un cuaderno con direcciones. Beto transmite las novedades del Sur y a menudo las de su familia. Marta cuida una galería del Centro. Rocío escucha al vecindario de Marcos Paz y mira el cielo sobre San Javier. Guille cuenta lo que pasa desde el parque. FM del Parque contrasta los comunicados con las llamadas. El intendente tiene que decidir dónde usar recursos escasos y consulta a la guardia.

Una misma escena puede tener tres mensajes según el suministro del sector. En plena Navidad, por ejemplo, las empanadas de Rocío pueden salir del horno, cruzar a otra cuadra o esperar a que su tía prenda el horno de barro. La condición `ifMode` se evalúa cuando llega el mensaje. El historial conserva la versión que realmente vio el jugador.

El verano suma veinte decisiones de dos respuestas. Cada guardia tiene cuatro titulares de cierre posibles. Cada respuesta tiene una consecuencia inmediata que el motor registra en la conversación. Catorce llamadas admiten [variantes en los pedidos](DECISIONES-44.md). El relevo conserva una decisión clave, el resultado de la última cuadra, el compromiso de radio y el [encargo vecinal](OBJETIVOS-44.md).

| Guardia de origen | Decisión que retoma la siguiente | Alternativas, en orden |
| --- | --- | --- |
| `guardia-diciembre` | `madrugada` | `clubes` · `camion` |
| `navidad` | `plaza` | `salones` · `reserva` |
| `cerro` | `refugio` | `escuela` · `guardia` |
| `clasico` | `salida` | `colectivos` · `puestos` |
| `madrugada` | `silencio` | `corregir` · `esperar` |

## Cómo reproducir una partida

`src/content/index.ts` exporta `episodes` y `prepareEpisode(index, seed, difficulty)`. El índice empieza en cero. La función clona la ciudad y la historia y devuelve además una lista de pronósticos `{ at, text }`. Solo se muestran los partes cuyo minuto `at` ya pasó o coincide con el reloj. Para cargar una campaña con sus reclamos, posibles efectos de relevo y red avanzada, usá `scenario` de `src/campaign.ts`.

```ts
import { scenario } from './src/campaign'

const run = { chapter: 5, seed: 42, difficulty: 'normal', advanced: false } as const
const { engine, fresh } = scenario(run)
let game = fresh()
for (let minute = 0; minute < 12; minute++) game = engine.step(game)
const firstBlock = engine.metrics(game)
```

Para continuar guardá `run` completo, incluido `handoff` si lo hubiera, junto con `engine.save(game)`. Al restaurar, reconstruí `scenario(run)` antes de pasarle el estado a `engine.load`. Cambiar el relevo puede modificar el viaje o los recursos iniciales aunque coincidan semilla y dificultad.

El primer par `city` y `story` sigue disponible para los guardados de la edición original. En esa historia había una avería del Sur en el minuto 755. La variante de campaña sustituye esa escena y sus respuestas por una sola inspección de cuadra. El reclamo tiene verificación propia y nunca obliga a apagar todo el sector.

## Variaciones y dificultad

La semilla y el identificador del episodio determinan los sorteos locales. Entre partidas pueden cambiar la temperatura hasta 2 °C, la llegada de los frentes hasta 12 minutos y la potencia de cada escalón hasta un 2,3 %. Las averías del guion se desplazan hasta 7 minutos, o hasta 12 con el cerro tapado. Cada reparación recibe un ajuste de −6 a +7 minutos antes de aplicar la dificultad, con un mínimo de 12. Una tirada independiente determina si se cumple una previsión secundaria de lluvia o despeje. El momento de las llamadas y las escenas centrales se conserva.

| Dificultad | Aporte tras el inicio | Duración del trabajo | Probabilidad de avería extra |
| --- | --- | --- | --- |
| Tranquila | 112 % | 81 % | 0 % |
| Normal | 100 % | 100 % | 54 % |
| Brava | 91 % | 118 % | 100 % |

El primer escalón conserva el valor de base en Normal y Brava. En Tranquila recibe un 5 % adicional. A los tres se aplica la pequeña variación de semilla. El cero del apagón se mantiene. Cambiar la dificultad con la misma semilla conserva los frentes y las ventanas de las averías compartidas. El nivel de operación simple o avanzado se elige aparte.

## Cómo escribir otra guardia

1. Definí un `Story` con identificador único, introducción, inicio, duración, curvas, eventos y cuatro titulares. `src/content/tucuman/voces.ts` reúne las funciones de mensajes, averías y llamadas. `reply` genera el detalle de la respuesta a partir de los mismos cambios que se aplican al elegirla.
2. Registrá el par en `campania.ts`. El inicio y los perfiles de demanda usan minutos del día. El aporte, el clima, la temperatura, los eventos y los pronósticos usan minutos transcurridos desde el inicio. Las duraciones de los trabajos excluyen el viaje.
3. Configurá el pronóstico y las posibles incidencias en `variantes.ts`. Reservá una zona sin averías para el reclamo de `src/content/tucuman/relevo.ts`. Para otra ciudad, registrá su propio catálogo en `src/content/index.ts` y su presentación geográfica en `src/geo/index.ts`.
4. Comprobá las dos alternativas de cada decisión y el efecto del relevo. `node --import tsx --test tests/episodes.test.ts` valida el contenido y compara guardias activas y pasivas en las tres dificultades. `npm test` ejecuta también las demás pruebas.
