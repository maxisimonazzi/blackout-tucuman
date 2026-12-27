import type {HandOff} from '../../campaign'
import type {ClaimSpec} from '../../core/types'

interface LegacyEffect {text:string;trust?:number;water?:number;hospital?:number;trip?:number}
const after:Record<string,(c:Record<string,string>)=>LegacyEffect>={
 'guardia-diciembre':c=>c.madrugada==='clubes'?
  {text:'Los clubes volvieron a prestar los salones para la cena. Las familias ya conocen a los delegados.',trust:8}:
  {text:'El camión de anoche dejó dos cisternas en reserva. Arrancás con los tanques casi llenos.',water:14},
 navidad:c=>c.plaza==='salones'?
  {text:'Los clubes prestaron sus radios a los refugios. Las cuadrillas ya tienen ubicados los accesos.',trip:-3}:
  {text:'Los generadores que reservaste en Navidad llegaron a la guardia. Lili te manda las gracias.',hospital:5,trust:3},
 cerro:c=>c.refugio==='escuela'?
  {text:'Desde la escuela del pie del cerro organizaron un puesto de encuentro para la salida del clásico.',trust:9}:
  {text:'El combustible que guardaste para Lili permite prestar un móvil al operativo del partido.',trip:-3},
 clasico:c=>c.salida==='colectivos'?
  {text:'Los choferes que ayudaron a desconcentrar la cancha les marcaron los desvíos a los equipos de guardia.',trip:-4}:
  {text:'Los puestos de hidratación dejaron agua en los centros vecinales. El Oeste arranca con más reserva.',water:13,trust:2},
 madrugada:c=>c.silencio==='corregir'?
  {text:'Por reconocer los reclamos pendientes, los vecinos confían en tu parte. Beto tiene una lista de las cuadras que faltan.',trust:12}:
  {text:'Los móviles que reservaste están listos para salir. Todavía hay vecinos esperando la rectificación.',trip:-4,trust:-3},
}

export function handover(h:HandOff){
 const base=after[h.episode]?.(h.choices)
 if(!base)return
 if(h.classic)return {...base,trust:base.trust??0,social:0}
 // No reescribir la bonificación por inspección de los partes antiguos.
 const checked=h.summary?.extra===undefined?(h.helped?4:-3):(h.helped?6:-5)
 const pledge=h.pledge==='kept'?6:h.pledge==='missed'?-6:0
 const extra=h.summary?.extra?4:0
 const social=checked+pledge+extra
 const text=[
   base.text,
   h.helped?'La cuadra quedó verificada (+'+checked+').':'La cuadra quedó sin resolver ('+checked+').',
   pledge>0?'Cumpliste la promesa al aire (+6).':pledge<0?'Falló la promesa al aire (−6).':'',
   extra?'Cumpliste el encargo vecinal (+4).':'',
 ].filter(Boolean).join(' ')
 return {...base,trust:(base.trust??0)+social,social,text}
}

export function neighbors(h:HandOff){
 if(h.classic)return 'Ya tenemos anotado el número de la guardia. Cualquier cosa les avisamos.'
 if(h.pledge==='missed')return h.helped?
   'Gracias por mandar el móvil. La próxima avisen si no llegan a la hora que dan en la radio.':
   'Anotamos la hora que dieron en la radio y la cuadra sigue en la lista. ¿Hoy sí nos van a escuchar?'
 if(h.pledge==='kept')return h.helped?
   'Vinieron a la cuadra y cumplieron la hora de la radio. Ya les pasamos tu número a los vecinos.':
   'Le pegaron al horario en la radio. Para la próxima, acuérdense de revisar la cuadra también.'
 return h.helped?'La vez pasada mandaron a revisar hasta la última cuadra. Gracias por escucharnos.':'La cuadra del turno anterior quedó en la lista. Esta vez avisen antes de dar todo por resuelto.'
}

const complaints:Record<string,[number,string,string,string]>={
 'guardia-diciembre':[755,'sur','Beto · Sur','Me dicen que ya volvió. ¿Dónde, chango? Cruzando la calle está prendido hasta el arbolito. De este lado seguimos con la linterna.'],
 navidad:[360,'centro','Marta · Centro','Feliz Navidad, che. Desde la puerta de la galería veo los balcones prendidos. En los negocios de esta cuadra no arranca ni una heladera.'],
 cerro:[342,'marcos','Rocío · Marcos Paz','¿Me escuchás? En la plaza ya están prendidas las farolas, pero acá cerca de Anzorena seguimos sin luz. ¿Nos tenés anotados?'],
 clasico:[296,'norte','Nico · Norte','Salió la gente del Monumental. Se ven las luces desde acá, pero en nuestra cuadra ni se distingue el número de las casas.'],
 madrugada:[205,'oeste','Lili · Enfermería','Me pasaron otra dirección por la Mate de Luna. La vereda de la parada sigue apagada. Recién dijeron por radio que estaba todo bien.'],
 blackout:[475,'sur','Beto · Sur','¿Te acordás de la cuadra del arbolito? Acabo de cruzar a pedir señal. Acá dicen que volvió en todo el Sur. En casa, nada.'],
}
export function claimFor(id:string,seed:number):ClaimSpec|undefined{
 const item=complaints[id]
 if(!item)return
 const [at,zone,from,text]=item
 const n=(seed*3253+at*11)%997
 return {at,zone,from,text,real:n<710,repair:17+n%19}
}
