import type { City, Point } from '../../core/types'

const houses: Point[] = [
  [0, 0.91], [240, 0.72], [630, 0.8], [810, 1], [920, 1.14],
  [1080, 0.97], [1260, 1.17], [1360, 1.09], [1440, 0.91],
]
const shops: Point[] = [
  [0, 0.48], [240, 0.43], [630, 1], [810, 1.16], [900, 1.05],
  [1080, 1.2], [1260, 1.03], [1320, 0.74], [1440, 0.48],
]
const mixed: Point[] = [
  [0, 0.77], [240, 0.66], [630, 0.96], [810, 1.07], [930, 1.12],
  [1080, 1.03], [1260, 1.09], [1380, 0.9], [1440, 0.77],
]

/** Sectores y consumos ficticios. Ninguna asignación describe tendidos reales. */
export const city: City = {
  id: 'tucuman',
  name: 'Tucumán',
  crewCount: 2,
  zones: [
    {
      id: 'yerba', name: 'YB Oeste', users: 25120, baseMW: 54, travel: 25, profile: houses,
      description: 'Casas entre las yungas y la avenida Aconquija. Los viajes al pie del cerro son los más largos.',
    },
    {
      id: 'marcos', name: 'YB Este', users: 18640, baseMW: 47, travel: 18, profile: houses,
      description: 'Villa Marcos Paz y barrios del este de Yerba Buena. El consumo repunta cuando las familias vuelven a casa.',
    },
    {
      id: 'oeste', name: 'Oeste', users: 34720, baseMW: 66, travel: 11, profile: mixed, service: 'water',
      description: 'Las bombas de este sector sostienen la reserva de agua de toda la ciudad.',
    },
    {
      id: 'norte', name: 'Norte', users: 39840, baseMW: 75, travel: 14, profile: mixed, service: 'hospital',
      description: 'La guardia hospitalaria tiene generadores. El combustible se agota si el corte se prolonga.',
    },
    {
      id: 'centro', name: 'Centro', users: 42760, baseMW: 122, travel: 8, profile: shops,
      description: 'Entre Sarmiento, Roca, Mitre–Alem y Avellaneda–Sáenz Peña. El consumo baja al cerrar los comercios.',
    },
    {
      id: 'sur', name: 'Sur', users: 51800, baseMW: 76, travel: 15, profile: houses,
      description: 'La zona con más hogares. Cada minuto de corte pesa mucho en la continuidad del servicio.',
    },
    {
      id: 'este', name: 'Este', users: 16720, baseMW: 42, travel: 16, profile: mixed,
      description: 'Del parque al Salí. Su demanda reducida facilita volver a conectar cuando queda poco margen.',
    },
  ],
}
