import type { City, Game, Report, Story } from '../core'
import { formatTime } from '../core'
import { count } from '../ui'
import type { Outlet } from './newsroom'

export type { Outlet } from './newsroom'
/** El diario trabaja con datos públicos. No necesita leer el teléfono del operador. */
type PublicRecord = Pick<Game, 'zones' | 'stats' | 'pledge' | 'crews'>
interface Edition {
  section: string
  headline: string
  summary: string
}

const sections: Record<string, string> = {
  'guardia-diciembre': 'La siesta de diciembre',
  navidad: 'Nochebuena',
  cerro: 'Tras la tormenta',
  clasico: 'Después del clásico',
  madrugada: 'La madrugada',
  blackout: 'El gran apagón',
}
const heading = (place: string) => place[0].toUpperCase() + place.slice(1)
const minutes = (n: number) => n > 0 && n < 0.05 ? 'menos de 0,1 min' : n.toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' min'
const cardinal = (n: number, one: string, many: string) => n === 1 ? one : count(n) + ' ' + many

function restored(storyId: string, area: string) {
  switch (storyId) {
    case 'navidad': return {
      vereda: `Nochebuena con cortes. ¿Qué explicaciones dará la gestión en ${area}?`,
      arde: '¡Volvió la luz de Navidad! Mirá dónde más se hizo esperar',
    }
    case 'cerro': return {
      vereda: `Después de la tormenta, el gobierno debe explicar la espera en ${area}`,
      arde: `¡Se encendió la ciudad! La espera más larga la tuvo ${area}`,
    }
    case 'clasico': return {
      vereda: 'Terminado el clásico, ¿cómo se repartieron los cortes entre los barrios?',
      arde: '¡Empate en la cancha y luz para todos al cierre!',
    }
    case 'madrugada': return {
      vereda: `La espera de madrugada fue mayor en ${area}. ¿Qué pasó con la guardia?`,
      arde: '¡Amaneció con luz! El barrio que más esperó de madrugada',
    }
    case 'blackout': return {
      vereda: `Tras el apagón, ¿por qué esperó tanto ${area}?`,
      arde: '¡La ciudad se encendió después del apagón! Así terminó la guardia',
    }
    default: return {
      vereda: `Volvió la luz. ¿Quién explica la espera en ${area}?`,
      arde: `¡Volvió en todos lados! Mirá lo que esperó ${area}`,
    }
  }
}

/** El tiempo equivalente incluye las limitaciones. El estado final se lee por separado. */
export function closingEdition(city: City, story: Story, game: PublicRecord, report: Report, outlet: Outlet): Edition {
  if (outlet === 'hora' || city.id !== 'tucuman') {
    return { section: 'Edición de cierre', headline: report.headline, summary: report.summary }
  }
  const section = sections[story.id] ?? 'Fin de guardia'
  const byName = (id: string) => {
    const zone = city.zones.find(z => z.id === id)!
    return zone.name.startsWith('YB ') ? zone.name.replace('YB ', 'Yerba Buena ') : 'el ' + zone.name
  }
  const longest = byName(report.worstZone)
  const returnStory = restored(story.id, longest)
  const worst = minutes(report.worstOutage)
  const dark = city.zones.filter(z => game.zones[z.id].mode === 'off')
  const partial = city.zones.filter(z => game.zones[z.id].mode === 'limited')
  const absent = dark.reduce((sum, z) => sum + z.users, 0)
  const full = !dark.length && !partial.length
  const outage = dark.length ? byName(dark[0].id) : ''
  const limited = partial.length ? byName(partial[0].id) : ''
  const allDark = dark.length === city.zones.length
  const pledge = game.pledge
  const failed = pledge?.status === 'missed'
  const promised = pledge ? byName(pledge.zone) : ''
  const match = story.id === 'clasico'
  const { faults, repairs } = game.stats
  const extras = game.crews.reduce((sum, c) => sum + (c.team?.extras ?? 0), 0)
  const missing = faults - repairs

  const publicWord = pledge && pledge.status !== 'pending'
    ? `A las ${formatTime(story, pledge.due)}, ${promised} ${failed ? 'no tuvo el 100 % prometido' : 'tuvo luz plena tal como se anunció'}.` : ''
  const end = [
    dark.length ? `${cardinal(dark.length, 'Un sector quedó', 'sectores quedaron')} sin luz al cierre (${count(absent)} usuarios).` : '',
    partial.length ? `${cardinal(partial.length, 'Un sector terminó', 'sectores terminaron')} al 50 %.` : '',
    full ? 'Todos los sectores cerraron con luz plena.' : '',
  ].filter(Boolean).join(' ')
  const repair = [
    faults ? `Las cuadrillas resolvieron ${repairs} de ${faults} ${faults === 1 ? 'avería' : 'averías'}.` : '',
    extras ? `Hubo ${cardinal(extras, 'una salida', 'salidas')} con horas extra.` : '',
  ].filter(Boolean).join(' ')
  const wait = report.worstOutage > 0
    ? `La mayor espera se registró en ${longest}, con ${worst} equivalentes de corte.` : ''

  if (outlet === 'vereda') {
    const headline = failed ? `La gestión faltó a su palabra en ${promised}`
      : allDark ? 'Todos los sectores a oscuras al cierre. ¿Quién responde?'
      : dark.length ? `${heading(outage)} sigue sin luz. ¿Qué plazo da el gobierno?`
      : partial.length ? `${heading(limited)} sigue al 50 %. ¿Cuándo le toca la otra mitad?`
      : report.worstOutage ? returnStory.vereda
      : 'Luz plena en los barrios durante toda la guardia'
    const question = failed ? '¿Qué explicación dará el gobierno en el barrio?'
      : allDark ? 'El gobierno debe explicar cómo piensa devolver el servicio.'
      : partial.length && !dark.length ? 'La gestión les debe una respuesta a los barrios.'
      : ''
    const equity = report.worstOutage > 0
      ? `${heading(longest)} acumuló ${worst} equivalentes de corte. El promedio por usuario fue de ${minutes(report.averageOutage)}.` : ''
    return { section, headline, summary: [publicWord, end, equity, repair, question].filter(Boolean).join(' ') }
  }

  const headline = failed ? `¡Prometieron luz en ${promised} y no cumplieron!`
    : allDark ? '¡Apagón total! Ni un sector con luz al cierre'
    : dark.length ? (match ? `¡Terminó el clásico y ${outage} sigue a oscuras!` : `¡${count(absent)} usuarios a oscuras al cierre!`)
    : partial.length ? (match ? `¡Después del clásico, ${limited} a media luz!` : `¡${heading(limited)} se quedó a media luz!`)
    : report.worstOutage ? returnStory.arde
    : '¡Ni un minuto sin luz en toda la guardia!'
  const impact = missing ? `¡${cardinal(missing, 'Una avería quedó', 'averías quedaron')} pendiente${missing === 1 ? '' : 's'}!`
    : repair
  const countLine = dark.length && !failed && !match && !allDark
    ? `${heading(outage)} ${dark.length === 1 ? 'fue el único sector sin luz' : 'fue uno de los ' + dark.length + ' sectores sin luz'} al cierre.${partial.length ? ' El servicio quedó al 50 % en ' + new Intl.ListFormat('es-AR').format(partial.map(z => byName(z.id))) + '.' : ''}`
    : end
  return { section, headline, summary: [publicWord, countLine, wait, impact].filter(Boolean).join(' ') }
}
