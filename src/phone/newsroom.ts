import type {City,Game,Metrics,Story} from '../core'
import {headline} from './inbox'
import {papers,tucumanFrontPage} from '../content/tucuman/prensa'

export {papers}
export type Edition=typeof edition
export type Outlet=keyof typeof papers
type Copy=[section:string,head:string,body:string]
function edition(topic:string,zone:string,hora:Copy,vereda:Copy,arde:Copy){
  const column=([section,head,body]:Copy)=>({section,head,body})
  return {topic,zone,hora:column(hora),vereda:column(vereda),arde:column(arde)}
}

/** La selección ocurre una sola vez para las tres redacciones. El guion futuro,
 * la correspondencia privada y el resultado de una inspección no se consultan. */
export function frontPage(city:City,story:Story,g:Game,m:Metrics){
  if(city.id==='tucuman')return tucumanFrontPage(city,story,g,m,edition)
  const lead=headline(city,g,m)
  const standard:Copy=['Ciudad',lead.head,lead.body]
  return edition('local','',standard,standard,standard)
}
