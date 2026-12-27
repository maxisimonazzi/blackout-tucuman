# BLACKOUT v4.2 · Balance de las seis guardias

**Qué se midió.** La guardia exige tomar decisiones, pero tiene que dejarte unos segundos para leer el tablero. Con la misma situación inicial, sostener el déficit hasta el último instante antes del corte automático daba mejores notas que atenderlo pronto. También se podía ganar el clásico atendiendo solo las llamadas y recibir 15 puntos de Equidad por pasar toda la noche sin luz.

## Reglas de esta edición

- **Déficit.** Los primeros cinco minutos con margen negativo de cada guardia tienen tolerancia para el puntaje. Son acumulados. Después, cada minuto en rojo afecta el rubro Red y la falta de potencia cuenta al evaluar la continuidad del servicio. Cada relevo empieza con su propia tolerancia. Si retomás un guardado de una versión anterior, se empieza a medir desde la reanudación.
- **Protección.** Conserva sus 20 minutos. Con margen suficiente el contador baja dos minutos por cada minuto jugado. Recuperar margen evita que se dispare el corte, pero el tiempo ya pasado en rojo queda registrado. Las órdenes en pausa permiten revisar y corregir la situación sin consumir tiempo.
- **Equidad.** La diferencia entre el sector más afectado y el promedio sigue importando. La nota tiene un techo proporcional al servicio que se consiguió sostener. En el apagón completo el techo es cero.
- **Hasta el silbato.** Sigue siendo obligatorio conservar la reserva del hospital y evitar el apagón general entre las 19:00 y las 20:45. En esos 105 minutos, la cobertura debe alcanzar el 55 % al menos durante 90 minutos en total. También hay que reponer luz, al menos al 50 %, en los sectores que sufrieron averías en la previa. La reconexión debe durar al menos un minuto jugado antes del silbato. La falla del Oeste cerca del cierre puede tardar más que el tiempo restante, así que queda fuera de ese último requisito.
- **Estrellas.** Se conserva una por terminar, dos por cumplir la misión y tres por cumplirla, llegar a 85 puntos y entregar todos los sectores a pleno.

### Cálculo de la nota

En cada minuto de déficit posterior a la tolerancia se multiplica la fracción de usuarios con servicio por la fracción de la carga que falta cubrir. La suma da los minutos equivalentes de exposición. Con toda la ciudad conectada y 80 MW de aporte para 100 MW de carga, cinco minutos así suman un minuto equivalente, una vez usada la tolerancia.

El [modelo de puntaje](../src/core/model.ts) suma esa exposición al promedio ponderado de minutos sin luz. Usa el resultado para Continuidad y para el techo de Equidad. En Red, a los descuentos por disparos y averías pendientes se agrega un riesgo proporcional al turno. Vale `(2 × minutos en rojo tras la tolerancia + 4 × exposición) / duración`, aplicado sobre los diez puntos del rubro. Los seis rubros conservan sus máximos, suman cien y se redondean de manera individual.

## Cómo reproducirlo

Desde la raíz del proyecto, con las dependencias de desarrollo instaladas, ejecutá lo siguiente.

```powershell
npm run check
node --import tsx --test tests/fairness.test.ts tests/missions.test.ts tests/engine.test.ts tests/episodes.test.ts
npm run balance -- 42 777 1123 17 16 91 2000 4 2026 482
npm run balance -- fair
npm run balance -- ritmo
npm run balance -- fair 1 2 3 5 6 7 8 9 10 11 12 13 14 15 18 19 20 21 22 23 24 25 26 27 28 29 30 1101 77777 999999
```

Las cuatro corridas del [simulador](../tools/balance.ts) suman 1740 turnos, incluidos controles repetidos. Cada cierre se guarda y vuelve a cargar para verificar que se mantengan la nota y el estado de la misión. Las 39 pruebas focalizadas pasaron. Las pruebas del [puntaje](../tests/fairness.test.ts) y de [misiones](../tests/missions.test.ts) cubren, entre otros casos, los cinco minutos de tolerancia, el enfriamiento del relé, las órdenes en pausa y los límites exactos del partido.

### Campaña completa con relevo · 720 turnos

Diez semillas, tres dificultades, dos modos, seis guardias y dos estrategias. La primera responde llamadas, asigna cuadrillas y controla el margen cada cuatro minutos o de inmediato ante un déficit. En Avanzado también protege las estaciones al reducir la carga y rearma las que se enfriaron. La segunda solo responde llamadas. Ambas eligen las mismas respuestas y cada campaña hereda su propio relevo.

