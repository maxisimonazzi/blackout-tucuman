# Decisiones de radio y operación avanzada · v4.4

## Antes de contestar

El cuadro de la llamada detiene el reloj. Revisá la cantidad de agua y el respaldo sanitario que te quedarían, además del margen eléctrico. Si ya tenés una reserva al 100 %, no podés acumular más. El aviso de nivel crítico aparece con 30 % o menos. La previsión considera la entrega inmediata y el límite del tanque. No conoce las próximas averías.

En catorce de las veinte llamadas hay una situación alternativa. Trece pueden incluir un pedido local adicional sorteado con la semilla. En la restante, los clubes se organizan para repartir agua si la noche de El Bracho arranca con 40 °C o más. Los pedidos cambian las cantidades de agua, combustible o confianza que ves al decidir. No cambian de lugar las respuestas ni se sortea el resultado después de elegir.

- En Navidad, el camión que podría llevar combustible al Norte también puede alimentar los grupos de los barrios. Si faltó el tanque auxiliar, esa ayuda cuesta más combustible de la guardia. Los megavatios extra pueden salvarte de un déficit, con menos reserva para un corte.
- En la tormenta del cerro, si se interrumpió un acceso, el reparto en los barrios puede requerir agua de la propia planta. Si ya bajó la presión, la descarga en el tanque se vuelve más atractiva.
- En Madrugada, un desperfecto de la combi puede obligarte a usar más combustible para el relevo. Al final, los almacenes a veces se ofrecen para repartir bidones si la fábrica frena.

El [catálogo](../src/content/tucuman/pedidos.ts) se aplica después de los sorteos de clima y averías para respetar las semillas anteriores. No se recalculan los recursos gastados, las respuestas ya anotadas ni los bonos vigentes. Si había una llamada pendiente al guardar, al reabrir se muestran las condiciones actuales antes de confirmar. La partida clásica de una sola guardia conserva su guion.

## Maniobras durante la madrugada

Las dos últimas guardias incorporan una limitación temporal en una estación del modo Avanzado. La radio avisa diez minutos antes, al empezar y al terminar. Es capacidad local. El cupo regional y el modo Simple no cambian por esta regla.

| Guardia | Estación | Horario | Capacidad durante la restricción |
| --- | --- | --- | ---: |
| La madrugada | Bruma | 00:10 a 01:26 | 52 % |
| El Bracho | Cuarzo | 23:18 a 00:16 | 58 % |

Abrí el unifilar con **U** y revisá el destino antes de pasar carga. Podés usar el grupo si te queda combustible, transferir sectores, limitar temporalmente el consumo o combinar maniobras. La restricción no impone un corte. Una vez finalizada recuperás capacidad, pero una estación que ya se disparó necesita enfriamiento y rearme.

La previsión de Vero y la simulación usan las mismas potencias máximas. La reducción comienza en el minuto indicado y deja de aplicarse en el de cierre. Las [pruebas](../tests/decisiones44.test.ts) aíslan ambas estaciones con un aporte regional holgado, sin averías ni otras llamadas. En cada caso mantener toda la carga original produce un disparo, mientras que la transferencia propuesta conserva el servicio y evita el disparo. Esta prueba aislada no mide cuántas partidas reales se quedarían sin luz.

## Cómo reproducir las mediciones

Desde el proyecto, con las dependencias instaladas, ejecutá en PowerShell

```powershell
node --import tsx --test tests/decisiones44.test.ts
node --import tsx tools/decisiones.ts 40 --catalogo
node --import tsx tools/decisiones.ts 40
node --import tsx tools/decisiones.ts 40 --desde=101
node --import tsx tools/gridCoach.ts --todas
```

El [simulador de llamadas](../tools/decisiones.ts) juega en Simple y Normal, sin herencia de campaña. Revisa la red cada seis minutos y en cada llamada. Atiende averías, revisa reclamos, prioriza servicios y rota los cortes. No usa la reserva hidráulica. Ante cada decisión ensaya dos continuaciones desde el mismo estado, cambiando solo esa respuesta y manteniendo las demás según una regla alternada por semilla. Cada opción suma una victoria cuando su nota final supera a la otra. El criterio es el del informe externo, aunque este jugador tiene una estrategia propia.

La salida muestra guardia, llamada, victorias de A, victorias de B, empates y casos con distinta duración de reservas bajas. Con `--catalogo` se sustituyen únicamente las llamadas por las originales. Para aislar la última guardia, agregá `--guardia=6`.

