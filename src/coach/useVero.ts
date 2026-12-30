import {computed, nextTick, onMounted, onUnmounted, ref, shallowRef, watch, type Ref} from 'vue'
import type { Command } from '../core'
import type { session } from '../session'
import type { Layer } from '../ui'
import { storageRead, storageWrite } from '../saves/storage'
import { advice, type Advice } from './advice'
import { idleCoach } from './idle'
import {cueFor,emergency,type Cue} from './narration'
import { exampleZone, guideAdvice, marginChange, tourStep, type Card, type Stage } from './guide'

type Session = ReturnType<typeof session>
type Prompt = { source:'idle'|'manual'|'live'; key:string; until:number }
const TOUR='vero.tour.1', AUTO='vero.auto'
const now=()=>performance.now()

/** Acompañamiento local. Solo observa la guardia y maneja la pausa del recorrido.
 * Las órdenes se siguen enviando desde los controles originales. */
export function useVero(s:Session,selected:Ref<string>,layer:Ref<Layer>,fit:()=>void){
  const {game,metrics,city,story,engine,paused,dialog,intro,run}=s
  const supported=city.id==='tucuman'&&!run.classic&&!!s.goal.value
  const identity=[story.id,run.seed,run.advanced,run.difficulty].join('.')
  const automatic=ref(storageRead(AUTO)!=='off')
  const stage=ref<Stage>()
  const zone=ref('')
  const changed=ref('')
  const prompt=shallowRef<Prompt>()
  const response=shallowRef<Card>()
  const idle=idleCoach()
  const rotation=ref(0)
  const hidden=ref(document.hidden)
  const mobile=ref(window.innerWidth<=760)
  const seen=new Set<string>()
  const warnedAt=new Map<string,number>()
  const practice=ref(false)
  const practiceKey='vero.unifilar.v1'
  let wasPaused=false, seenTour=false, timer=0, responseUntil=0
  const board=computed(()=>({game:game.value,metrics:metrics.value,city,selected:selected.value,
    layer:layer.value,preview:(cmd:Command)=>engine.preview(game.value,cmd)}))
  const recommendation=computed(()=>supported?advice({...board.value,engine,story,rotation:rotation.value}):undefined)
  const visible=computed(()=>supported&&!intro.value&&!game.value.finished&&!game.value.decision&&!dialog.value&&!hidden.value)
  const live=computed(()=>!!stage.value||!!prompt.value||!!response.value)
  const card=computed<Card|undefined>(()=>{
    if(!visible.value)return
    if(stage.value)return tourStep(stage.value,board.value,zone.value,changed.value)
    if(response.value)return response.value
    const tip=prompt.value
    if(!tip)return
    const current=recommendation.value
    if(!current||current.key!==tip.key)return
    const guide=guideAdvice(board.value,current)
    if(story.id==='navidad'&&game.value.minute>=340&&game.value.minute<360&&metrics.value.coverage<90&&
       /^(toast:|reserve:|restore:|grid:group)/.test(current.key))
      guide.text='Llegá al 90 % antes de las doce. '+guide.text
    if(changed.value&&guide.target==='.ops .plain.back')guide.text=changed.value+' '+guide.text
    if(mobile.value){
      if(guide.target==='[data-vero-urban]')guide.target='.quick .ur-quick'
      if(guide.target==='[data-vero-list]')guide.target='.quick [aria-label="Sectores"]'
    }
    return {...guide,kind:tip.source==='live'?'live':'hint'}
  })

  // Las cifras y los minutos cambian sin reiniciar una frase. Al entrar en el
  // diagrama, éste toma la voz de Vero hasta que el usuario vuelva al mapa.
  const line=computed(()=>cueFor(card.value,prompt.value?.key,!!changed.value))
  watch(line,cue=>{
    if(cue)void s.sound.speak(cue)
    else if(!dialog.value)s.sound.stopVoice()
  })
  watch(dialog,()=>s.sound.stopVoice(),{flush:'sync'})
  function repeat(){
    if(line.value)void s.sound.speak(line.value,true)
  }
  function clear(){
    if(prompt.value?.key.startsWith('discover:'))rotation.value++
    prompt.value=undefined
    response.value=undefined
    changed.value=''
  }
  function progress(value:Stage){
    stage.value=value
    // Una ficha abierta vuelve a presentarse desde el mapa al recargar.
    const save=value==='preview'?'zone':value==='back'?'clock':value
    storageWrite(TOUR,identity+'|'+save)
  }
  function finishTour(skip=false){
    stage.value=undefined
    seenTour=true
    storageWrite(TOUR,'done')
    if(!skip)rotation.value=2 // La guía ya mostró Misión y Energía. Siguen los móviles.
    if(skip&&!wasPaused&&paused.value&&!dialog.value&&!game.value.decision&&metrics.value.margin>=0)
      s.setSpeed(s.speed.value)
    idle.interact(now())
  }
  function startTour(initial:Stage='mission'){
    if(!supported||intro.value||game.value.decision||game.value.finished)return
    clear()
    wasPaused=paused.value
    paused.value=true
    selected.value=''
    layer.value='grid'
    changed.value=''
    zone.value=exampleZone(board.value,recommendation.value)
    progress(initial)
    void nextTick(fit)
  }
  function begin(){
    clear()
    practice.value=false
    stage.value=undefined
    idle.reset(now())
    seen.clear()
    warnedAt.clear()
    rotation.value=0
    if(!supported||seenTour||!automatic.value)return
    const prior=storageRead(TOUR)
    if(prior==='done')return
    const [id,step]=prior?.split('|')??[]
    const restore=id===identity&&(step==='energy'||step==='zone'||step==='clock')?step:'mission'
    if(!game.value.decision)startTour(restore)
  }
  function dismiss(){
    if(stage.value)finishTour(true)
    clear()
    idle.dismiss(now())
  }
  function action(){
    if(response.value?.practice){
      clear()
      paused.value=true
      practice.value=true
      dialog.value='grid'
      s.save()
      return
    }
    if(stage.value==='preview')progress('back')
    else dismiss()
  }
  function point(){
    const target=card.value?.target
    if(!target)return
    if(target.startsWith('[data-vero-zone'))fit()
    void nextTick(()=>{
      const el=document.querySelector<HTMLElement>('.shell '+target)
      el?.focus({preventScroll:true})
    })
  }
  function show(a:Advice,source:Prompt['source']){
    response.value=undefined
    prompt.value={source,key:a.key,until:now()+(source==='live'?60000:source==='manual'?35000:18000)}
  }
  function help(){
    if(!visible.value)return
    if(stage.value==='clock'&&metrics.value.margin<0)finishTour()
    if(stage.value){point();repeat();return}
    clear()
    const a=recommendation.value
    if(a)show(a,'manual')
    idle.interact(now())
  }
  function toggle(){
    automatic.value=!automatic.value
    storageWrite(AUTO,automatic.value?'on':'off')
    if(!automatic.value){
      if(stage.value)finishTour()
      clear()
    }
    idle.interact(now())
  }
  function feedback(title:string,text:string,target:string,cue:Cue){
    clear()
    response.value={kind:'live',title,text,target,action:'Entendido',cue}
    responseUntil=now()+15000
  }

  // Se llama después de que el jugador confirmó una orden válida en la ficha.
  function applied(cmd:Command,before:number){
    if(!supported)return
    if(stage.value){
      if(stage.value==='preview'&&(cmd.type==='mode'||cmd.type==='dispatch'||cmd.type==='inspect')){
        changed.value=cmd.type==='mode'?marginChange(before,metrics.value.margin):'El móvil ya salió.'
        progress('back')
      }
      return
    }
    if(!live.value)return
    if(cmd.type==='mode'){
      const after=metrics.value.margin
      const next=recommendation.value
      const rotating=prompt.value?.key.startsWith('toast:')&&next?.key.startsWith('restore:')
      if((after<0||rotating)&&next){
        changed.value=rotating?'Ahora falta la reconexión.':marginChange(before,after)
        show(next,'live')
      }else{
        const text=marginChange(before,after)
        feedback(before<0?'¡Recuperaste el margen!':'Así quedó la red',text+(paused.value?' Cuando quieras, reanudá con ▶.':''),'.ops.detail .margin',before<0?'recovered':'result')
      }
    }else if(cmd.type==='dispatch'||cmd.type==='inspect'){
      feedback('El móvil ya salió',cmd.type==='dispatch'?
        'Cuando avisen que terminaron, volvé al sector y revisá si alcanza para reconectar.':
        'El equipo va a verificar el aviso y se queda a reparar si encuentra daño.','.ops .plain.back',cmd.type==='dispatch'?'sent':'route')
    }
  }
  function teach(key:string,a:Advice){
    if(seen.has(key))return
    seen.add(key)
    show(a,'live')
  }
  function situation(){
    const g=game.value
    if(g.storyId==='navidad'&&g.minute>=340&&g.minute<360&&metrics.value.coverage<90){
      const a=recommendation.value
      if(a&&/^(toast:|reserve:|restore:|grid:group)/.test(a.key)&&!seen.has('brindis')){
        teach('brindis',a)
        return
      }
      if(!seen.has('navidad')&&!live.value){
        seen.add('navidad')
        feedback('Antes de las doce','El brindis cuenta la luz que dejás a las 23:59. Necesitás llegar al 90 %. Fijate en Misión y pedime una pista con H.','[data-mission]','discover-mission')
      }
      return
    }
    if(live.value||selected.value)return
    if(g.grid&&g.minute>=5&&!g.grid.transfers&&!g.grid.trips&&!g.grid.generator&&
       !seen.has('ensayo')&&storageRead(practiceKey)!=='seen'){
      seen.add('ensayo')
      storageWrite(practiceKey,'seen')
      feedback('¿Ensayamos el unifilar?',g.storyId==='clasico'?
        'En el clásico se cargan el Norte y el Oeste. Probá cómo pasar un barrio a otra estación antes de que salte la protección. El ensayo deja tu guardia en pausa.':
        'Puede sobrar energía y calentarse una estación. Practicá cómo repartir la carga en otra red. Tu guardia queda en pausa.','.gamebar .wiring','grid-train')
      response.value={...response.value!,practice:true,action:'Practicar ahora'}
      responseUntil=now()+35000
      return
    }
    if(g.storyId==='clasico'&&g.minute>=90&&g.minute<120&&!seen.has('previa')){
      seen.add('previa')
      feedback('Antes del silbato','A las 19 se llena el Monumental. Despachá las averías de la previa y cuidá la guardia del Norte. Durante el partido mantené al menos el 55 % con luz.'+
        (g.grid?' En el unifilar revisá qué estación está más cargada.':''),g.grid?'.gamebar .wiring':'[data-mission]',g.grid?'grid':'discover-mission')
    }
  }
  // Un disparo en 20 minutos de juego a 4× llegaría antes que el temporizador
  // de inactividad. Avisar al entrar en riesgo, sin insistir en cada minuto.
  function danger(){
    const a=recommendation.value
    if(!a||!emergency(a.key))return
    const reason=a.key.startsWith('heat:')?a.key:'margin'
    const minute=game.value.minute
    if(minute-(warnedAt.get(reason)??-Infinity)<20)return
    warnedAt.set(reason,minute)
    if(s.sound.autoPause.value&&s.speed.value>1&&!paused.value)paused.value=true
    clear()
    show(a,'live')
  }
  watch(game,(g,prior)=>{
    if(!supported||intro.value)return
    if(g.finished||g.decision){clear();stage.value=undefined;return}
    if(stage.value||!automatic.value||dialog.value||hidden.value)return
    if(prior.decision&&g.minute===prior.minute){
      if(!seenTour&&storageRead(TOUR)!=='done'){startTour();return}
      if(metrics.value.margin<0)danger()
      else if(g.grid&&engine.grid(g)?.buses.some(b=>b.tripIn!==null))danger()
      return
    }
    if(g.minute<=prior.minute)return
    if(response.value&&metrics.value.margin<0)clear()
    // El primer trabajo de cada clase se explica cuando realmente es posible.
    if(metrics.value.margin<0){
      if(engine.metrics(prior).margin>=0)danger()
      return
    }
    if(g.grid&&engine.grid(g)?.buses.some(b=>b.tripIn!==null)){
      if(!engine.grid(prior)?.buses.some(b=>b.tripIn!==null))danger()
      return
    }
    // Miramos la hora del objetivo público. No consultamos las averías que vendrán.
    if((g.storyId==='navidad'&&g.minute>=360)||(g.storyId==='clasico'&&g.minute>=120)){
      if(response.value?.target==='[data-mission]'||response.value?.title==='Antes del silbato')clear()
    }
    if(g.grid?.generator&&g.grid.fuel===10&&recommendation.value?.key.startsWith('fuel:'))
      teach('combustible',recommendation.value)
    if(g.stats.faults>prior.stats.faults||g.stats.repairs>prior.stats.repairs||
       g.claim?.status==='pending'&&prior.claim?.status!=='pending'||
       g.blackout&&g.minute===12){
      const a=recommendation.value
      if(a&&['dispatch','inspect'].includes(a.focus.kind))teach(a.focus.kind,a)
      else if(a?.key.startsWith('restore:'))teach(g.blackout&&g.minute===12?'enlace':'restore',a)
    }
    situation()
  },{flush:'sync'})

  watch(()=>prompt.value&&recommendation.value?.key,(key)=>{
    if(prompt.value&&prompt.value.key!==key)clear()
  })
  // Al cerrar una ventana el navegador devuelve el foco al botón anterior.
  // En el recorrido movemos esa referencia al paso actual, nunca a una orden.
  watch(()=>card.value?.target,async target=>{
    if(!stage.value||!target)return
    await nextTick()
    if(!stage.value||!visible.value)return
    const next=stage.value==='preview'?'[data-coach-action]':target
    document.querySelector<HTMLElement>(next)?.focus({preventScroll:true})
  },{flush:'post'})
  watch(dialog,name=>{
    if(name!=='grid')practice.value=false
    else storageWrite(practiceKey,'seen')
    if(!name)return
    clear()
    if(name==='mission'&&stage.value==='mission')progress('energy')
    else if(name==='generation'&&stage.value==='energy'){
      zone.value=exampleZone(board.value,recommendation.value)
      progress('zone')
    }
  })
  watch(selected,(id,was)=>{
    response.value=undefined
    if(!id)changed.value=''
    if(stage.value==='zone'&&id===zone.value)progress('preview')
    else if((stage.value==='preview'||stage.value==='back')&&was===zone.value&&id!==was)
      progress(id?'zone':'clock')
    if(prompt.value){
      const f=recommendation.value?.focus
      if(id&&f&&(!('zone' in f)||f.zone!==id))clear()
    }
  })
  watch(layer,value=>{if(!stage.value&&value!=='grid')clear()})
  watch(paused,value=>{
    if(!value&&stage.value)finishTour()
    if(!value&&response.value)clear()
  })
  watch(intro,value=>{
    if(value){stage.value=undefined;clear()}
  })
  function tick(){
    const t=now()
    if(prompt.value&&prompt.value.until<=t||response.value&&responseUntil<=t)clear()
    const eligible=automatic.value&&visible.value&&!live.value
    const a=eligible?recommendation.value:undefined
    const urgent=!!a&&!/^(discover|working|wait):/.test(a.key)
    if(idle.tick(t,{eligible,urgent,key:a?.key??''})&&a)show(a,'idle')
  }
  function interact(event?:Event){
    idle.interact(now())
    if(event?.type==='click'&&event.target instanceof Element&&event.target.closest('[data-choose]')&&!stage.value)
      clear()
  }
  function visibility(){
    hidden.value=document.hidden
    if(hidden.value)clear()
    interact()
  }
  const resize=()=>mobile.value=window.innerWidth<=760
  const input=['pointerdown','keydown','wheel','click'] as const
  onMounted(()=>{
    if(!supported)return
    for(const type of input)window.addEventListener(type,interact,{passive:true,capture:true})
    document.addEventListener('visibilitychange',visibility)
    window.addEventListener('resize',resize)
    timer=window.setInterval(tick,500)
  })
  onUnmounted(()=>{
    for(const type of input)window.removeEventListener(type,interact,true)
    document.removeEventListener('visibilitychange',visibility)
    window.removeEventListener('resize',resize)
    window.clearInterval(timer)
  })
  return {supported,card,line,repeat,automatic,stage,practice,begin,dismiss,action,applied,point,help,toggle,startTour}
}
