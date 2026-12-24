export type Point = [number, number]
export interface GeoData {
  roads: { level:0|1|2|3, points:Point[] }[]
  areas: { kind:'water'|'park'|'forest'|'urban'|'field'|'industrial',points:Point[] }[]
  rivers:Point[][]
  rails:Point[][]
  landmarks:{ name:string, kind:'park'|'plaza'|'stadium'|'historic'|'city'|'nature'|'other', point:Point,description:string }[]
}
