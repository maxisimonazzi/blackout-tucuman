# BLACKOUT · Pruebas y balance de la v4.4

El criterio de esta edición es que el jugador pueda prever el costo de cada orden, detener el reloj y recuperarse de un error. La primera estrella reconoce que llegó al relevo. El encargo opcional puede mejorar la confianza al iniciar otra guardia, y la misión principal determina si puede conseguir dos o tres estrellas.

## Campaña con relevo

Se simularon **720 turnos** con diez semillas, seis episodios, tres dificultades, dos modos de operación y dos estrategias. El perfil activo atendió la red y despachó cuadrillas. El pasivo contestó las mismas llamadas. Cada perfil heredó su propio relevo, incluidos los resultados de los encargos. El cierre se volvió a cargar desde el guardado para verificar la nota, la misión y el encargo. Cada celda muestra el promedio redondeado del activo y del pasivo, en ese orden.

| Dificultad y operación | Diciembre | Navidad | Cerro | Clásico | Madrugada | El Bracho |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Tranquila · Simple | 92 / 5 | 92 / 5 | 92 / 6 | 92 / 40 | 91 / 14 | 87 / 0 |
| Tranquila · Avanzado | 92 / 3 | 93 / 5 | 92 / 5 | 90 / 4 | 90 / 13 | 86 / 0 |
| Normal · Simple | 87 / 7 | 88 / 6 | 86 / 7 | 88 / 37 | 88 / 15 | 85 / 0 |
| Normal · Avanzado | 87 / 4 | 88 / 6 | 86 / 6 | 88 / 4 | 87 / 14 | 85 / 0 |
| Brava · Simple | 81 / 7 | 84 / 6 | 81 / 7 | 83 / 37 | 84 / 16 | 83 / 0 |
| Brava · Avanzado | 81 / 4 | 84 / 6 | 80 / 7 | 84 / 4 | 83 / 14 | 82 / 0 |

Los 360 turnos activos cumplieron la misión y entregaron toda la ciudad con luz. En ninguno de los 60 clásicos pasivos se cumplió la misión. Los 60 apagones pasivos de la sexta guardia dieron cero en Equidad. La dificultad Brava suele dejar a este perfil activo por debajo de 85 puntos, el umbral de la tercera estrella.

## Déficit y servicios esenciales

Luego de los cinco minutos acumulados de tolerancia, la fracción de carga respaldada se aplica a la alimentación de las bombas y del hospital y al cálculo de confianza. Si la ciudad pide 100 MW y recibe 80, un hospital que figura a pleno aporta el 80 % de su recarga habitual antes de descontar el consumo. La regla se aplica por minuto. Al recuperar margen se vuelve a la tasa normal. La protección de veinte minutos y el puntaje de Red conservan sus reglas.

En El Cerro, semilla 482, antes de este ajuste el jugador que demoró la respuesta pasó 174 minutos en déficit y terminó con 81 puntos. El atento consiguió 80. Con la corrección, ambos obtuvieron 80. La simulación compara las mismas respuestas de radio y permite maniobrar en pausa.

En Normal y Simple, el jugador atento superó al que esperaba hasta el minuto 18 en 59 de 60 pares. Hubo un empate y ninguna victoria de la demora. Con el perfil pasivo de control se jugaron 180 turnos en esta serie.

## Seguir a Vero

En otra serie en Normal se jugaron las seis guardias con diez semillas, las dos modalidades y dos formas de responder por radio. El jugador mira cada ocho minutos y cuando lo llaman. Puede ejecutar varias órdenes en la misma pausa. Se resolvieron **239 de 240 misiones principales y 220 de 240 encargos**. Hubo 240 cierres con servicio pleno y ningún disparo térmico en los 120 turnos avanzados. La misión perdida de Navidad tuvo una recuperación lograda. Ver el [detalle por episodio](OBJETIVOS-44.md).

En los 20 turnos avanzados de Madrugada el jugador hizo 20 transferencias en total. En los 20 de El Bracho, 24 transferencias y 20 maniobras de grupo. Las ventanas de capacidad reducida motivaron decisiones concretas de red sin provocar cortes térmicos en esta muestra.

## Elegir por radio

Con las semillas 1 a 40, las llamadas desparejas pasaron de **13 de 20 a 0 de 20** al incorporar los pedidos locales. Los pares con distinta duración de reservas bajas pasaron de 30 a 212. Hubo 173 empates en el catálogo original y 228 al aplicar las variantes.

El control de las semillas 101 a 140 dejó **2 de 20** llamadas por encima del umbral. En Siesta se impuso la opción B en 21 de 24 desempates, con 16 empates. En Previa se impuso la opción B en 22 de 26 desempates, con 14 empates. En esta serie hubo 213 empates y 201 pares con distinta duración de reservas bajas. Se repitieron las tres series con la regla final de aporte efectivo a las reservas y a la confianza. Ver [método y detalle por llamada](DECISIONES-44.md).

## Controles de desarrollo

Desde la raíz del proyecto, con las dependencias instaladas, podés repetir las series.

```powershell
npm run verify
npm run balance -- 42 777 1123 17 16 91 2000 4 2026 482
npm run balance -- fair 42 777 1123 17 16 91 2000 4 2026 482
npm run balance:vero
npm run balance:decisions -- 40 --desde=101
```

La entrega cuenta con 207 pruebas automatizadas de motor, contenido y controles. La prueba con Playwright abre el portátil sin conexión en perfiles temporales, prueba el avance y los filtros de radio, cambia la categoría en Campaña, exporta e importa una partida, rechaza un archivo inválido y verifica la protección entre pestañas, las estrellas y las dos posibilidades de repetición. Se probaron tamaños de pantalla móviles emulados, además del escritorio. La comprobación de [guardados](GUARDADOS.md) también abarcó estados generados con el motor de la v4.3.

Estas series tienen casos en común. Los perfiles simulados permiten detectar órdenes injustas y regresiones en la puntuación. Para medir diversión, legibilidad y dificultad percibida hace falta observar a personas jugando.

[Guía vigente](../GUIA.md) · [Seguimiento del informe](ESTADO-44.md) · [Reglas y pruebas de la v4.2](BALANCE-42.md) · [Registro de la v4.0](BALANCE-40.md)
