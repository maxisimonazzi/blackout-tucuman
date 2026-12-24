import {createEngine,type City,type Command,type Game,type Story} from '../core'
import {tucumanTeams} from '../core/tucumanTeams'

/** Tres sectores con igual consumo para que se vea el efecto de cada orden. */
export const city:City={
  id:'tucuman',name:'Tucumán',crewCount:2,
  zones:['centro','norte','sur'].map((id,i)=>({
    id,name:['Centro','Norte','Sur'][i],users:10000,baseMW:40,travel:5,profile:[[0,1]],
    description:['La plaza','El hospital','El pasaje'][i],
    ...(id==='norte'?{service:'hospital' as const}:{})
  }))
}
export const story:Story={
  id:'ensayo',title:'La primera maniobra',date:'Ensayo',intro:'Tres sectores de práctica',
  start:20*60+30,duration:60,supply:[[0,106],[33,130]],temperature:[[0,28]],weather:[[0,'clear']],
  events:[{at:5,type:'fault',zone:'sur',job:'Se cortó un cable en el Sur.',repair:10}],
  endings:{excellent:'Ensayo',good:'Ensayo',poor:'Ensayo',bad:'Ensayo'}
}
export const engine=createEngine(city,story,{teams:tucumanTeams.slice(0,2)})
export const steps=['balance','limit','stable','dispatch','travel','repair','start','surge','continue','reserve','last','done'] as const
export type Step=typeof steps[number]
export interface Practice {game:Game;step:Step}
export function begin():Practice{return {game:engine.createGame(),step:'balance'}}

export type Action={
  id:string
  label:string
  detail:string
  command?:Command
  wait?:number
  hint?:string
}
type Lesson={title:string;body:string;choices:Action[]}

