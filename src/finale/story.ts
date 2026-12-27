import type { HandOff } from '../campaign'
import { notebook } from '../content/tucuman/cuaderno'
import { dates, lastEpisode, outcome, pages, reason, summerNews, familyEnding } from '../content/tucuman/desenlace'
export type { Outcome } from '../content/tucuman/desenlace'

export function summerEnding(history: HandOff[]) {
  const book = notebook(history)
  if (!book) return
  const last = history.find(h => h.episode === lastEpisode)!
  const memories = dates.map(([episode, date, key, a, one, b, two]) => {
    const record = history.find(h => h.episode === episode)!
    const choice = record.choices[key]
    const note = choice === a ? one : choice === b ? two : 'Quedó el parte de esa noche.'
    return { date, note, score: record.score, stars: record.summary?.stars }
  })
  const stars = memories.every(m => m.stars !== undefined)
    ? memories.reduce((n, m) => n + m.stars!, 0) : undefined
  const targets = dates.map(([id])=>history.find(h=>h.episode===id)?.summary?.starTarget??85)
  const targetAverage=Math.round(targets.reduce<number>((sum,n)=>sum+n,0)/targets.length)
  const kind = outcome(last, book.average, stars, targetAverage)
  const page = pages[kind]
  const fact = reason(last, book.average, kind)

  // El resumen público nunca recibe la conversación o el vínculo familiar.
  const reports = dates.map(([episode])=>history.find(h=>h.episode===episode)?.summary)
  const extras = reports.flatMap(s=>s?.extra===undefined?[]:[Number(s.extra)])
  const news = summerNews(fact,book,extras)
  const bonds = reports.flatMap(s=>s?.familyTrust===undefined?[]:[s.familyTrust])
  const family = familyEnding(kind,last.summary?.familyTrust,
    bonds.filter(v=>v>=72).length,bonds.filter(v=>v<60).length)
  return { ...page, kind, fact, book, news, stars, memories, family, offline: last.summary?.offline }
}
