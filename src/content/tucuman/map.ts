import {json,resource,districtLabel,type Atlas,type CityMap,type Districts} from '../../geo/atlas'
import type {GeoData,Point} from '../../geo/types'

interface SMTData {features:{properties:{numero:number};geometry:{coordinates:Point[][][]}}[]}
export function municipal(data:SMTData):Districts{
 const shapes:Record<string,Point[]>={},pins:Record<string,Point>={}
 for(const f of data.features){
   const id=String(f.properties.numero)
   shapes[id]=f.geometry.coordinates[0][0].map(([lon,lat])=>[(lon+65.36)*10000,(-26.76-lat)*11200])
   pins[id]=districtLabel(shapes[id])
 }
 return {title:'Distritos SMT',program:'Presupuesto Participativo',source:'Presupuesto Participativo · Municipalidad de San Miguel de Tucumán',url:'https://presupuestoparticipativo.smt.gob.ar/distritos',shapes,pins}
}

async function load(read=resource):Promise<Atlas>{
  const [geo,polygons,dem,casco,admin]=await Promise.all([
    json<GeoData>('geo/tucuman.json',read),
    json<Record<string,Point[]>>('geo/sectores.json',read),
    read('geo/san-javier.bin'),
    json<Record<string,Point[]>>('geo/cascos.json',read),
    json<SMTData>('geo/distritos-smt.geojson',read),
  ])
  const centers:Record<string,Point>={yerba:[453,532],marcos:[788,620],oeste:[1100,749], norte:[1402,474], centro:[1521,789], sur:[1317,1118],este:[1781,726]}
  return { geo,dem,centers,polygons,administrative:municipal(admin),
    notes:{
      centro:{
        intro:'El área central se extiende entre Sarmiento al norte, Roca al sur, Mitre y Alem al oeste, y Avellaneda y Sáenz Peña al este.',
        inset:{name:'Microcentro',area:casco.microcentro,description:'El núcleo comercial histórico queda entre Santiago del Estero, General Paz, Salta–Jujuy y Virgen de la Merced–Las Heras.'},
        roads:[
          {name:'Av. Sarmiento',at:[1553,641],tilt:12},
          {name:'Av. Roca',at:[1491,936],tilt:12},
          {name:'Mitre · Alem',at:[1403,764],tilt:-77},
          {name:'Avellaneda · Sáenz Peña',at:[1640,811],tilt:-77},
        ]
      },
      marcos:{
        intro:'Este sector reúne varios barrios del este de Yerba Buena, incluida la histórica Villa Marcos Paz.',
        inset:{name:'Villa Marcos Paz',area:casco.villaMarcosPaz,description:'El casco histórico rodea la plaza Nougués. Lo enmarcan Aconquija, Anzorena, el bulevar 9 de Julio y Belgrano.'},
      },
      yerba:{intro:'Desde las laderas de San Javier hasta el eje que atraviesa la avenida Aconquija por el lado de Solano Vera.'},
      oeste:{intro:'El corredor de Mate de Luna une el oeste de la Capital con el límite de Yerba Buena. La Ciudadela queda de este lado del eje Mitre–Alem.'},
      norte:{intro:'El norte de la Capital se extiende por encima del eje Belgrano–Sarmiento. Incluye el Monumental José Fierro.'},
      este:{intro:'El parque 9 de Julio pertenece a la franja oriental que bordea el Salí, al este del área central.'},
      sur:{intro:'Los barrios al sur del eje de la avenida Roca llegan hasta el límite del municipio.'},
    },
    focus:{x:235,y:230,w:1755,h:1060},seed:2712,
    origin:[-65.36,-26.76], degrees:[1/10000,-1/11200],meters:9.93,
    captions:[
      {name:'Yerba Buena', at:[585,350],style:'city'},
      {name:'San Miguel de Tucumán',at:[1440,419],style:'city'},
      {name:'Sierra de San Javier',at:[142,620],style:'hill',tilt:-80},
      {name:'Río Salí',at:[1912,897],style:'water',tilt:-66},
      {name:'Av. Aconquija',at:[580,610],style:'road',tilt:10},
      {name:'Av. Mate de Luna',at:[1109,754],style:'road',tilt:7},
    ],
    credit:'© OpenStreetMap contributors · ODbL 1.0',
  }
}

export const tucumanMap:CityMap = {
  region:'NOA', places:['San Miguel de Tucumán','Yerba Buena'], newspaper:'La Hora del Norte',
  links:[
    { name:'Distritos del Presupuesto Participativo de San Miguel de Tucumán', url:'https://presupuestoparticipativo.smt.gob.ar/distritos' },
    { name:'Área central · Cuaderno Urbano, UNNE', url:'https://www.arq.unne.edu.ar/cuaderno-urbano-nro-30-3/' },
    { name:'Villa Marcos Paz · Código de Ordenamiento Urbano de Yerba Buena', url:'https://yerbabuena.gob.ar/wp-content/uploads/2026/03/COU-2025.pdf#page=41' }
  ],
  load
}