export const signedMW=(v:number)=>(v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('es-AR',{maximumFractionDigits:1})

export function lesson({game,step}:Practice):Lesson {
  const m=engine.metrics(game)
  const crew=m.zones.sur.crew
  const mode=(zone:string,level:'full'|'limited'|'off',hint?:string):Action=>{
    const command={type:'mode' as const,zone,mode:level}
    const p=engine.preview(game,command)
    const name=city.zones.find(z=>z.id===zone)!.name
    const label=level==='off'?'Cortar '+name:name+(level==='full'?' al 100 %':' al 50 %')
    return {id:zone+'-'+(level==='limited'?'half':level),label,command,hint,
      detail:p.ok?'Margen '+signedMW(p.margin)+' MW':'En reparación'}
  }
  const wait=(id:string,label:string,minutes:number):Action=>({id,label,detail:'+'+minutes+' min',wait:minutes})
  const dispatch=(crewId:number,hint?:string):Action=>{
    const command={type:'dispatch' as const,zone:'sur',crewId}
    const plan=engine.preview(game,command).plan!
    return {id:crewId===1?'send':'other',label:game.crews[crewId-1].team!.name,
      detail:plan.travel+' min de viaje + '+plan.work+' de trabajo',command,hint}
  }
  switch(step){
    case 'balance':return {
      title:'¿Alcanza la energía?',
      body:'Soy Vero, de despacho. Estos tres sectores son de práctica. Mirá la potencia disponible en megavatios (MW) y restale lo que está en uso. ¿Cómo viene el margen?',
      choices:[
        {id:'spare',label:'Sobran 14 MW',detail:'Hay reserva',hint:'Los vecinos piden 120 MW y llegan 106. Nos faltan 14 MW para cubrir todo.'},
        {id:'deficit',label:'Faltan 14 MW',detail:'Hay déficit'}
      ]}
    case 'limit':return {
      title:'Aflojá en el Centro',
      body:'En 20 minutos de déficit, la protección corta un sector. Recuperá margen sin apagar todo el Centro ni tocar el hospital del Norte.',
      choices:[
        mode('centro','off','Con el corte quedarían todos los comercios a oscuras. Probá con la mitad del Centro.'),
        mode('centro','limited'),
        mode('norte','limited','El hospital del Norte empezaría a gastar su reserva. Buscá una alternativa en el Centro.')
      ]}
    case 'stable':return {
      title:'Liberaste 20 MW',
      body:'El Centro pasó de 40 a 20 MW. La mitad de sus usuarios conserva la luz y al hospital le llega todo. Acá el reloj solo avanza cuando vos lo pedís.',
      choices:[wait('next','Avanzar la guardia',5)]}
    case 'dispatch':return {
      title:'Se cortó un cable en el Sur',
      body:'Nos sobra potencia, pero hay una avería. Mandá al equipo que pueda terminar antes. Sumá el viaje y el tiempo de trabajo.',
      choices:[dispatch(2,'La Colo y Ramón tardarían 15 minutos. El Turco y Pablito se especializan en reparaciones y pueden hacerlo en 12.'),dispatch(1)]}
    case 'travel':return {
      title:'El móvil está en camino',
      body:'Salieron el Turco y Pablito. Primero tienen que llegar al Sur. Podés adelantar el reloj hasta que estacionen en la cuadra.',
      choices:[wait('arrive','Esperar la llegada',crew!.arrive-game.minute)]}
    case 'repair':return {
      title:'Ya están en la cuadra',
      body:'Pablito bajó las herramientas. Aunque el margen sea positivo, el Sur va a seguir apagado hasta que terminen y vos des la orden de reconectar.',
      choices:[mode('sur','full','Todavía están trabajando. Esperá el parte de la cuadrilla.'),wait('fix','Esperar el arreglo',crew!.end-game.minute)]}
    case 'start':return {
      title:'Volvé de a poco',
      body:'¡Cable listo! Te quedan 46 MW libres. El Sur usa 40, pero los aires arrancan juntos y el pico suma un 25 %. Elegí cómo volver sin entrar en déficit.',
      choices:[mode('sur','full','De golpe pediría 50 MW y te faltarían 4. Probá con media carga para que se enciendan menos equipos a la vez.'),mode('sur','limited')]}
    case 'surge':return {
      title:'Dale tiempo a los aires',
      body:'Volvió media cuadra. El Sur pide 20 MW más 5 de arranque. Si sumás la otra mitad enseguida, se juntan los dos picos. ¿Qué conviene hacer?',
      choices:[mode('sur','full','Todavía te faltarían 4 MW. Si esperás ocho minutos, se disipa el primer pico.'),wait('cool','Esperar que baje el pico',8)]}
    case 'continue':return {
      title:'Completá el Sur',
      body:'Pasó el primer pico. Quedan 26 MW libres y la otra mitad pide 25 para arrancar. Mirá el margen previsto antes de dar la orden.',
      choices:[mode('sur','full')]}
    case 'reserve':return {
      title:'Falta el Centro',
      body:'¡Volvió todo el Sur! La región promete un refuerzo a las 21:03. Decidí si conviene conectar el resto del Centro ahora o esperar el aporte.',
      choices:[wait('support','Esperar el refuerzo',8),mode('centro','full','Te quedarías 24 MW abajo. El nuevo aporte y la caída del pico del Sur te van a dar margen.')]}
    case 'last':return {
      title:'Ahora sí, el Centro',
      body:'Llegó el refuerzo. Con 30 MW libres podés cubrir los 25 que pide el Centro para volver a pleno. Dale luz a los comercios.',
      choices:[mode('centro','full')]}
    case 'done':return {
      title:'¡Volvió, chango!',
      body:'Los tres sectores con luz, el hospital a salvo y ningún corte automático. En campaña el reloj corre solo. Usá la pausa para comparar opciones antes de decidir.',
      choices:[]}
  }
}

/** Los errores se pueden ensayar sin penalidad. Solo se ejecutan órdenes ofrecidas en el paso actual. */
export function choose(p:Practice,id:string):Practice{
  const action=lesson(p).choices.find(a=>a.id===id)
  if(!action||action.hint)return p
  let game=p.game
  if(action.command){
    game=engine.order(game,action.command)
    if(game===p.game)return p
  }
  for(let i=0;i<(action.wait??0);i++)game=engine.step(game)
  return {game,step:steps[steps.indexOf(p.step)+1]}
}
