// La parte en negrita de cada fragmento forma la sigla del juego.
export const entidades = {
  edeta: {
    nombre: [['E', 'mpresa '], ['D', 'istribuidora de '], ['E', 'xcusas y '], ['T', 'arifas '], ['A', 'ltas']],
    rubro: 'Distribución barrial',
    lema: 'La luz va y viene. La boleta siempre llega.',
  },
  transnohay: {
    nombre: [['Trans', 'portadora del '], ['No', 'roeste «'], ['Hay', ' que esperar»']],
    rubro: 'Transporte regional',
    lema: 'Transportamos lo que haya, cuando haya.',
  },
  transenero: {
    nombre: [['Trans', 'porte de '], ['Ene', 'rgía en '], ['R', 'eceso '], ['O', 'bligatorio']],
    rubro: 'Alta tensión nacional',
    lema: 'Funcionamos de marzo a noviembre.',
  },
  ersiesta: {
    nombre: [['E', 'nte '], ['R', 'egulador de la '], ['Siesta', ' Tucumana']],
    rubro: 'Control del servicio',
    lema: 'Su reclamo nos quita el sueño. De 8 a 12.',
  },
} as const

export type Entidad = keyof typeof entidades
export function esEntidad(id: string): id is Entidad {
  return Object.hasOwn(entidades, id)
}

export const grito = '¡EDETA LA CONCHA DE LA LORA!'
