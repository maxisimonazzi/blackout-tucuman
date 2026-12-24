# Dibujo del territorio

El fondo es una vista cenital de despacho compuesta en Canvas 2D. El trazado vial, los cursos de agua y las áreas verdes proceden de la cartografía de cada ciudad. Los techos, luces, tránsito y detalles de los estadios se generan para el juego. Su posición y su brillo no representan mediciones nocturnas.

## Contrato del mapa

`createTerrain(geo, zones, seed, dem?)` prepara las texturas una sola vez. Recibe las vías, superficies, ríos, ferrocarriles y referencias del tipo `GeoData`, los polígonos de cobertura por identificador y una semilla. El cuarto parámetro es opcional.

- La proyección es plana, con el norte arriba. Se recomienda una unidad por cada 10 metros para preservar la escala de calles y edificios. La primera plaza de las referencias sirve como centro de mayor densidad.
- Si el plano necesita otro encuadre, agregar a los datos geográficos la propiedad `bounds` con `x`, `y`, `w` y `h`. Incluir un margen de alrededor del 10 % sin zonas jugables para desvanecer los bordes. El recorte predeterminado de Tucumán tiene esquina superior izquierda en (−400, −250) y mide 2810 × 2150 unidades.
- Los polígonos de `zones` comparten las coordenadas de las calles. No deben superponerse. La luz del exterior permanece tenue.
- La aplicación transforma el contexto al espacio de mundo antes de llamar a `draw(ctx, view, power, time, night)`. La vista contiene la esquina superior izquierda y el tamaño en unidades de mundo, además de `scale` en píxeles CSS por unidad. `power` indica de 0 a 1 por zona. El tiempo se expresa en segundos y `night` varía de 0 a 1. Dejar fijo el tiempo si se prefiere reducir movimiento.
- Usar `dispose()` al cambiar de ciudad o desmontar el mapa para liberar los lienzos. El límite de las texturas principales es de 12 megapíxeles por capa y baja a 5 en pantallas compactas.

## Grilla de relieve opcional

El binario comienza con siete números de 32 bits en coma flotante, en orden de bytes de menor a mayor peso. Indican columnas, filas, coordenada x inicial, coordenada y inicial, paso en unidades del mapa, altura de base en metros y factor vertical. Después hay un byte sin signo por muestra, en filas de oeste a este y de norte a sur. La altura es la base más el byte multiplicado por el factor.

El relieve de San Javier usa datos de [Mapzen Terrain Tiles en AWS Open Data](https://registry.opendata.aws/terrain-tiles/). SRTM data courtesy of the U.S. Geological Survey. El script `elevation.py` explica cómo reproducir el mosaico, reproyectarlo a las coordenadas del juego, recortarlo y cuantificarlo. La malla de Tucumán mide 448 × 640 muestras espaciadas unos 70 metros. El sombreado artístico añade textura de vegetación. [Créditos del conjunto original](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

La grilla forma parte del paquete local. Jugar o compilar el proyecto no requiere Python ni descargas de altitud.
