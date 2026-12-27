import type { TeamSpec } from '../../core/types'

export const tucumanTeams: readonly TeamSpec[] = [
  {
    name: 'El Turco y Pablito',
    skill: 'repair',
    departure: 'Pablito ya cargó las herramientas. Salimos.',
    arrival: 'Ya estamos. Pablito, alcanzame la linterna que arrancamos.',
    complete: 'Pablito, guardá la llave. Central, de este lado quedó listo.',
  },
  {
    name: 'La Colo y Ramón',
    skill: 'emergency',
    departure: 'Acá la Colo. Ramón va conmigo. Avisamos al llegar.',
    arrival: 'Ya llegamos. Ramón revisa y yo te paso el parte.',
    complete: 'Central, habla la Colo. Trabajo terminado, quedamos a la escucha.',
  },
  {
    name: 'Don Cacho',
    skill: 'shortcuts',
    limit: 1,
    departure: 'Voy por la callecita de atrás. Hoy les cubro una salida.',
    arrival: 'Llegué. ¿Vieron que por acá se hacía más corto?',
    complete: 'Listo, changos. Hasta acá llegó mi turno de apoyo.',
  },
]
