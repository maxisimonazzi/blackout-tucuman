import type { City, Story } from '../core/types'
import { city } from './tucuman/city'
import { story } from './tucuman/guardia'
import { tucumanEpisodes } from './tucuman/campania'
import { vary, type Difficulty } from './tucuman/variantes'

export { city, story }
export type { Difficulty }

interface Episode { city: City; story: Story }
/** La geografía de presentación se resuelve por city.id fuera del motor. */
export const episodes: Episode[] = [...tucumanEpisodes]

/** El catálogo permanece intacto al aplicar variaciones y efectos de relevo. */
export function prepareEpisode(index: number, seed: number, difficulty: Difficulty): Episode & {
  forecast: { at: number; text: string }[]
} {
  if (!Number.isInteger(index) || !episodes[index]) throw new RangeError('Episodio desconocido')
  if (!Number.isSafeInteger(seed)) throw new RangeError('Semilla inválida')
  if (!['tranquila','normal','brava'].includes(difficulty)) throw new RangeError('Dificultad desconocida')
  const { city, story } = structuredClone(episodes[index])
  if (difficulty === 'brava') story.starTarget = 83
  const forecast = city.id === 'tucuman' ? vary(story, seed, difficulty) : []
  return { city, story, forecast }
}