## Resultados de las llamadas

Se considera que una llamada está despareja si una misma respuesta gana al menos el 80 % de los casos con distinta nota. Hay 800 comparaciones por serie, con 40 semillas por llamada y dos continuaciones por comparación. El cambio de reservar más agua o más combustible puede cambiar los minutos con reserva crítica y aun así dar la misma nota redondeada.

Con las semillas 1 a 40, las llamadas desparejas pasaron de **13 de 20 a 0 de 20** al incorporar los pedidos locales. Los pares con distinta duración de reservas bajas pasaron de 30 a 212. Hubo 173 empates en el catálogo original y 228 al aplicar las variantes.

El control de las semillas 101 a 140 dejó **2 de 20** llamadas por encima del umbral. En Siesta se impuso la opción B en 21 de 24 desempates, con 16 empates. En Previa se impuso la opción B en 22 de 26 desempates, con 14 empates. En esta serie hubo 213 empates y 201 pares con distinta duración de reservas bajas. Se repitieron las tres series con la regla final de aporte efectivo a las reservas y a la confianza.

En la tabla cada celda muestra victorias de A, victorias de B y empates, en ese orden. Los nombres corresponden a los identificadores de las llamadas.

| Guardia | Llamada | Catálogo original 1–40 | Con pedidos 1–40 | Con pedidos 101–140 |
| ---: | --- | ---: | ---: | ---: |
| 1 | `siesta` | 8 / 20 / 12 | 5 / 16 / 19 | 3 / 21 / 16 |
| 1 | `comunicado` | 32 / 0 / 8 | 23 / 8 / 9 | 23 / 9 / 8 |
| 1 | `tormenta` | 13 / 12 / 15 | 15 / 9 / 16 | 13 / 11 / 16 |
| 1 | `madrugada` | 36 / 2 / 2 | 21 / 12 / 7 | 25 / 10 / 5 |
| 2 | `frio` | 12 / 6 / 22 | 15 / 7 / 18 | 7 / 10 / 23 |
| 2 | `combustible` | 0 / 40 / 0 | 17 / 21 / 2 | 20 / 18 / 2 |
| 2 | `plaza` | 32 / 1 / 7 | 14 / 16 / 10 | 15 / 21 / 4 |
| 3 | `parte` | 8 / 17 / 15 | 7 / 19 / 14 | 5 / 15 / 20 |
| 3 | `refugio` | 34 / 1 / 5 | 25 / 9 / 6 | 26 / 10 / 4 |
| 3 | `cisternas` | 38 / 0 / 2 | 18 / 15 / 7 | 21 / 15 / 4 |
| 4 | `previa` | 4 / 27 / 9 | 10 / 19 / 11 | 4 / 22 / 14 |
| 4 | `descanso` | 8 / 21 / 11 | 7 / 19 / 14 | 11 / 22 / 7 |
| 4 | `salida` | 11 / 16 / 13 | 11 / 16 / 13 | 6 / 17 / 17 |
| 5 | `silencio` | 31 / 1 / 8 | 16 / 12 / 12 | 12 / 12 / 16 |
| 5 | `relevo` | 38 / 0 / 2 | 15 / 24 / 1 | 21 / 18 / 1 |
| 5 | `cisterna` | 34 / 1 / 5 | 12 / 14 / 14 | 9 / 20 / 11 |
| 6 | `prioridad` | 6 / 14 / 20 | 7 / 18 / 15 | 10 / 15 / 15 |
| 6 | `promesa` | 40 / 0 / 0 | 16 / 6 / 18 | 22 / 7 / 11 |
| 6 | `prestamo` | 1 / 33 / 6 | 9 / 19 / 12 | 11 / 22 / 7 |
| 6 | `amanecer` | 0 / 29 / 11 | 7 / 23 / 10 | 9 / 19 / 12 |

### Alcance

Los resultados dependen de cuándo se miró el tablero, cuáles fueron las respuestas anteriores y de cómo se priorizaron los servicios. La prueba compara el puntaje de una guardia aislada. Quedan fuera los efectos del relevo, los objetivos opcionales, la dificultad percibida y las preferencias de una persona. El porcentaje puede cambiar bastante con pocos desempates.

[Guía principal](../GUIA.md) · [Ayuda de Vero](VERO-43.md) · [Unifilar](RED.md)
