import type { City, Point, Story } from '../../core/types'
import { city } from './city'
import { story } from './guardia'
import { navidad } from './navidad'
import { cerro } from './cerro'
import { clasico } from './clasico'
import { madrugada } from './madrugada'
import { blackout } from './blackout'

function context(profiles: Record<string, Point[]>, travel = 1): City {
  return {
    ...city,
    zones: city.zones.map(z => ({
      ...z, profile: profiles[z.id] ?? z.profile, travel: Math.ceil(z.travel * travel),
    })),
  }
}

// Horarios civiles. En Nochebuena las casas siguen a plena carga después de las 22.
const comidas: Point[] = [
  [0, 1.2], [35, 1.03], [95, .83], [450, .78], [1080, .97], [1160, 1.2],
  [1280, 1.4], [1370, 1.53], [1410, 1.41], [1440, 1.2],
]
const fiesta = context({
  yerba: comidas, marcos: comidas, sur: comidas,
  centro: [[0, .53], [180, .45], [1080, 1.14], [1155, .97], [1275, .74], [1350, .65], [1440, .53]],
})

// El partido se juega en el Norte y se proyecta en el Oeste. Las casas
// absorben la carga después del silbato. El cambio es gradual en cada sector.
const regreso: Point[] = [
  [0, .92], [1020, .98], [1130, .77], [1245, .79],
  [1295, 1.34], [1350, 1.23], [1440, .92],
]
const cancha: Point[] = [
  [0, .81], [1020, 1.08], [1100, 1.35], [1140, 1.56],
  [1245, 1.57], [1295, 1.04], [1340, .96], [1440, .81],
]
const futbol = context({ norte: cancha, oeste: cancha, sur: regreso, yerba: regreso, marcos: regreso })

export const tucumanEpisodes = [
  { city, story },
  { city: fiesta, story: navidad },
  { city: context({}, 1.18), story: cerro },
  { city: futbol, story: clasico },
  { city: context({}, 1.42), story: madrugada },
  { city, story: blackout },
] satisfies { city: City; story: Story }[]
