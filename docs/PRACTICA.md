# Práctica con Vero

Duración orientativa de tres minutos. Se puede leer cada consigna con calma. El reloj de este ensayo avanza solo al elegir una acción de espera. El reloj de la campaña permanece detenido mientras el diálogo está abierto.

**Entrar y salir.** Elegí **Práctica con Vero** en el inicio o en el menú de guardia. Se puede salir con la cruz o con Esc desde cualquier paso. Con Tab se recorren las respuestas y con Espacio o Enter se confirma la opción enfocada. **Reiniciar** vuelve al primer ejercicio.

**Aprender jugando.** Vero acompaña once pasos. Una respuesta equivocada explica la consecuencia y permite volver a probar en el mismo instante. El objetivo es encender tres sectores sin cortes automáticos y sin limitar el hospital.

| Momento de la simulación | Qué observar |
| --- | --- |
| 20:30 | Llegan 106 MW y los tres sectores piden 120 MW. Al limitar el Centro se liberan 20 MW y quedan 6 de margen. |
| 20:35 | Una avería corta el Sur. Con potencia disponible también puede faltar luz. Compará viaje y reparación de ambos móviles. |
| 20:40 | El Turco y Pablito llegan al lugar. El barrio sigue apagado durante el trabajo. |
| 20:47 | El arreglo está listo. Devolver 40 MW de golpe pediría 50 MW de arranque. Hay 46 disponibles. Conviene empezar por la mitad. |
| 20:55 | Se disipó el primer pico. La segunda mitad demanda 25 MW y deja 1 MW de margen. |
| 21:03 | Llegó el refuerzo. Ya se puede devolver la otra mitad del Centro. Quedan los tres sectores encendidos y 5 MW de margen. |

Los consumos son valores de práctica. Los tres sectores tienen el mismo tamaño para facilitar las cuentas. Las escenas de la plaza, el hospital y el pasaje muestran la luz, el atardecer y la llegada de la cuadrilla.

## Implementación

`src/training/practice.ts` crea una instancia independiente del motor de campaña y utiliza sus órdenes de suministro, pronósticos, averías, viajes y picos de arranque. Cada espera integra los minutos uno por uno. La práctica no accede a los registros del navegador, a las estrellas ni a los resultados de campaña. `src/Training.vue` contiene el diálogo, el tablero reducido y los mensajes de Vero.

La prueba `node --import tsx --test tests/training.test.ts` verifica el aislamiento, los reintentos, el reloj, la llegada, el fin del arreglo, los dos picos y la restitución final.
