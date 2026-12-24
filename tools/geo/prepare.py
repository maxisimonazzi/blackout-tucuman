#!/usr/bin/env python3
"""Prepara un plano vectorial local de Tucumán a partir de datos de OSM.

Requiere Python >= 3.10 y Shapely >= 2. El juego no ejecuta este archivo.
Para repetirlo sin red, indicar la carpeta de respuestas originales con --cache.
"""
from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import json

import shapely as shp

OUTPUT = Path(__file__).resolve().parents[2] / "public" / "geo"
OVERPASS = "https://overpass-api.de/api/interpreter"
QUERIES = {
    "tucuman-source": '[out:json][timeout:120][bbox:-26.93,-65.40,-26.737,-65.119];(way[highway~"^(primary|secondary|tertiary|unclassified|residential|road|living_street|motorway|trunk|motorway_link|primary_link|secondary_link|trunk_link|tertiary_link)$"]; way[natural~"^(water|wood|forest|scrub)$"]; way[landuse]; way[leisure]; way[railway=rail]; way[waterway=river]; relation[water=river]; relation[boundary=administrative]; node[place];);out tags geom;',
    "relations": '[out:json][timeout:90];(relation(3486116);relation(3486117);relation(1466822);relation(1333899);relation(1335691);relation(1335971);relation(1360611););out body geom;',
    "extra": '[out:json][timeout:60][bbox:-26.93,-65.4,-26.737,-65.119]; (relation[leisure=park]; relation[natural=wood]; relation[landuse=residential]; relation[landuse=forest]; relation[landuse=grass]; relation[natural=water]; nwr[name~"Casa de Gobierno|Casa Histórica|Monumento del Bicentenario|Parque 9 de Julio|Parque Nueve de Julio|El Cristo|Cristo Bendicente|Cristo de San Javier|Catedral de|Parque Avellaneda|Terminal de Ómnibus|Plaza Urquiza|Reserva Experimental|Parque Sierra|Parque San Martín|Plaza San Martín|Lago San Miguel|Jardín Botánico"];); out body geom;',
}

# Coordenadas planas locales. Cada unidad de juego equivale a unos 10 metros.
BOUNDS = shp.box(-400, -250, 2410, 1900)
MUNICIPALITIES = {3486116: "yerba", 3486117: "capital"}
ROAD_CLASSES = {
    "motorway": 3, "trunk": 3, "primary": 3,
    "secondary": 2, "tertiary": 1, "residential": 0, "unclassified": 0,
    "road": 0, "living_street": 0,
}

# El identificador de OSM determina la posición. Las notas son texto del juego.
POIS = [
    ("way", 83586371, "Plaza Independencia", "plaza",
     "El corazón del centro tucumano. A un costado de la plaza se levanta la Casa de Gobierno."),
    ("relation", 1362457, "Parque 9 de Julio", "park",
     "Una gran extensión verde al este de la Capital, entre la trama del centro y el río Salí."),
    ("way", 102807256, "Parque Percy Hill", "park",
     "Este jardín botánico de Yerba Buena conserva un pequeño rincón de selva en plena ciudad."),
    ("way", 89173930, "Parque Guillermina", "park",
     "Un largo corredor verde en el oeste de San Miguel, junto a la avenida Mate de Luna."),
    ("way", 615748755, "Monumental José Fierro", "stadium",
     "La cancha de Atlético Tucumán. Las luces del Monumental se distinguen al norte del centro."),
    ("way", 89980089, "La Ciudadela", "stadium",
     "Estadio de San Martín de Tucumán. Los días de partido, las calles del barrio se visten de rojo y blanco."),
    ("way", 87896967, "Casa Histórica", "historic",
     "En esta casa de la calle Congreso se declaró la Independencia argentina el 9 de julio de 1816."),
    ("way", 98347976, "Casa de Gobierno", "historic",
     "El edificio de la Gobernación mira hacia la plaza Independencia desde su lado oeste."),
    ("way", 87317879, "Plaza Urquiza", "plaza",
     "Punto de encuentro de Barrio Norte y referencia para orientarse al norte del microcentro."),
    ("way", 85532883, "Parque Avellaneda", "park",
     "Una pausa verde junto al eje de la avenida Mate de Luna, camino al centro."),
    ("node", 2000655530, "Cristo Bendicente", "nature",
     "Desde San Javier, la vista se abre sobre Yerba Buena y el valle iluminado de la Capital."),
    ("way", 368765199, "Plaza San Martín", "plaza",
     "Una de las principales plazas de Barrio Sur, al sur del casco histórico."),
    ("way", 87091962, "Rotonda El Corte", "other",
     "En el oeste de Yerba Buena, el recorrido por la avenida Aconquija da paso al camino hacia San Javier."),
    ("way", 547543908, "Plaza Vieja", "plaza",
     "Un punto de encuentro en Yerba Buena, hacia el sur de la avenida Aconquija."),
    ("way", 259730312, "Río Salí", "nature",
     "El río dibuja el borde oriental de San Miguel de Tucumán. Al otro lado se extiende la Banda del Río Salí."),
]


def xy(coord):
    return (round((coord["lon"] + 65.36) * 10000, 1),
            round((-26.76 - coord["lat"]) * 11200, 1))


def load_sources(cache):
    result = {}
    cache.mkdir(parents=True, exist_ok=True)
    for stem, query in QUERIES.items():
        path = cache / (stem + ".json")
        if path.exists():
            raw = path.read_bytes()
        else:
            req = Request(OVERPASS, data=urlencode({"data": query}).encode(),
                          headers={"User-Agent": "BlackoutMapBuilder/1.0"})
            with urlopen(req, timeout=210) as stream:
                raw = stream.read()
        data = json.loads(raw)
        if "remark" in data:
            raise RuntimeError(data["remark"])
        if not path.exists():
            path.write_bytes(raw)
        print(stem, data["osm3s"]["timestamp_osm_base"])
        for f in data["elements"]:
            result[f["type"], f["id"]] = f
    return result


