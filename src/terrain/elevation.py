"""Recortar un DEM Terrarium de Mapzen. Herramienta opcional con NumPy y Pillow.

Uso desde la raíz del proyecto con los seis mosaicos en un directorio local:
    python src/terrain/elevation.py DIRECTORIO public/geo/san-javier.bin
Cada archivo X-Y.png viene de
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/X/Y.png
con X de 651 a 652 e Y de 1181 a 1183.

Terreno SRTM, cortesía de U.S. Geological Survey, vía Mapzen Terrain Tiles.
Modificaciones: mosaico, reproyección, recorte y cuantificación para sombreado.
Fuentes: https://registry.opendata.aws/terrain-tiles/
https://github.com/tilezen/joerd/blob/master/docs/attribution.md
"""

import sys
import struct
from pathlib import Path

import numpy as np
from PIL import Image


def height(x, y):
    path = Path(sys.argv[1]) / f"{x}-{y}.png"
    channels = np.array(Image.open(path), dtype=np.float64)
    return (channels[:, :, 0] * 256 + channels[:, :, 1]
            + channels[:, :, 2] / 256 - 32768)


dem = np.block([[height(x, y) for x in (651, 652)] for y in (1181, 1182, 1183)])
cols, rows, x0, y0, step = 448, 640, -1980, -1490, 7
lon = (x0 + step * np.arange(cols)) / 10000 - 65.36
lat = -(y0 + step * np.arange(rows)[:, None]) / 11200 - 26.76
u = ((lon + 180) / 360 * 2048 - 651) * 256 - 0.5
v = ((1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) * 1024 - 1181) * 256 - 0.5
assert u.min() >= 0 and u.max() < 511 and v.min() >= 0 and v.max() < 767
ix, iy = u.astype(int), v.astype(int)
fx, fy = u - ix, v - iy
grid = ((dem[iy, ix] * (1 - fx) + dem[iy, ix+1] * fx) * (1 - fy)
        + (dem[iy+1, ix] * (1 - fx) + dem[iy+1, ix+1] * fx) * fy)
base = np.floor(grid.min())
scale = np.ceil((grid.max() - base) / 255)
with open(sys.argv[2], 'wb') as out:
    out.write(struct.pack('<7f', cols, rows, x0, y0, step, base, scale))
    out.write(np.rint((grid - base) / scale).astype('uint8').tobytes())
