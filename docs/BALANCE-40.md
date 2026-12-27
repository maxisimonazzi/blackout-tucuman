# Pruebas y balance de BLACKOUT v4.0

El objetivo es que las seis misiones se puedan resolver con la información disponible durante la guardia. El jugador puede terminar aunque pierda la misión. La tercera estrella exige resolverla, cerrar con todos los usuarios con luz y alcanzar al menos 85 puntos.

## Cómo repetir la prueba

Desde la raíz del proyecto con las dependencias de desarrollo instaladas, ejecutá los siguientes comandos.

```powershell
npm test
npm run balance -- 42 777 1123 17 16 91 2000 4 2026 482
npm run build
```

El [simulador de pruebas](../tools/balance.ts) recorre diez semillas, tres dificultades, dos modos, seis guardias y dos estrategias. Cada campaña arrastra los resultados de la guardia anterior. Ambas estrategias responden los mismos llamados. La pasiva deja la red como está. La activa prioriza hospital y agua, rota según el tiempo de corte, envía cuadrillas, verifica reclamos, consulta el margen y vigila el calentamiento de las estaciones. Conoce la hora del brindis y la del relevo. No consulta el calendario oculto de averías.

El programa comprueba que la misión y la nota se conserven al guardar y volver a abrir cada cierre. Devuelve un error si la estrategia activa pierde una misión, deja usuarios sin servicio al entregar o llega al brindis con déficit. Para una revisión rápida, `npm run balance` usa tres semillas.

## Qué ocurrió en la simulación

Las 360 guardias activas lograron su misión y terminaron con servicio pleno. Las otras 360 sirvieron como referencia. Cada celda muestra la nota media sobre 100 con intervención y sin ella, redondeada a enteros.

| Dificultad y modo | Diciembre | Navidad | Cerro | Clásico | Madrugada | El Bracho |
| --- | --- | --- | --- | --- | --- | --- |
| Tranquila · Simple | 92 / 6 | 93 / 5 | 93 / 6 | 92 / 40 | 92 / 15 | 87 / 15 |
| Tranquila · Avanzado | 92 / 10 | 93 / 5 | 93 / 9 | 90 / 14 | 92 / 15 | 87 / 15 |
| Normal · Simple | 88 / 8 | 87 / 6 | 90 / 7 | 88 / 37 | 89 / 16 | 85 / 15 |
| Normal · Avanzado | 88 / 11 | 88 / 6 | 89 / 10 | 88 / 12 | 89 / 16 | 85 / 15 |
| Brava · Simple | 82 / 8 | 84 / 9 | 84 / 9 | 83 / 37 | 86 / 17 | 83 / 15 |
| Brava · Avanzado | 82 / 11 | 84 / 9 | 84 / 10 | 84 / 12 | 86 / 17 | 83 / 15 |

En Brava completar la misión a menudo deja la nota por debajo de la tercera estrella. En Avanzado un margen global positivo puede coexistir con una rama recalentada. La estrategia atiende la alarma de la estación y espera a que se enfríe. Son resultados de una estrategia automatizada sobre una muestra acotada. No miden cuántos jugadores nuevos ganarían.

## Ajustes que se probaron

- En Navidad el aporte sube 90 MW de las 23:42 a las 00:16. El cambio se incorpora después del sorteo de los cupos para conservar el resto de la semilla. La cobertura se fija con las órdenes anteriores a las 00:00. Actuar en pausa después del brindis conserva ese resultado.
- En el clásico cuentan los minutos efectivamente jugados. Una interrupción que empieza al terminar el partido queda fuera del objetivo. Se registran la pérdida y el regreso de la reserva sanitaria.
- En la última guardia se evita restituir carga sin potencia disponible antes de las 20:12. En Avanzado se admite el grupo local cuando puede cubrir el arranque. El margen y el servicio del relevo deciden el resultado.
- El final distingue las mejores marcas de los resultados recientes. Una campaña de 18 estrellas en los seis informes recientes obtiene el desenlace de excelencia aunque un barrio haya acumulado una espera larga.

## Controles de la edición entregada

- Pasaron 138 pruebas automatizadas. La comprobación de tipos y la compilación de la edición portátil y la web se completaron.
- Se generaron 92 guardados con el código de la v3.1 y se abrieron y guardaron otra vez con la v4.0 en los dos modos. Se controlaron el minuto, las estadísticas y la cantidad de mensajes. Cada guardia recibió el cupo hidroeléctrico intacto.
- En Chrome, con pantallas simuladas de 320, 390 y 1440 píxeles de ancho, se recorrieron la práctica, la campaña, las misiones, las dos opciones de refuerzo, el apagón inicial y la vuelta del enlace. Se probó recargar con el refuerzo en curso, usar atajos y jugar con movimiento reducido.
- Para probar la despedida se cargaron cinco informes y una sexta guardia en sus últimos diez minutos generados por el motor. En la interfaz se recuperó el último sector, se llegó al relevo y se recorrieron las cinco páginas, los tres diarios, la despedida de FM, el informe y la segunda lectura. Una repetición con una estrella mantuvo el récord de tres.
- Se abrió el archivo portátil sin conexión y se repitió la carga de la edición web sin red después de preparar la caché local.

## Prueba pendiente con personas

Conviene observar una primera partida sin dar instrucciones. Registrar en qué paso necesita ayuda el jugador, si reconoce la diferencia entre potencia y energía disponible, cuándo entiende que el móvil repara pero no reconecta y qué haría distinto al repetir la guardia. La duración de tres minutos de la práctica es orientativa.
