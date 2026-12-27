import {tucumanFamily} from '../content/tucuman/familia'
import type { Mode } from '../core/types'

export type Relative = 'mama' | 'fede'
export type Situation = Mode | 'fault'
export interface Question {
  at: number
  id: string
  from: Relative
  text: string
  plan: [answer: string, heard: string, result: string]
  hour: [answer: string, heard: string, kept: string, missed: string]
  quiet: string
}
export interface Script {
  home: string
  where: string
  farewellAt: number
  opening: [Relative, string]
  talks: Question[]
  beats: [number, Relative, string][]
  shout: string
  previousShout?: string
  repeatCut?: readonly (readonly [Relative, string])[]
  firstCut: [mama: string, fede: string]
  off: string
  limited: string
  full: string
  farewell: [lit: string, dark: string]
}

/** Cada guion trae su propia zona de residencia. */
export const scripts: Record<string, Script> = tucumanFamily