def polygon_parts(f):
    if f["type"] == "relation":
        lines = [shp.LineString([xy(p) for p in m["geometry"]])
                 for m in f.get("members", [])
                 if m["type"] == "way" and m["role"] != "inner"
                 and len(m.get("geometry", [])) >= 2]
        if not lines:
            return []
        return list(shp.get_parts(shp.polygonize(lines)))
    points = [xy(p) for p in f.get("geometry", [])]
    if len(points) < 4 or points[0] != points[-1]:
        return []
    shape = shp.Polygon(points)
    if not shape.is_valid:
        shape = shape.buffer(0)
    return list(shp.get_parts(shape))


def category(tags):
    natural = tags.get("natural")
    landuse = tags.get("landuse")
    leisure = tags.get("leisure")
    if natural == "water" or landuse == "reservoir":
        return "water"
    if natural in ("wood", "scrub", "forest") or landuse == "forest":
        return "forest"
    if leisure in ("park", "garden", "golf_course", "pitch", "stadium", "common", "playground") or landuse in ("grass", "recreation_ground", "village_green", "cemetery"):
        return "park"
    if landuse in ("farmland", "orchard", "greenfield", "meadow"):
        return "field"
    if landuse == "industrial":
        return "industrial"
    if landuse in ("residential", "retail", "commercial", "education"):
        return "urban"
    return None


def encode(coords):
    # Redondear también los puntos nuevos generados por la intersección.
    out = []
    for x, y in coords:
        pt = (round(x, 1), round(y, 1))
        if not out or pt != out[-1]:
            out.append(pt)
    return out


def clip(shape):
    return shp.get_parts(shp.intersection(shape, BOUNDS))


def export(features):
    limits = {}
    areas = []
    roads = []
    rivers = []
    rails = []
    landmarks = []
    for (obj_type, obj_id), f in features.items():
        tags = f.get("tags", {})
        if obj_type == "node":
            continue
        if obj_type == "relation" and obj_id in MUNICIPALITIES:
            poly = max(polygon_parts(f), key=lambda shape: shape.area)
            # Usar las mismas coordenadas a ambos lados de la frontera compartida.
            limits[MUNICIPALITIES[obj_id]] = encode(poly.exterior.coords)
            continue
        category_id = category(tags)
        if category_id:
            for shape in polygon_parts(f):
                for fragment in clip(shape):
                    if fragment.geom_type == "Polygon" and fragment.area > 8:
                        points = encode(fragment.simplify(.4).exterior.coords)
                        areas.append({"kind": category_id, "points": points})
        if obj_type != "way" or len(f.get("geometry", [])) < 2:
            continue
        highway = tags.get("highway", "").removesuffix("_link")
        road = highway in ROAD_CLASSES
        river = tags.get("waterway") == "river"
        rail = tags.get("railway") == "rail"
        if not (road or river or rail):
            continue
        path = shp.LineString([xy(p) for p in f["geometry"]])
        for line in clip(path):
            if line.geom_type != "LineString" or line.length < .2:
                continue
            points = encode(line.simplify(.25).coords)
            if road:
                level = ROAD_CLASSES[highway]
                if tags.get("name") in ("Avenida Aconquija", "Avenida Mate de Luna"):
                    level = 3
                roads.append({"level": level, "points": points})
            elif river:
                rivers.append(points)
            elif rail:
                rails.append(points)
    roads.sort(key=lambda item: item["level"])
    order = ["urban", "field", "industrial", "forest", "park", "water"]
    areas.sort(key=lambda item: order.index(item["kind"]))
    for kind, object_id, name, tag, description in POIS:
        obj = features[kind, object_id]
        if kind == "node":
            pos = xy(obj)
        elif obj["tags"].get("waterway") == "river":
            line = shp.LineString([xy(p) for p in obj["geometry"]])
            pos = encode(line.interpolate(.75, normalized=True).coords)[0]
        else:
            poly = max(polygon_parts(obj), key=lambda shape: shape.area)
            pos = encode(poly.centroid.coords)[0]
        landmarks.append({"name": name, "kind": tag, "point": pos, "description": description})
    print("Vías", Counter(road["level"] for road in roads))
    print("Superficies", Counter(area["kind"] for area in areas))
    if limits.keys() != {"yerba", "capital"} or len(roads) < 9000 or len(areas) < 500:
        raise ValueError("Faltan datos del recorte de Tucumán. Revisar las respuestas de Overpass.")
    left, right = shp.Polygon(limits["yerba"]), shp.Polygon(limits["capital"])
    if not left.is_valid or not right.is_valid or not left.touches(right):
        raise ValueError("El borde compartido de los municipios es inválido o se solapa.")
    return {"roads": roads, "areas": areas, "rivers": rivers, "rails": rails,
            "landmarks": landmarks}, limits


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--cache", type=Path, required=True)
    args.add_argument("--out", type=Path, default=OUTPUT)
    opt = args.parse_args()
    features = load_sources(opt.cache)
    data, limits = export(features)
    opt.out.mkdir(parents=True, exist_ok=True)
    for name, content in [("tucuman", data), ("limites", limits)]:
        path = opt.out / (name + ".json")
        path.write_text(json.dumps(content, separators=(",", ":"), ensure_ascii=False) + "\n",
                        encoding="utf-8", newline="\n")


if __name__ == "__main__":
    main()
