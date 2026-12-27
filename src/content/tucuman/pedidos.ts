import type { Choice, Story } from '../../core/types'
import { reply } from './voces'

/** Un parte local que se conoce al recibir la llamada. No altera los MW
 * pactados ni las horas, para respetar acuerdos de partidas anteriores. */
type Cost = Pick<Choice, 'water' | 'hospital' | 'trust'>
type Request = { note: string; change: Record<string, Cost>; minInitialTemperature?: number }

const requests: Record<string, Record<string, Request>> = {
  'guardia-diciembre': {
    comunicado: {
      note: 'Los comerciantes ofrecieron apagar carteles por su cuenta si la radio les reconoce el esfuerzo.',
      change: { barrios: { trust: 9 }, ahorro: { trust: 8 } },
    },
    madrugada: {
      note: 'En los clubes se rompió la bomba. Si abrimos tenemos que llenar los tanques con la cisterna de la planta.',
      change: { clubes: { water: -39, trust: 11 }, camion: { trust: 3 } },
    },
  },
  navidad: {
    combustible: {
      note: 'El tanque auxiliar no llegó. Los móviles necesitarían también los bidones que separó la guardia.',
      change: { moviles: { hospital: -54 }, hospital: { trust: 9 } },
    },
    plaza: {
      note: 'En los salones no queda agua. Para abrir hay que ceder parte de la reserva de la planta.',
      change: { salones: { water: -35, trust: 10 }, reserva: { trust: 1 } },
    },
  },
  cerro: {
    refugio: {
      note: 'El comedor pidió también los bidones del Norte para mantener frío el depósito de alimentos.',
      change: { escuela: { hospital: -32, trust: 10 } },
    },
    cisternas: {
      note: 'Se cortó el acceso. Para repartir hoy, los camiones chicos van a tener que completar la carga con el agua de la planta.',
      change: { barrio: { water: -34, trust: 7 }, planta: { trust: 0 } },
    },
  },
  clasico: {
    previa: {
      note: 'Los médicos sumaron dos puestos en la calle. Si prendemos las pantallas se llevan también el combustible de las ambulancias.',
      change: { pantallas: { hospital: -40, trust: -8 }, publico: { trust: 17 } },
    },
  },
  madrugada: {
    silencio: {
      note: 'Los vecinos piden que un móvil pase por cada cuadra antes de volver a salir al aire. Ya hubo dos rectificaciones esta noche.',
      change: { corregir: { trust: 9 }, esperar: { trust: 8 } },
    },
    relevo: {
      note: 'La combi está en el taller. Para traer a todo el turno habría que hacer varios viajes con el combustible del hospital.',
      change: { turno: { hospital: -46, trust: 7 }, tanque: { trust: 1 } },
    },
    cisterna: {
      note: 'Los almacenes juntaron bidones y piden que la fábrica pare para devolverle luz a la cuadra.',
      change: { hielo: { water: 11, trust: 10 }, agua: { trust: 4 } },
    },
  },
  blackout: {
    prioridad: {
      minInitialTemperature: 40,
      note: 'Arrancamos con 40 grados o más. Si vuelven las bombas, los clubes van a repartir agua fresca en las veredas.',
      change: { pozos: { trust: 6 } },
    },
    promesa: {
      note: 'La antena de la radio necesita combustible del hospital para sostener los partes por zona.',
      change: { cuadra: { hospital: -46, trust: 10 }, prioridad: { trust: 8 } },
    },
    prestamo: {
      note: 'Si queda abierta la galería, la planta de agua debe prestar dos cisternas para la fila de los vecinos.',
      change: { vecinos: { water: -47, trust: 9 }, todos: { trust: -2 } },
    },
    amanecer: {
      note: 'La camioneta de los clubes viene sin combustible. Para repartir enchufes y ventiladores va a necesitar parte de la reserva del Norte.',
      change: { clubes: { hospital: -50, trust: 10 }, servicios: { trust: 7 } },
    },
  },
}

export function localRequests(story: Story, random: (a: number, b: number) => number) {
  for (const event of story.events) {
    if (event.type !== 'decision') continue
    const d = event.decision
    const item = requests[story.id]?.[d.id]
    if (!item) continue
    if (
      item.minInitialTemperature !== undefined
        ? story.temperature[0][1] < item.minInitialTemperature
        : random(0, 99) >= 50
    )
      continue
    d.text += ' ' + item.note
    d.options = d.options.map((c) => {
      const changes = item.change[c.id]
      if (!changes) return c
      const { water, hospital, trust } = { ...c, ...changes }
      return reply(c.id, c.label, c.result, {
        water,
        hospital,
        trust,
        supply: c.bonus ? [c.bonus.mw, c.bonus.minutes] : undefined,
      })
    })
  }
}