Las 360 guardias activas cumplieron la misión y terminaron con toda la ciudad conectada. Las 60 pasivas del clásico perdieron la misión. Las 60 pasivas de El Bracho terminaron con cero en Equidad. Cada celda muestra la nota media de la estrategia activa y de la pasiva, redondeadas al entero.

| Dificultad y modo | Diciembre | Navidad | Cerro | Clásico | Madrugada | El Bracho |
|---|---|---|---|---|---|---|
| Tranquila · Simple | 92 / 6 | 92 / 5 | 93 / 6 | 92 / 40 | 92 / 15 | 87 / 0 |
| Tranquila · Avanzado | 92 / 4 | 93 / 5 | 92 / 5 | 90 / 4 | 92 / 15 | 87 / 0 |
| Normal · Simple | 88 / 8 | 87 / 5 | 90 / 7 | 88 / 37 | 89 / 16 | 85 / 0 |
| Normal · Avanzado | 88 / 5 | 88 / 5 | 89 / 6 | 88 / 4 | 89 / 16 | 85 / 0 |
| Brava · Simple | 82 / 8 | 84 / 6 | 84 / 8 | 83 / 37 | 86 / 16 | 82 / 0 |
| Brava · Avanzado | 82 / 5 | 84 / 6 | 84 / 7 | 84 / 4 | 86 / 16 | 82 / 0 |

### Guardia aislada en Normal simple · 480 turnos

Las dos corridas siguientes usan las mismas diez semillas de la campaña. Cada guardia parte sin relevo, con la misma respuesta a las llamadas para todos los perfiles.

- `fair` compara al jugador atento, al que espera 18 minutos de sobrecarga y al pasivo. El atento revisa cada minuto, despacha ante averías e intenta reponer sin déficit. Quien demora usa las mismas prioridades pero intenta dar luz aunque falte potencia, alivia al llegar al umbral y vuelve a conectar en cuanto baja la cuenta. Regulariza los últimos 16 minutos.
- `ritmo` repite el control atento. Compara a quien revisa todo cada seis minutos y a quienes demoran hasta 2, 17 o 19 minutos de sobrecarga. El umbral de dos permite enfriar por completo el relé con un único minuto en verde.

| Guardia | Atento | Cada 6 min | Demora 2 | Demora 17 | Demora 18 | Demora 19 | Pasivo |
|---|---:|---:|---:|---:|---:|---:|---:|
| Diciembre | 87,9 | 87,3 | 76,4 | 77,0 | 77,0 | 77,0 | 8,1 |
| Navidad | 86,9 | 86,5 | 76,9 | 78,0 | 78,0 | 78,0 | 5,4 |
| Cerro | 88,6 | 88,1 | 81,9 | 82,0 | 82,0 | 82,0 | 7,3 |
| Clásico | 86,9 | 86,0 | 78,3 | 79,0 | 79,0 | 79,1 | 36,3 |
| Madrugada | 89,2 | 88,7 | 85,4 | 85,0 | 85,0 | 85,2 | 15,8 |
| El Bracho | 83,6 | 82,9 | 77,5 | 77,3 | 77,3 | 77,3 | 0,0 |

En las 240 comparaciones de igual semilla y guardia, la atención inmediata superó a los cuatro perfiles de demora. El perfil que revisa cada seis minutos cumplió las 60 misiones y cerró con suministro pleno. Su mayor diferencia media con el atento fue 0,9 puntos en el clásico.

### Comprobación adicional · 540 turnos

Se repitió `fair` con 30 semillas distintas. El perfil atento completó 180 de 180 misiones y entregó a pleno en las 180 guardias. Superó la demora en 179 pares. En Madrugada, semilla 77777, ambos obtuvieron 87. El perfil de demora había acumulado 57 minutos en rojo, con poco déficit por minuto. Al redondear los rubros, el ahorro en cortes compensó el descuento. Se conservó el empate.

En conjunto hubo 419 pares favorables al atento, un empate y ninguna victoria de la demora entre los 420 pares ensayados. Es posible conseguir tres estrellas con demora en algunos turnos, especialmente en Madrugada. Las estrellas dependen del desempeño total.

## Límites de estas pruebas

Los perfiles tienen prioridades fijas y responden las llamadas de inmediato. Conocen los objetivos públicos, como la hora del brindis. No leen el guion futuro para decidir qué reparar. El perfil de seis minutos aplica varias órdenes en la misma pausa y representa solo una posible cadencia de juego. La comparación directa contra la demora se hizo en Normal simple. La campaña completa cubre las tres dificultades y ambos modos con dos estrategias distintas. Queda por observar a personas jugando para evaluar si entienden los avisos y si el ritmo les resulta entretenido.

[Guía del juego](../GUIA.md) · [Pruebas anteriores de la v4.0](BALANCE-40.md)
