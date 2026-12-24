"""Traza los sectores de juego usando los ejes viales y ejidos de Tucumán."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import unicodedata

import shapely as geo
from shapely.ops import split

from prepare import OUTPUT, load_sources, xy

# Puntos interiores, uno por sector. Sólo identifican la pieza de cada corte.
PINS = {
    "yerba": (479, 519), "marcos": (783, 644),
    "oeste": (1100, 756), "norte": (1394, 473),
    "centro": (1486, 792), "sur": (1317, 1100), "este": (1762, 666),
}


def normalize(name):
    return "".join(c for c in unicodedata.normalize("NFD", name.lower())
                   if not unicodedata.combining(c))


def streets(features):
    table = {}
    for (kind, _), feature in features.items():
        tags = feature.get("tags", {})
        highway = tags.get("highway")
        if kind != "way" or not highway or highway.endswith("_link") or not tags.get("name"):
            continue
        pts = list(map(xy, feature["geometry"]))
        table.setdefault(normalize(tags["name"]), []).append(geo.LineString(pts))
    return table


def axis(table, names, frame, start, stop, north_south=False):
    """Muestrear cada 10 metros y promediar las calzadas de la misma avenida.

    Los intervalos sin datos se cierran mediante segmentos rectos. La prolongación
    hacia el borde municipal usa la dirección de los últimos 150 metros.
    """
    zone = geo.box(*frame)
    lines = [line.intersection(zone) for name in names for line in table[name]
             if line.intersects(zone)]
    path = geo.union_all(lines)
    aa, bb, cc, dd = frame
    samples = []
    for a in range(start, stop + 1):
        cut = [(aa, a), (cc, a)] if north_south else [(a, bb), (a, dd)]
        points = geo.get_coordinates(path.intersection(geo.LineString(cut)))
        if len(points):
            vals = points[:, 0 if north_south else 1]
            samples.append((a, float((vals.min() + vals.max()) * .5)))
    if len(samples) < 16:
        raise ValueError(f"Faltan datos del eje {names}")

    def extrapolate(first, inner, endpoint):
        a, b = first
        x, y = inner
        return (endpoint, b + (endpoint - a) * (y - b) / (x - a))

    if samples[0][0] > start:
        samples.insert(0, extrapolate(samples[0], samples[15], start))
    if samples[-1][0] < stop:
        samples.append(extrapolate(samples[-1], samples[-16], stop))
    if north_south:
        samples = [(y, x) for x, y in samples]
    return geo.LineString(samples).simplify(.12)


def divide(poly, edge, pin):
    pair = list(split(poly, edge).geoms)
    if len(pair) != 2:
        raise ValueError(f"Se esperaban dos polígonos en el corte de {pin}, se obtuvieron {len(pair)}")
    pair.sort(key=lambda part: not part.contains(geo.Point(pin)))
    if not pair[0].contains(geo.Point(pin)):
        raise ValueError(f"Punto de referencia {pin} fuera del corte")
    return pair


def enclosed(top, bottom, left, right):
    shapes = geo.get_parts(geo.polygonize(geo.get_parts(geo.union_all([top, bottom, left, right]))))
    if len(shapes) != 1:
        raise ValueError("El casco debe estar rodeado por cuatro ejes continuos")
    return shapes[0]


def generate(table, limits):
    capital = geo.Polygon(limits["capital"])
    garden = geo.Polygon(limits["yerba"])

    # El anillo central queda determinado por las cuatro avenidas. Sus
    # prolongaciones ordenan los demás sectores hasta los límites municipales.
    north = axis(table, ["avenida belgrano", "avenida sarmiento"],
                 (970, 500, 1660, 685), 925, 1685)
    east = axis(table, ["avenida juan b. justo", "avenida avellaneda", "avenida saenz pena"],
                (1585, 398, 1725, 954), 350, 978, True)
    south = axis(table, ["ruta provincial 301", "avenida nestor kirchner", "avenida general roca",
                         "pedro miguel araoz", "avenida pedro miguel araoz"],
                 (840, 807, 1770, 1020), 831, 1880)
    west = axis(table, ["avenida mitre", "avenida leandro n. alem"],
                (1365, 621, 1450, 929), 603, 928, True)
    yb = axis(table, ["pedro maderuelo", "avenida solano vera"],
              (494, 440, 629, 835), 152, 859, True)
    parts = {}
    parts["sur"], upper = divide(capital, south, PINS["sur"])
    parts["este"], rest = divide(upper, east, PINS["este"])
    parts["norte"], middle = divide(rest, north, PINS["norte"])
    parts["oeste"], parts["centro"] = divide(middle, west, PINS["oeste"])
    parts["yerba"], parts["marcos"] = divide(garden, yb, PINS["yerba"])

    detail = {
        "microcentro": enclosed(
            axis(table, ["santiago del estero"], (1475, 684, 1635, 735), 1476, 1631),
            axis(table, ["general paz"], (1440, 829, 1609, 878), 1450, 1606),
            axis(table, ["avenida salta", "jujuy"], (1460, 670, 1525, 860), 679, 856, True),
            axis(table, ["virgen de la merced", "las heras"], (1555, 676, 1615, 892), 683, 887, True),
        ),
        "villaMarcosPaz": enclosed(
            axis(table, ["avenida aconquija"], (614, 580, 736, 620), 618, 733),
            axis(table, ["boulevard 9 de julio"], (619, 638, 722, 676), 620, 715),
            axis(table, ["belgrano"], (637, 590, 660, 651.6), 580, 672, True),
            axis(table, ["anzorena"], (696, 602, 710, 663.2), 592, 680, True),
        ),
    }

    # Insertar los mismos vértices a ambos lados de cada unión en T.
    # Así el redondeo de un punto de cruce jamás abre una cuña entre dos zonas.
    nodes = geo.extract_unique_points(geo.GeometryCollection(list(parts.values())))
    parts = {name: geo.snap(poly, nodes, .00001) for name, poly in parts.items()}
    if not geo.coverage_is_valid(list(parts.values())):
        raise ValueError("Hay bordes interiores que no coinciden")
    for key, region in parts.items():
        if not region.contains(geo.Point(PINS[key])) or not region.is_valid or region.interiors:
            raise ValueError(f"Revisar sector {key} y su referencia")
    for key, parent in [("microcentro", "centro"), ("villaMarcosPaz", "marcos")]:
        if not detail[key].within(parts[parent]):
            raise ValueError(f"El casco {key} excede su sector")
    complete = geo.union_all(list(parts.values()))
    expected = garden.union(capital)
    if expected.symmetric_difference(complete).area > 1e-6:
        raise ValueError("Quedó territorio fuera de los sectores")
    if abs(sum(poly.area for poly in parts.values()) - complete.area) > 1e-6:
        raise ValueError("Hay un solapamiento entre sectores")
    return parts, detail


def write(path, collection):
    # Más precisión en los puntos de corte para preservar el contorno.
    data = {name: [[round(x, 10), round(y, 10)] for x, y in shape.exterior.coords]
            for name, shape in collection.items()}
    path.write_text(json.dumps(data, separators=(",", ":")) + "\n", encoding="utf8", newline="\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--out", type=Path, default=OUTPUT)
    opt = parser.parse_args()
    limits = json.loads((opt.out / "limites.json").read_text(encoding="utf8"))
    parts, detail = generate(streets(load_sources(opt.cache)), limits)
    write(opt.out / "sectores.json", parts)
    write(opt.out / "cascos.json", detail)


if __name__ == "__main__":
    main()
