import type { City,Game } from '../core'
import { grito } from '../content/tucuman/entidades'

// Opiniones de lectores inventados. No se usan entradas del teléfono privado.
const audience:Record<string,[string,string,string]>={
  centro:['PonchoNegro','Cuatro Avenidas','En la galería ya no corre ni el aire. Eso sí, la boleta viene en fecha.'],
  sur:['LaDelPasaje','Sur','¡EDETA, la puta madre! Acabo de llenar el freezer. ¿Quién me paga si pierdo todo?'],
  este:['LeoDelLago','Parque 9 de Julio','En el parque nos pasamos la linterna. EDETA y TRANSNOHAY se pasan mi número.'],
  norte:['ElDeLa25','Barrio Norte','¿El ERSIESTA recibe reclamos? Ya tengo más números que la tómbola.'],
  oeste:['MilaCompleta','Mate de Luna','EDETA, dejate de joder. Tengo la plancha caliente y la heladera también.'],
  yerba:['ArribaDelCerro','Yerba Buena','¡Otra vez, carajo! De acá se ven las luces de todos menos las de mi cuadra.'],
  marcos:['LaPlazaEsMía','Marcos Paz','TRANSENERO, ¿en febrero cambiás de nombre o ya volvés a laburar?'],
}
export function readers(city:City,g:Pick<Game,'zones'|'storyId'|'messages'|'pledge'|'crisis'>,zone:string){
  if(city.id!=='tucuman'||!Object.hasOwn(audience,zone))return []
  const [alias,place,line]=audience[zone]
  const mode=g.zones[zone].mode
  const dark=city.zones.filter(z=>g.zones[z.id].mode==='off')
  const reply=(text:string)=>({alias:'LaVane381',place:'San Miguel',text})
  const reader=(text:string)=>({alias,place,text})
  const bill=reply('La luz te la cortan por zona. La boleta te la cobran completita.')
  if(g.pledge?.status==='missed'&&g.pledge.zone===zone)
    return [reader('Avisaron la hora por la radio. Puse la alarma. Sonó la alarma y seguía faltando luz. ¿Y ahora?'),bill]
  if(mode==='off'){
    if(dark.length===city.zones.length)return [reader(grito),reply('Sin luz y con una rayita de batería. ¿Hasta cuándo se van a pasar la pelota?')]
    if(g.storyId==='clasico'&&['norte','oeste'].includes(zone))return [reader(grito+' ¡Justo hoy, chango!'),reply('El de la radio de al lado va adelantado. Me va a arruinar el partido.')]
    if(g.crisis?.zones[zone]?.protest)return [reader('¡EDETA, la puta que te parió! Ya estoy en la esquina con el cartel.'),reply('¿Tiene que salir todo el barrio a la calle para que aparezca alguien?')]
    if(zone==='centro')return [reader(grito),reply(line)]
    return [reader(line),bill]
  }
  if(mode==='limited')return [reader('¡A media luz! ¿La otra mitad viene en la próxima factura?'),reply('En la vereda de enfrente hay tele y yo sigo con la radio.')]
  if(g.messages.some(msg=>msg.zone===zone&&msg.mode==='full'))
    return [reader('¡VOLVIÓ! Por las dudas dejo la reposera afuera.'),reply('Ahora falta que vuelva lo que gasté en hielo.')]
  return [reader('Todos los veranos el mismo anuncio. ¿Y las obras para cuándo?'),reply('Acabo de ver la boleta y se me pasó el calor de golpe.')]
}
