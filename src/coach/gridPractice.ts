import {createEngine,type City,type Command,type Game,type Story} from '../core'
import {sameOrder,type Plan} from './gridPlan'

// Banco de práctica independiente. Todos los flujos, tiempos, disparos y
// cambios de combustible se resuelven con el mismo motor que en campaña.
const city:City={
  id:'curso',name:'Práctica de unifilar',crewCount:1,
  zones:['centro','norte','sur'].map((id,i)=>({
    id,name:['Centro','Norte','Sur'][i],description:'Sector de ensayo',baseMW:40,users:10000,travel:5,
    profile:id==='sur'?[[0,1],[1,1.5],[3,1.5],[4,1],[5,1.8],[18,1.8],[19,1]]:[[0,1],[4,1],[5,.25]]
  }))
}
const story:Story={
  id:'practica-red',title:'Práctica de unifilar',date:'Ensayo',intro:'Tres estaciones',start:0,duration:90,
  supply:[[0,180]],temperature:[[0,28]],weather:[[0,'clear']],events:[],
  endings:{excellent:'Práctica',good:'Práctica',poor:'Práctica',bad:'Práctica'}
}
const engine=createEngine(city,story,{advanced:true})
export const lab={city,engine}

export const steps=[
  {cue:'train',command:{type:'transfer',zone:'centro',to:'A'},
    text:'Bruma se calienta. Tocá Centro y pasalo a Aurora. El consumo será el mismo, repartido entre las tres estaciones.'},
  {cue:'group',command:{type:'generator',at:'C'},
    text:'¡Bien! Ahora subió el consumo del Sur. Tocá Cuarzo y activá el grupo para cubrir el pico sin cortar.'},
  {cue:'stop',command:{type:'generator',at:null},
    text:'Pasaron 3 min con el grupo encendido. El pico ya bajó. Apagalo en Cuarzo para cuidar el combustible.'},
  {cue:'ok',button:'Ensayar un disparo',
    text:'Ya sabés repartir carga y usar la reserva. Pasemos a otro ejemplo donde una estación ya se desconectó por calor.'},
  {cue:'cool',button:'Esperar a que enfríe',
    text:'Cuarzo se desconectó. Sus sectores pasaron a otra estación. Para rearmar hay que esperar que el calor baje al 20 %.'},
  {cue:'reset',command:{type:'resetGrid',station:'C'},
    text:'Ahora sí, tocá «Rearmar» debajo de Cuarzo. Vuelve a estar disponible y los sectores se quedan donde están.'},
  {cue:'ok',button:'Volver a mi guardia',
    text:'¡Listo! En tu guardia, cerrá el diagrama y reanudá para que pase el tiempo de enfriamiento. Después revisá el reparto.'}
] satisfies (Plan&{button?:string})[]

export type Practice = {game:Game;step:number}
export function begin():Practice{
  const game=engine.order(engine.createGame(),{type:'transfer',zone:'centro',to:'B'})
  return {game,step:0}
}

export function advance(practice:Practice,cmd?:Command):Practice|undefined{
  const {step}=practice
  const order=steps[step].command
  if(order? !cmd||!sameOrder(order,cmd) : !!cmd)return practice
  let game=practice.game
  if(order){
    game=engine.order(game,order)
    if(game===practice.game)return practice
  }
  // Casos separados. Se carga un segundo ejemplo ya disparado, sin atribuir
  // una avería al jugador que apagó el grupo correctamente en el primero.
  if(step===3)game=engine.createGame()
  const until=[1,4,4,19,39][step]??game.minute
  while(game.minute<until)game=engine.step(game)
  if(step+1<steps.length)return {game,step:step+1}
}
