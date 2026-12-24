/** Contratos de datos del motor. Tiempos en minutos desde el inicio y potencias en MW. */
export type Mode = 'full' | 'limited' | 'off'
export type Weather = 'sun' | 'cloud' | 'storm' | 'rain' | 'clear'
export type Service = 'water' | 'hospital'
export type Point = [number, number]

export interface Sector {
  id: string
  name: string
  description: string
  users: number
  baseMW: number
  /** [minuto local, multiplicador] en el intervalo de 0 a 1440. */
  profile: Point[]
  service?: Service
  travel: number
}

export interface City {
  id: string
  name: string
  zones: Sector[]
  crewCount: number
}

export type MessageKind = 'alert' | 'radio' | 'system' | 'neighbor' | 'success'
export interface Message {
  id: number
  minute: number
  kind: MessageKind
  from: string
  text: string
  zone?: string
  /** Estado al confirmar una orden de suministro, una avería o un corte automático. */
  mode?: Mode
  /** Hito de la promesa en la radio, independiente del texto mostrado. */
  pledge?: Pledge['status'] | 'reminder'
}

export interface Choice {
  id: string
  label: string
  /** Texto corto con el costo y el beneficio. */
  detail: string
  result: string
  trust?: number
  water?: number
  hospital?: number
  bonus?: { mw: number; minutes: number }
}

export interface Decision {
  id: string
  from: string
  title: string
  text: string
  options: Choice[]
}

export type Event =
  | { at: number; type: 'message'; from: string; text: string; kind: MessageKind; zone?: string; ifMode?: Mode }
  | { at: number; type: 'fault'; zone: string; job: string; repair: number }
  | { at: number; type: 'decision'; decision: Decision }

export interface Story {
  id: string
  title: string
  date: string
  intro: string
  start: number
  duration: number
  /** [minuto transcurrido, MW] con cambios escalonados. */
  supply: Point[]
  /** [minuto transcurrido, °C] con interpolación. */
  temperature: Point[]
  weather: [number, Weather][]
  events: Event[]
  endings: { excellent: string; good: string; poor: string; bad: string }
}

export interface ZoneState {
  mode: Mode
  /** El multiplicador de arranque decae durante varios minutos. */
  surge: number
  outage: number
  fault: { job: string; repair: number; since: number } | null
}

export interface Crew {
  id: number
  zone: string | null
  kind?: 'inspection'
  start: number
  arrive: number
  end: number
}

/** El resultado oculto se guarda en la configuración reproducible, nunca en la denuncia. */
export interface ClaimSpec {
  at: number
  zone: string
  real: boolean
  repair?: number
  from?: string
  text?: string
}

export interface ClaimState {
  at: number
  zone: string
  from: string
  text: string
  status: 'pending' | 'checking' | 'repairing' | 'fixed' | 'clear'
  crewId?: number
  verifiedAt?: number
  endedAt?: number
}

export interface Pledge {
  zone: string
  at: number
  due: number
  status: 'pending' | 'kept' | 'missed'
}

export interface EngineOptions {
  advanced?: boolean
  claim?: ClaimSpec
  blackout?: boolean
}

export type Bus = 'A' | 'B' | 'C'
export interface Branch {
  line: number
  transformer: number
  tripped: 'line' | 'transformer' | null
}

export interface GridState {
  routes: Record<string, Bus>
  branches: Record<Bus, Branch>
  generator: Bus | null
  fuel: number
  trips: number
  transfers: number
}

export type GridCommand =
  | { type: 'transfer'; zone: string; to: Bus }
  | { type: 'generator'; at: Bus | null }
  | { type: 'resetGrid'; station: Bus }

export interface Game {
  version: number
  cityId: string
  storyId: string
  minute: number
  finished: boolean
  blackout?: true
  grid?: GridState
  claim?: ClaimState
  pledge?: Pledge
  zones: Record<string, ZoneState>
  crews: Crew[]
  messages: Message[]
  decision: Decision | null
  choices: Record<string, string>
  bonuses: { mw: number; until: number }[]
  water: number
  hospital: number
  trust: number
  /** Minutos de exceso acumulados. */
  overload: number
  stats: {
    trips: number
    repairs: number
    faults: number
    dryMinutes: number
    emergencyMinutes: number
    lowWaterMinutes: number
    lowHospitalMinutes: number
  }
}

export type Command =
  | { type: 'mode'; zone: string; mode: Mode }
  | { type: 'dispatch'; zone: string }
  | { type: 'promise'; zone: string }
  | { type: 'inspect' }
  | GridCommand
  | { type: 'choice'; id: string }

export interface Preview {
  ok: boolean
  reason: string
  /** Variación inmediata de potencia tomada y margen resultante. */
  deltaMW: number
  margin: number
  /** Duración de una intervención, viaje incluido, o plazo de una promesa. */
  minutes: number
}

export interface ZoneMetrics {
  demand: number
  load: number
  surgeMW: number
  /** Fracción atendida en el intervalo de 0 a 1. */
  fraction: number
  crew: Crew | null
}

export interface Metrics {
  time: string
  /** Día local en el turno, empezando en cero. */
  day: number
  temperature: number
  weather: Weather
  demand: number
  load: number
  available: number
  margin: number
  /** Porcentaje de usuarios con servicio en el intervalo de 0 a 100. */
  coverage: number
  users: number
  offline: number
  freeCrews: number
  /** Minutos restantes para la próxima protección, null con margen positivo. */
  tripIn: number | null
  zones: Record<string, ZoneMetrics>
}

export interface Report {
  score: number
  headline: string
  summary: string
  averageOutage: number
  worstZone: string
  worstOutage: number
  parts: { label: string; points: number; max: number }[]
}
