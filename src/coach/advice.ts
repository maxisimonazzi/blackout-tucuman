import { HYDRO, type City, type Game, type Metrics, type Sector, type Story, type createEngine } from '../core'
import { current } from '../core/sources'
import { decimal } from '../ui'

export type Focus =
  | { kind:'zone'; zone:string; mode?:'limited'|'full' }
  | { kind:'dispatch'|'inspect'; zone:string }
  | { kind:'energy'|'mission'|'grid'|'crews'|'phone'|'urban'|'resume'|'list' }

export type Advice = { key:string; title:string; text:string; focus:Focus }

type Context = {
  city:City
  story:Story
  game:Game
  metrics:Metrics
  engine:ReturnType<typeof createEngine>
  selected?:string
  rotation?:number
}

function hint(key:string, title:string, text:string, focus:Focus):Advice {
  return {key,title,text,focus}
}

// Al bajar el consumo de una rama con generador también puede bajar su
// aporte local. Solo cuenta la mejora real del margen metropolitano.
function deficit({city,game:g,engine,metrics:m,selected}:Context):Advice {
  const need = decimal(-m.margin)
  const limits = city.zones.flatMap(z => {
    if (g.zones[z.id].mode !== 'full') return []
    const p = engine.preview(g,{type:'mode',zone:z.id,mode:'limited'})
    if (!p.ok || p.margin <= m.margin) return []
    return [{z, gain:p.margin-m.margin, after:p.margin}]
  }).sort((a,b)=>b.gain-a.gain)
  const ordinary = limits.find(({z})=>!z.service)
  if (!ordinary && g.sources) {
    for (const plan of ['steady','peak'] as const) {
      const p = engine.preview(g,{type:'hydro',plan})
      if (p.ok && p.margin >= 0) {
        const {mw,minutes} = HYDRO[plan]
        return hint('reserve:'+plan,'Faltan '+need+' MW',
          'Abrí Energía. El refuerzo de '+mw+' MW cubre la diferencia por '+minutes+' min y gasta el único cupo del turno.',{kind:'energy'})
      }
    }
  }
  // Mantener el hospital y las bombas a pleno siempre que quede otro sector.
  const pick = ordinary ?? limits.find(({z})=>z.service==='water' && g.water>30)
    ?? limits.find(({z})=>z.service==='hospital' && g.hospital>30)
  if (!pick) return hint('deficit:list','Faltan '+need+' MW',
    'Abrí Sectores y compará cuánto lleva sin luz cada barrio antes de repartir los cortes.',{kind:'list'})
  const {z,gain,after} = pick
  const result = after < 0 ? 'Todavía faltarían '+decimal(-after)+' MW.' : 'Quedarían '+decimal(after)+' MW de margen.'
  const text = selected===z.id
    ? 'Tocá «Limitar al 50 %» para liberar '+decimal(gain)+' MW. '+result
    : 'Tocá '+z.name+' en el mapa. Al limitarlo al 50 % ganás '+decimal(gain)+' MW de margen.'
  return hint('deficit:'+z.id,'Faltan '+need+' MW',text,{kind:'zone',zone:z.id,mode:'limited'})
}

function fieldWork({city,game:g,metrics:m,engine,selected}:Context):Advice|undefined {
  const faults = city.zones.filter(z=>g.zones[z.id].fault && !m.zones[z.id].crew)
  const fault = faults.find(z=>z.service) ?? faults.find(z=>z.id===selected) ?? faults[0]
  const claim = g.claim?.status==='pending' ? city.zones.find(z=>z.id===g.claim!.zone) : undefined
  const z = fault ?? claim
  if (!z) return
  const p = engine.preview(g,fault ? {type:'dispatch',zone:z.id} : {type:'inspect'})
  if (!p.ok) return hint('busy:'+z.id,'Sin móviles libres',
    'Hay un aviso en '+z.name+'. Mirá en Cuadrillas cuándo vuelve a estar libre un equipo.',{kind:'crews'})
  if (fault) return hint('dispatch:'+z.id,'Avería en '+z.name,
    selected===z.id
      ? 'Tocá «Enviar cuadrilla». El viaje y el arreglo llevan '+p.minutes+' min, después te toca reconectar.'
      : 'Tocá '+z.name+' para mandar una cuadrilla. Necesitamos reparar la falla antes de dar luz.',
    {kind:'dispatch',zone:z.id})
  return hint('inspect:'+z.id,'Un reclamo de cuadra',
    selected===z.id
      ? 'Tocá «Verificar cuadra». En '+p.minutes+' min el equipo te cuenta qué encontró.'
      : 'Tocá '+z.name+' para mandar un móvil. Una cuadra puede seguir a oscuras aunque el sector tenga luz.',
    {kind:'inspect',zone:z.id})
}

