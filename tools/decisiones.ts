/** Dos ramas desde la misma llamada. Las dos contestan igual a los demás pedidos. */
import { scenario } from '../src/campaign'
import { episodes } from '../src/content'
import type { Game, Command } from '../src/core'

const trials = Number(process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 40)
if (!Number.isSafeInteger(trials) || trials < 1 || trials > 999999)
  throw Error('Indicá la cantidad de semillas.')
const baseline = process.argv.includes('--catalogo')
const arg = (name: string, fallback: number) =>
  Number(process.argv.find((a) => a.startsWith('--' + name + '='))?.split('=')[1] ?? fallback)
const first = arg('desde', 1)
const only = arg('guardia', 0)
if (
  !Number.isSafeInteger(first) ||
  first < 1 ||
  first + trials - 1 > 999999 ||
  !Number.isInteger(only) ||
  only < 0 ||
  only > episodes.length
)
  throw Error('Usá --desde=1 a 999999 y --guardia=1 a ' + episodes.length)

function simulate(chapter: number, seed: number) {
  const { engine: e, fresh, story, city } = scenario({ chapter, seed, advanced: false, difficulty: 'normal' })
  const services = city.zones.filter((z) => z.service).map((z) => z.id)
  const other = city.zones.filter((z) => !z.service).map((z) => z.id)
  const priority = [...services, ...other]
  const calls = story.events.filter((ev) => ev.type === 'decision')
  if (baseline)
    for (const { decision } of calls) {
      const item = episodes[chapter].story.events.find(
        (ev) => ev.type === 'decision' && ev.decision.id === decision.id,
      )
      if (item?.type === 'decision') Object.assign(decision, structuredClone(item.decision))
    }
  function take(start: Game, answer: number, branch: boolean) {
    let g = start
    const order = (cmd: Command) => {
      if (e.preview(g, cmd).ok) g = e.order(g, cmd)
    }
    while (!g.finished) {
      if (g.decision) {
        if (!branch && g !== start) break
        const idx =
          g === start ? answer : (seed + calls.findIndex((c) => c.decision.id === g.decision!.id)) % g.decision.options.length
        order({ type: 'choice', id: g.decision.options[idx].id })
      }
      if (g === start || g.minute % 6 === 0 || calls.some((c) => c.at === g.minute)) {
        for (const zone of priority)
          if (g.zones[zone].fault && !g.crews.some((c) => c.zone === zone)) order({ type: 'dispatch', zone })
        if (g.claim?.status === 'pending') order({ type: 'inspect' })
        const byWait = (a: string, b: string) => g.zones[b].outage - g.zones[a].outage
        const ids = [...services.slice().sort(byWait), ...other.slice().sort(byWait)]
        for (const mode of ['limited', 'off'] as const)
          for (const zone of ids.slice().reverse()) {
            if (e.metrics(g).margin >= 0) break
            if (g.zones[zone].mode !== 'off' && g.zones[zone].mode !== mode)
              order({ type: 'mode', zone, mode })
          }
        for (const zone of ids)
          for (const mode of ['full', 'limited'] as const) {
            if (g.zones[zone].mode === 'full' || g.zones[zone].mode === mode) continue
            const cmd = { type: 'mode', zone, mode } as const
            if (e.preview(g, cmd).margin >= 0) order(cmd)
          }
      }
      g = e.step(g)
    }
    return g
  }
  let g = fresh()
  if(!g.decision)g=take(g,0,false)
  return calls.flatMap(({ decision }, i) => {
    if (g.decision?.id !== decision.id) throw Error('Desfase de llamada')
    const variants=decision.options.map((_,k)=>take(g,k,true))
    g=take(g,(seed+i)%variants.length,false)
    return variants.flatMap((a,j)=>variants.slice(j+1).map((b,k)=>({
      id:decision.id+(variants.length>2?' · '+decision.options[j].id+' vs '+decision.options[k+j+1].id:''),
      delta:e.report(a).score-e.report(b).score,
      riskWater:a.stats.lowWaterMinutes!==b.stats.lowWaterMinutes,
      riskHospital:a.stats.lowHospitalMinutes!==b.stats.lowHospitalMinutes,
    })))
  })
}

console.log('Guardia · Llamada · Gana primera · Gana segunda · Empates · Distinta duración de reservas bajas')
let lopsided = 0
for (const chapter of episodes.keys()) {
  if (only && only !== chapter + 1) continue
  const rows = Array.from({ length: trials }, (_, i) => simulate(chapter, i + first))
  for (const [i, r] of rows[0].entries()) {
    const outcomes = rows.map((s) => s[i])
    const a = outcomes.filter((o) => o.delta > 0).length
    const b = outcomes.filter((o) => o.delta < 0).length
    const risk = outcomes.filter((o) => o.riskWater || o.riskHospital).length
    if (a + b && Math.max(a, b) / (a + b) >= 0.8) lopsided++
    console.log(chapter + 1, r.id, a, b, trials - a - b, risk)
  }
}
console.log(
  'Semillas por opción',
  trials,
  '· con >=80 % de triunfos de una misma opción entre desempates',
  lopsided,
)
