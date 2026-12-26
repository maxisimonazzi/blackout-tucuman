# Vero en el unifilar · v4.3

## Cómo practicar

Elegí una guardia en **Avanzado**. Abrí el **Diagrama unifilar** con la tecla **U** o el botón de la barra superior y tocá **Practicar**.

1. Buscá **Centro** bajo **Bruma**. Tocá el sector y después **Aurora** entre los destinos. El consumo total se mantiene y la carga queda mejor repartida.
2. Cuando suba el consumo del Sur, tocá **Cuarzo** y **Activar acá**. El grupo cubre parte de la demanda de esa rama. Después del pico, tocá **Apagar** para cuidar el combustible.
3. Tocá **Ensayar un disparo**. Es un segundo ejemplo. Cuarzo ya se desconectó por calor. Elegí **Esperar a que enfríe** y, al llegar al 20 %, **Rearmar**. Los sectores que cambiaron de estación permanecen donde están hasta que los vuelvas a mover.

El ensayo tiene su propio reloj y su propio motor. Al volver encontrás el turno original en el mismo minuto, con su reserva, reparto y puntaje intactos. Al pulsar **Esc** dentro del ensayo volvés al diagrama de la partida. En la partida, las órdenes que confirmás sí tienen efecto.

## Una alerta durante el partido

En la cuarta guardia, aunque el margen de la ciudad sea positivo, una estación puede recalentarse. En **Normal**, con la semilla **42**, si elegís la primera opción en la llamada de la previa y no operaste antes, a las 17:56 Vero propone estas acciones.

1. Con el diagrama abierto, tocá **Norte** y elegí **Bruma**. La advertencia intermedia es esperable. Mantené la pausa.
2. Tocá **Sur** y elegí **Cuarzo**. Revisá la lectura de las tres estaciones antes de reanudar.

Cada cambio recalcula la previsión. Si elegís otro camino, las indicaciones pueden cambiar. **Ubicar** lleva el foco al botón actual. **Ocultar** retira el consejo hasta que vuelvas a pedirlo en el panel. La opción general de sugerencias controla cómo se abre el diagrama.

## Qué comprueba el planificador

- Usa la lectura actual de la red, el reloj, las metas visibles y las previsiones del motor. Prueba en copias en memoria, sin avanzar el tiempo de campaña ni consultar la agenda de averías.
- Da prioridad al rearme disponible. Para bajar la temperatura compara movimientos desde la estación en mayor riesgo, primero individuales y luego de dos pasos. El exceso térmico transitorio sólo es admisible con el reloj detenido. La previsión final debe respetar ambas capacidades en todas las ramas.
- Si esas transferencias no alcanzan, compara el grupo y una reducción de consumo. El grupo puede agotar el combustible. Su aporte se limita a la rama donde está conectado.
- Para recuperar un sector, la previsión incluye el pico de arranque. El plan puede indicar una transferencia previa. En el brindis, si queda menos de un 90 % de cobertura, busca una reconexión viable con el grupo y combustible suficiente para llegar a medianoche.
- Las sugerencias tratan el problema presente. Una lluvia, un cambio de demanda o una decisión posterior pueden cambiar el reparto adecuado. Si no hay solución en dos movimientos, Vero puede recomendar alivio parcial.

## Verificación

Desde la raíz del proyecto con las dependencias instaladas en PowerShell, ejecutá lo siguiente.

```powershell
node --import tsx --test tests/advice.test.ts tests/gridCoach.test.ts
node --import tsx tools/gridCoach.ts (1..60)
```

El simulador juega cada guardia por separado en Avanzado y Normal. Contesta la primera opción de cada llamada. Cada ocho minutos de juego y después de cada llamada, consulta a Vero y sigue las órdenes operativas que indica hasta terminar la secuencia en pausa. Una instrucción inviable o repetida en el mismo minuto interrumpe la prueba. Las guardias empiezan sin relevo previo.

| Guardia | Media | Mínimo | Misiones cumplidas | Disparos térmicos | Cierres a pleno |
| --- | ---: | ---: | ---: | ---: | ---: |
| Diciembre | 85,4 | 83 | 60/60 | 0 | 60/60 |
| Navidad | 87,9 | 83 | 60/60 | 0 | 60/60 |
| Cerro | 84,8 | 72 | 60/60 | 0 | 60/60 |
| Clásico | 84,4 | 82 | 60/60 | 0 | 60/60 |

Esta muestra comprueba la utilidad de las instrucciones en 240 simulaciones. La nota mínima del Cerro muestra que se puede cumplir la misión y todavía perder bastantes puntos. Falta evaluar con personas cuánto tardan en encontrar una opción y cuántas explicaciones necesitan.

[Volver a la guía](../GUIA.md) · [Reglas de la red](RED.md)
