import type {Game} from '../core'

/**
 * Efecto exclusivamente visual, efímero y común al plano y a la vereda.
 * Las sucesivas copias del motor comparten referencias a los mensajes anteriores.
 * Una partida cargada de disco no las comparte y no debe repetir celebraciones.
 */
export const LIGHT_TIME=2900
const lights=new WeakMap<Game,Record<string,number>>()

export function carryLights(next:Game,previous:Game,now:number) {
  if(next===previous)return
  if(next.cityId!==previous.cityId||next.storyId!==previous.storyId||
    next.minute<previous.minute||next.messages.length<previous.messages.length||
    (previous.messages.length&&next.messages[0]!==previous.messages[0]))return
  const seen=lights.get(previous)
  const starts:Record<string,number>={}
  for(const [id,zone] of Object.entries(next.zones)) {
    if(zone.fault||zone.mode!=='full')continue
    const prior=previous.zones[id]
    if(prior&&(prior.mode!=='full'||prior.fault)) starts[id]=now
    else if(seen?.[id]!==undefined&&now-seen[id]<LIGHT_TIME)starts[id]=seen[id]
  }
  if(Object.keys(starts).length)lights.set(next,starts)
}
export function litSince(g:Game,zone:string) {
  return lights.get(g)?.[zone]
}
export function lightWaves(g:Game,now:number) {
  const active:Record<string,number>={}
  const starts=lights.get(g)
  if(starts)for(const [id,t] of Object.entries(starts)){
    if(now-t<LIGHT_TIME)active[id]=Math.max(0,(now-t)/LIGHT_TIME)
  }
  return active
}
