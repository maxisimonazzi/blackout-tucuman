import type {City, Story, Game, Metrics, Report} from './core'
import type {SummerRecord} from './campaign'
import {deadlines, goals, primary, summerZones} from './content/tucuman/misiones'
import {assignment} from './content/tucuman/encargos'

export {goals}
type Status = 'open'|'won'|'lost'
export interface Mission {
  starTarget?: Story['starTarget']
  title:string; goal:string; tip:string; status:Status; detail:string; phase:string
  secondary?:Assignment
  resolvedAt?:number
  recovery?:{regional:number; first:string; hospital:number; pumps:number}
}


export interface Assignment {
  id:string
  title:string
  goal:string
  tip:string
  status:Status
  detail:string
  phase:string
  recovery:boolean
  progress:number
  target:number
  zone:string
  from:number
}

export function missionDeadlines(story:Story):number[] {
  const milestones=Object.hasOwn(deadlines,story.id)?deadlines[story.id]:[]
  return [...milestones.filter(at=>at<story.duration),story.duration]
}

export function mission(city: City, story: Story, g: Game, m: Metrics): Mission|undefined {
  if(city.id!=='tucuman')return
  const goal=primary(city,story,g,m)
  if(!goal)return
  if(story.starTarget)goal.starTarget=story.starTarget
  const secondary=assignment(city,story,g,goal)
  return secondary?{...goal,secondary}:goal
}

export function starsFor(g: Game, goal: Mission|undefined, score:number, offline:number){
  if(!g.finished||!goal)return 0
  if(goal.status!=='won')return 1
  return score>=(goal.starTarget??85)&&!offline?3:2
}

export function summerRecord(g:Game,m:Metrics,r:Report,stars:number,goal?:Mission):SummerRecord{
  const zones=g.cityId==='tucuman'?summerZones(g):{homeOutage:0,yerbaOutage:0}
  return {stars,offline:m.offline,...zones,worstZone:r.worstZone,
    ...(goal?.starTarget?{starTarget:goal.starTarget}:{}),
    hospitalMinutes:g.stats.emergencyMinutes,waterMinutes:g.stats.dryMinutes,trips:g.stats.trips,
    ...(goal?.secondary?{extra:goal.secondary.status==='won'}:{}),
    trust:g.trust,...(g.family?{familyTrust:g.family.bond}:{})}
}
