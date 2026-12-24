import type {CityMap} from './atlas'
import {tucumanMap} from '../content/tucuman/map'

/** Registrar una ficha por ciudad. Varias historias pueden usar la misma geografía. */
export const cityMaps:Record<string,CityMap>={tucuman:tucumanMap}
