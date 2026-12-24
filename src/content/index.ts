import { city } from './tucuman/city'
import { story } from './tucuman/guardia'

export { city, story }
/** La geografía de presentación se resuelve por city.id fuera del motor. */
export const episodes = [{ city, story }]
