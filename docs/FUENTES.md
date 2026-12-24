# Origen de la energía

El despacho permite revisar de dónde viene la potencia disponible en San Miguel de Tucumán y Yerba Buena. La consulta detiene el reloj de la guardia. El esquema distingue las tres centrales hidráulicas, dos aportes térmicos y la red nacional. El valor que se ve junto a cada nombre corresponde al aporte simulado a esta zona, en MW. El dibujo es conceptual y no representa tendidos reales.

## Leer el balance

- El enlace de El Bracho reúne dos aportes del esquema, la térmica del mismo nombre y la red nacional. El transporte no agrega potencia propia.
- El cupo regional suma esos dos aportes, Independencia, Escaba, Pueblo Viejo y El Cadillal. La lluvia y la tormenta modifican el reparto ilustrativo entre fuentes. El total de base sigue la historia, la dificultad y la semilla.
- A ese cupo se suman o restan los acuerdos temporales de la guardia. Se suma el refuerzo solicitado si todavía está vigente y si hay enlace. En avanzado se cuenta también lo que efectivamente aporta el grupo de emergencia a la rama elegida.
- La diferencia entre ese disponible y la potencia en uso es el margen que también se ve en el tablero. Una reserva positiva no evita por sí sola el calentamiento de una rama en el modo avanzado.

## Pedir un refuerzo

En la última guardia el enlace está interrumpido hasta las 20:12. En Simple tenés que esperar para reconectar. En Avanzado, desde el unifilar se puede asignar el grupo a una estación. Hasta que vuelva el cupo, la carga total debe quedar cubierta por el grupo, incluido el pico de arranque. Para retirarlo o moverlo, desconectá primero la carga que depende de él o esperá la llegada del aporte regional.

Hay un único cupo de **5 MWh** en cada guardia. Primero elegí una opción para comparar el margen que obtendrías con la carga actual. La orden recién se confirma al tocar **Pedir**. Si todavía dudás podés cambiar de opción o cerrar sin gastar la reserva.

| Opción | Aporte | Duración | Cuándo conviene |
| --- | --- | --- | --- |
| Pico | 15 MW | 20 min | Alcanzar el margen que demanda una reconexión. |
| Sostén | 5 MW | 60 min | Cubrir una diferencia chica durante una hora. |

No se autorizan pedidos con el enlace interrumpido ni si falta tiempo para completar la opción antes del relevo. Una tormenta bloquea la autorización de un nuevo pico. No interrumpe un pedido confirmado. Si se pierde el enlace durante un refuerzo, la potencia deja de llegar durante esa interrupción y el vencimiento se mantiene. El cupo es independiente del combustible del grupo local, de las reservas de agua potable y de los acuerdos temporales.

El aviso de los últimos cinco minutos permite anticipar qué va a pasar con el margen. Los avisos y el instante de vencimiento se guardan con la partida. El turno siguiente recibe su propio cupo.

## Integración y prueba

La opción `sources` de `createEngine` activa el módulo. El comando `{ type: 'hydro', plan: 'peak' }` o `{ type: 'hydro', plan: 'steady' }` comparte la misma validación en la vista previa y en la orden. El registro `game.sources.hydro` conserva la opción y los minutos de inicio y vencimiento aun después de retirarse el refuerzo. Un guardado anterior sin ese módulo recibe un cupo intacto al retomar una campaña compatible.

El reparto visual está en `src/power/distribution.ts`. Las restricciones y el cálculo del refuerzo residen en `src/core/sources.ts`. Las pruebas se ejecutan con `node --import tsx --test tests/fuentes.test.ts`. La [guía principal](../GUIA.md) reúne las referencias y el contexto de la ficción.
