# Preparación del plano urbano

Los datos listos para jugar están en [public/geo](../../public/geo). El navegador los lee localmente. Python y la conexión con Overpass se usan únicamente al renovar la cartografía.

## Archivos

- [tucuman.json](../../public/geo/tucuman.json) contiene 11.261 tramos viales con 25.044 segmentos, 1.624 polígonos de superficie, 24 trazos de cursos de agua, 136 trazos ferroviarios y 15 lugares de referencia.
- [limites.json](../../public/geo/limites.json) contiene los contornos de los dos municipios, con las propiedades `yerba` y `capital`. El borde común se conserva sin simplificar.
- [sectores.json](../../public/geo/sectores.json) contiene siete anillos contiguos para el juego. [cascos.json](../../public/geo/cascos.json) detalla el microcentro y la Villa Marcos Paz histórica dentro de sus respectivos sectores.
- [OSM.md](../../public/geo/OSM.md) contiene el origen y la licencia de los datos. Conservar el crédito en la interfaz y la licencia junto a los archivos.
- [distritos-smt.geojson](../../public/geo/distritos-smt.geojson) conserva los 20 distritos del [Presupuesto Participativo de la Municipalidad de San Miguel de Tucumán](https://presupuestoparticipativo.smt.gob.ar/distritos). Para actualizarlos se descarga el [archivo municipal](https://presupuestoparticipativo.smt.gob.ar/geo/distritos.geojson) y se compara con el anterior. La función `municipal` en `src/content/tucuman/map.ts` lee un anillo por distrito y lo proyecta en el plano local. Si aparecen polígonos compuestos o islas interiores, ampliar la función antes de sustituir los datos. Una prueba controla esta condición.

El mapa incorpora el eje Aconquija–Mate de Luna y el río Salí. La extensión supera el área jugable para dar continuidad al paisaje durante los desplazamientos de cámara. El recorte comienza en 65,400° O, 26,737° S, y termina en 65,119° O, 26,930° S. Para revisar el encuadre se pueden comparar los planos provinciales de [San Miguel de Tucumán](https://rides.producciontucuman.gob.ar/wp-content/uploads/2025/05/Municipio-de-San-Miguel-de-Tucuman.pdf) y [Yerba Buena](https://rides.producciontucuman.gob.ar/wp-content/uploads/2025/05/Municipio-de-Yerba-Buena-Prov.-de-Tucuman.pdf).

## Repetir la extracción

Ejecutar desde la raíz del proyecto. El ejemplo en PowerShell usa un entorno virtual con Python 3.12 y escribe en una carpeta temporal para permitir revisar el mapa antes de reemplazar el anterior.

```powershell
python -m venv .venv-geo
.\.venv-geo\Scripts\python.exe -m pip install shapely==2.1.1
.\.venv-geo\Scripts\python.exe tools/geo/prepare.py --cache .geo-cache --out .geo-revision
.\.venv-geo\Scripts\python.exe tools/geo/sectors.py --cache .geo-cache --out .geo-revision
```

La primera ejecución pide tres respuestas públicas a Overpass. Las siguientes reutilizan el contenido de la carpeta indicada con `--cache`. Una carpeta de caché nueva produce un recorte actualizado. OpenStreetMap cambia a diario. Si un lugar se trasladó a otro objeto, revisar los identificadores de `POIS` antes de regenerar los archivos.

El recorte incluido corresponde a respuestas de la base OSM del 26 de diciembre de 2026 a la 01:15:06 y 01:16:05 UTC, durante la noche del 25 en Tucumán. El proceso de preparación se comprobó con las mismas respuestas en dos directorios y dio los mismos archivos. Las respuestas completas quedan fuera del juego.

## Sistema de coordenadas

La posición de juego es un par `[x, y]` en un plano local con el norte hacia arriba. Aproximadamente una unidad equivale a diez metros. Se redondea a una décima de unidad. Para registrar un punto conocido en grados decimales con signo se emplean estas fórmulas.

```text
x = (longitud + 65.36) × 10000
y = (-26.76 - latitud) × 11200
```

La plaza Independencia se ubica en `[1561.5, 789.2]`. La rotonda El Corte se ubica en `[452.8, 546.1]`. La distancia en pantalla entre ambas permite comprobar que el mapa no se estiró al cambiar de tamaño.

## Estructura del recorte

| Colección | Campos | Uso |
| --- | --- | --- |
| `roads` | `level`, `points` | Niveles del 0 al 3. Calle local, terciaria, secundaria y vía principal. |
| `areas` | `kind`, `points` | Anillos exteriores ordenados de fondo a frente. Uso urbano, parcelas agrícolas, industria, bosque, parques o agua. |
| `rivers`, `rails` | listas de puntos | Ejes abiertos que continúan a lo largo del encuadre. |
| `landmarks` | `name`, `kind`, `point`, `description` | Nombres, posiciones y notas breves. Los puntos proceden de objetos de OSM. |

Las superficies urbanas corresponden a recintos rotulados en OSM. También hay calles en manzanas sin etiqueta de uso del suelo. La trama vial es una referencia más completa para distribuir luces. El agua conserva su contorno donde hay polígonos disponibles y su eje donde solo se dispone del curso. Las áreas ignoran islas interiores pequeñas para facilitar el renderizado. Este procesamiento no utiliza los elementos eléctricos de OSM.

Las notas de los lugares son originales. Referencias de contexto para la [Casa Histórica](https://www.argentina.gob.ar/node/412295), el [Cristo Bendicente](https://www.institucionalturismotuc.gob.ar/noticias/noticia/238/Hist%C3%B3rico%3A%2BEl%2BCristo%2BBendicente%2Bde%2BSan%2BJavier%2Bya%2Bluce%2Bcompletamente%2Brenovado) y el [parque Percy Hill](https://yerbabuena.gob.ar/llego-el-fin-de-semana-estas-son-las-actividades-para-disfrutar-de-la-ciudad/).

## Delimitación de los sectores

El programa `sectors.py` lee las mismas respuestas de OSM que `prepare.py` y el archivo `limites.json` recién generado. Para cada corredor busca las calles por nombre dentro de una ventana geográfica. Muestrea el eje cada diez metros y toma el punto medio de ambas calzadas cuando la avenida es de doble traza. Completa los tramos sin calle dibujada mediante segmentos rectos y prolonga los extremos hasta el límite municipal cuando es necesario.

Los siete polígonos son áreas de juego recortadas por avenidas. Los tres recintos históricos y urbanos se dibujan siguiendo los ejes de sus calles, con una precisión pensada para una vista de ciudad. Las veredas y parcelas individuales quedan fuera de esta interpretación.

| Sector | Líneas que lo definen |
| --- | --- |
| Centro | Sarmiento al norte, Avellaneda y Sáenz Peña al este, General Roca al sur, Mitre y Leandro N. Alem al oeste. |
| Norte | Desde Belgrano y Sarmiento hasta el límite municipal norte, al oeste de Juan B. Justo. |
| Este | Desde Juan B. Justo, Avellaneda y Sáenz Peña hacia el Salí, hasta Pedro Miguel Aráoz. |
| Sur | Al sur del corredor de la RP 301, Néstor Kirchner, General Roca y Pedro Miguel Aráoz. |
| Oeste | Desde el límite con Yerba Buena hasta Mitre y Alem, entre los sectores Norte y Sur. |
| Yerba Buena oeste y este | Pedro Maderuelo y Solano Vera se unen en Aconquija. En el área sin urbanizar al norte de Perón se prolonga el eje de Maderuelo hasta el perímetro. |

El área central corresponde a la [descripción urbana de las cuatro avenidas publicada en Cuaderno Urbano](https://www.arq.unne.edu.ar/cuaderno-urbano-nro-30-3/). Dentro de ella, el **microcentro** sigue Santiago del Estero, Virgen de la Merced y Las Heras, General Paz, Salta y Jujuy. El criterio para este perímetro de 54 manzanas proviene de [La Gaceta](https://www.lagaceta.com.ar/nota/979688/opinion/gran-capital-implora-identidad.html).

En el sector este de Yerba Buena, **Villa Marcos Paz** abarca las cinco por cinco manzanas alrededor de la plaza Nougués, entre Aconquija, Anzorena, bulevar 9 de Julio y Belgrano. La referencia es el artículo 81, inciso 1 del [Código de Ordenamiento Urbano de Yerba Buena](https://yerbabuena.gob.ar/wp-content/uploads/2026/03/COU-2025.pdf#page=41), junto al [plano municipal de barrios](https://yerbabuena.gob.ar/wp-content/uploads/2024/05/barrios_de_yerba_buena.pdf).

El script comprueba que cada sector contenga su referencia, que los dos recintos menores estén dentro de sus sectores y que la unión cubra la totalidad de los ejidos. Inserta nodos comunes en los encuentros de tres sectores y comprueba la coincidencia exacta de los bordes. Requiere Shapely 2.1 con GEOS 3.12 o posterior para validar la cobertura.

## Incorporar otra ciudad

Mantener la estructura de datos y ajustar el recorte, la proyección, los hitos y la comprobación de los contornos municipales. Usar nombres de archivo distintos para la ciudad nueva. El motor de juego define las áreas de suministro y no necesita descargar cartografía durante la partida.