function restore({city,game:g,metrics:m,engine,selected}:Context):Advice|undefined {
  const candidates = city.zones.filter(z=>!g.zones[z.id].fault && g.zones[z.id].mode!=='full')
  if (!candidates.length) return
  // Si los dos servicios están apagados, repartir primero entre ambos.
  const servicesOut = candidates.filter(z=>z.service && g.zones[z.id].mode==='off').length
  const priority = (z:Sector) => {
    if (z.service) return (g.zones[z.id].mode==='off'?0:2)+(z.service==='hospital'?0:1)
    if (g.pledge?.status==='pending' && g.pledge.zone===z.id) return 4
    return z.id===selected?5:6
  }
  candidates.sort((a,b)=>priority(a)-priority(b) || g.zones[b.id].outage-g.zones[a.id].outage)
  const grid = engine.grid(g)
  for (const z of candidates) {
    const branch = grid?.buses.find(b=>b.zones.includes(z.id))
    const halfFirst = z.service && servicesOut>1
    const modes:('limited'|'full')[] = halfFirst ? ['limited','full'] : ['full','limited']
    for (const mode of modes) {
      const p = engine.preview(g,{type:'mode',zone:z.id,mode})
      if (!p.ok || p.margin<0) continue
      // La variación de margen descuenta la parte que absorbe el generador local.
      if (branch && branch.flow+m.margin-p.margin>Math.min(branch.line.rating,branch.transformer.rating)) continue
      const amount = mode==='full'?'a pleno':'al 50 %'
      const action = mode==='full'?'Pleno':'Limitar al 50 %'
      const text = selected===z.id
        ? 'Tocá «'+action+'». Con el arranque incluido quedan '+decimal(p.margin)+' MW de margen.'
        : 'Tocá '+z.name+' para volver '+amount+'. El arranque pide '+decimal(p.deltaMW)+' MW más.'
      return hint('restore:'+z.id+':'+mode,'Volvamos '+amount,text,{kind:'zone',zone:z.id,mode})
    }
  }
}

function discover({rotation=0,game:g}:Context):Advice {
  const options:Advice[] = []
  if (g.sources) options.push(
    hint('discover:mission','¿Cuál es la meta?','Abrí Misión. Ahí tenés el objetivo de hoy y cómo ganar las tres estrellas.',{kind:'mission'}),
    hint('discover:energy','¿De dónde viene la luz?','Entrá a Energía para ver cuánto aporta cada central. Mirar las opciones no gasta la reserva.',{kind:'energy'}))
  options.push(
    hint('discover:crews','Conocé a los móviles','Abrí Cuadrillas y fijate quién está libre para salir si aparece una avería.',{kind:'crews'}),
    hint('discover:phone','¿Qué dice la calle?','Abrí el teléfono para leer a los vecinos y escuchar la radio.',{kind:'phone'}))
  if (g.crisis) options.push(hint('discover:urban','Antes de mandar un móvil',
    'Mirá Tránsito y señal. Si hay cruces sin semáforos, abrir un corredor puede acortar el viaje.',{kind:'urban'}))
  if (g.grid) options.push(hint('discover:grid','El calor de las estaciones',
    'Abrí el unifilar. Una rama puede recalentarse aunque sobre potencia en la ciudad.',{kind:'grid'}))
  return options[Math.max(0,Math.floor(rotation))%options.length]
}

/** Solo usa el parte actual y las previsiones visibles. La interfaz decide cuándo mostrarlo. */
export function advice(ctx:Context):Advice|undefined {
  const {game:g,metrics:m,story,engine} = ctx
  if (g.finished || g.decision) return
  if (g.sources && current(story.supply,g.minute)===0) {
    if (g.grid?.generator) {
      const local = restore(ctx)
      if (local) return local
    }
    if (g.grid && !g.grid.generator && g.grid.fuel) return hint('isolated:grid','Sin enlace regional',
      'Abrí el unifilar para ubicar el grupo local. Solo puede alimentar su propia rama.',{kind:'grid'})
    return hint('isolated:energy','Sin enlace regional',
      'Abrí Energía y revisá el cupo. Para pedir el refuerzo hay que esperar que vuelva el enlace.',{kind:'energy'})
  }
  if (m.margin<0) return deficit(ctx)
  const grid = engine.grid(g)
  if (grid?.alert) {
    const danger = grid.buses.filter(b=>b.tripIn!==null).sort((a,b)=>a.tripIn!-b.tripIn!)[0]
    if (danger) return hint('heat:'+danger.id,'Se calienta '+danger.name,
      'En '+danger.tripIn+' min puede actuar la protección. Abrí el unifilar y revisá qué carga podés transferir.',{kind:'grid'})
    const out = grid.buses.find(b=>b.tripped && !b.coolIn)
    if (out) return hint('reset:'+out.id,'Ya se enfrió '+out.name,
      'Abrí el unifilar para rearmar la estación antes de devolverle carga.',{kind:'grid'})
    return hint('grid:alert',grid.alert,'Abrí el unifilar para revisar las estaciones y el grupo local.',{kind:'grid'})
  }
  const task = fieldWork(ctx) ?? restore(ctx)
  if (task) return task
  const working = g.crews.find(c=>c.zone)
  if (working) return hint('working:'+working.zone,'Cuadrilla en servicio',
    'Mirá Cuadrillas. Faltan '+(working.end-g.minute)+' min para el parte del móvil.',{kind:'crews'})
  if (m.offline>0) return hint('wait:load','Quedan '+decimal(m.margin)+' MW',
    'Abrí Sectores y mirá quién lleva más tiempo sin luz. En la ficha podés ver cuánto pide el arranque.',{kind:'list'})
  return discover(ctx)
}
