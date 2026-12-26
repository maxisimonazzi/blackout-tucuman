# BLACKOUT v4.3 · La voz de Vero

## Qué cambió en la guardia

Al iniciar una campaña, Vero acompaña las flechas con intervenciones grabadas. El retrato pequeño **dentro de la pista** repite la indicación. El de la **barra superior** o la tecla **H** pide ayuda sobre lo que sucede ahora. El texto muestra importes, nombres de barrio, porcentajes y minutos que pueden variar.

En **☰** están los controles de sonido, voz, volumen, sugerencias y pausa de emergencia. Si silenciás la voz, conservás texto y flechas. A velocidad 2× o 4×, con sugerencias y pausa de emergencia activadas, Vero detiene el reloj cuando detecta un nuevo déficit o una estación que empieza a calentarse. Podés corregir la situación con el reloj detenido y reanudar a tu ritmo. El simulador no confirma órdenes por vos.

- Hay 55 tomas de voz locales. Se usó la misma voz sintética de FM del Parque. El juego funciona sin servicios de voz ni micrófono. El [archivo de transcripciones](../src/coach/spoken.json) contiene el texto de cada grabación.
- Al cambiar de indicación se interrumpe la anterior. Si se abre el teléfono o una ventana, se silencia la explicación del mapa. El unifilar tiene sus propias intervenciones. El volumen del ambiente baja al hablar Vero.
- En **Avanzado → U → Practicar** hay un ensayo independiente de siete pasos. Podés transferir, activar el grupo, apagarlo, esperar el enfriamiento y rearmar. La [guía del unifilar](UNIFILAR-VERO.md) incluye un ejemplo sobre el clásico.
- En Navidad, si el 90 % de cobertura queda fuera de alcance directo entre las 23:40 y el brindis, la ayuda de Simple compara rotaciones y el único refuerzo disponible. Advierte antes de gastarlo. En Avanzado también puede indicar el grupo local. Una nueva orden o el paso del tiempo puede cambiar la recomendación.

![Vero indica la primera de dos transferencias en el unifilar durante el clásico](vero-unifilar.png)

## Cómo se comprobó

Las pruebas son reproducibles en PowerShell desde el proyecto con las dependencias instaladas.

```powershell
npm run check
npm test
npm run build
node --import tsx tools/gridCoach.ts (1..60)
node --import tsx tools/gridCoach.ts --todas
```

Las 176 pruebas de la entrega incluyen el motor, las recomendaciones, la práctica, los archivos de audio y los guardados. La comparación de estrategias de [balance](BALANCE-42.md) usa las reglas que se mantienen en esta edición. El [lector de guardados](GUARDADOS.md) permite continuar los turnos anteriores.

### Resultados de los jugadores que siguen a Vero

Las simulaciones corren en dificultad Normal. El jugador interviene cada ocho minutos simulados y al recibir un llamado. Ejecuta en pausa las maniobras viables sugeridas, consultando de nuevo hasta que no haya otra orden concreta. El programa detiene la prueba ante una orden repetida en la misma pausa o una operación inválida. El jugador no conoce el calendario de incidentes futuros.

| Serie | Misiones | Cierres con servicio pleno | Disparos térmicos |
| --- | ---: | ---: | ---: |
| Solo Avanzado, primeras cuatro guardias, 60 semillas, primera respuesta | 240/240 | 240/240 | 0 |
| Simple, seis guardias, diez semillas, primera respuesta | 59/60 | 60/60 | No aplica |
| Simple, mismas condiciones, segunda respuesta | 60/60 | 60/60 | No aplica |
| Avanzado, seis guardias y las dos políticas de respuesta | 120/120 | 120/120 | 0 |

Son dos series con casos compartidos. En la segunda serie, la misión perdida corresponde a Navidad en Simple, semilla 777. Con la primera respuesta el jugador usó recursos en los clubes y revisó el tablero por última vez antes del brindis a las 23:52. Al llegar las doce, la cobertura del minuto previo quedó por debajo del 90 %. La guardia siguió y a la hora de entrega todos tenían servicio.

En otra comprobación, un perfil que solo respondió llamados perdió el objetivo del clásico en las 120 combinaciones de dos modos, dos políticas de respuesta y semillas 1 a 30. El perfil que sostuvo el apagón de la sexta guardia con la semilla 42 obtuvo cero en Equidad. En las 420 comparaciones del estudio de balance, atender el déficit a tiempo superó la estrategia de demora en 419. Hubo un empate.

### Alcance

Los perfiles miden si las reglas responden a las órdenes. Son capaces de hacer varias maniobras seguidas sin que corra el tiempo. Todavía hace falta observar qué entiende una persona que juega por primera vez. Las pruebas de interfaz usaron Chrome con pantallas de escritorio y tamaños móviles emulados. Se verificaron los seis pasos hablados, el control de sonido, la pausa a velocidad 4×, el ensayo aislado, el guardado anterior y los 55 audios en caché sin conexión.

[Volver a la guía principal](../GUIA.md)
