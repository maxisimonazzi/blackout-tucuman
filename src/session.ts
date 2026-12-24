import {computed,shallowRef,ref,onMounted,onUnmounted,watch} from 'vue'
import {createEngine, type Game, type Command} from './core'
import {episodes} from './content'
import {soundSystem} from './sound'
import {storageRead,storageWrite} from './ui'

export type Dialog='help'|'menu'|'reset'|'credits'|'log'|'report'|'atlas'|'list'|'options'|'resources'
export function session(){
 const episode=new URLSearchParams(location.search).get('episodio')
 const {city,story}=episodes.find(p=>p.story.id===episode)??episodes[0]
 const engine=createEngine(city,story)
 const saveKey=city.id+'.'+story.id
 const raw=storageRead(saveKey)
 const stored=shallowRef<Game|null>(raw?engine.load(raw):null)
 const warning=ref(raw&&!stored.value?'No se pudo abrir la guardia guardada. Podés iniciar una nueva.':'')
 const game=shallowRef(engine.createGame())
 const metrics=computed(()=>engine.metrics(game.value))
 const report=computed(()=>engine.report(game.value))
 const sound=soundSystem()
 const intro=ref(true), paused=ref(true), speed=ref(1), dialog=ref<Dialog|null>(null)
 const calm=ref(storageRead('calm')?storageRead('calm')==='yes':matchMedia('(prefers-reduced-motion: reduce)').matches)
 const best=ref(Number(storageRead('best.'+saveKey))||0)
 const previousBest=ref(best.value)
 const active=computed(()=>!paused.value&&!intro.value&&!game.value.finished&&!game.value.decision&&!dialog.value)
 const last=computed(()=>game.value.messages.at(-1))
 const timeText=computed(()=>metrics.value.time)
 let timer=0,carry=0,prev=performance.now()
 function save(){
   if(intro.value||game.value.finished)return
   const ok=storageWrite(saveKey,engine.save(game.value))
   if(!ok)warning.value='Guardado local no disponible. Mantené esta pestaña abierta para completar la guardia.'
   stored.value=game.value
 }
 function finish(){
   paused.value=true
   previousBest.value=best.value
   best.value=Math.max(best.value,report.value.score)
   storageWrite('best.'+saveKey,String(best.value))
   storageWrite(saveKey,null);stored.value=null
   dialog.value='report';sound.cue('done')
 }
 function frame(){
   const now=performance.now(),dt=Math.min(1000,now-prev);prev=now
   if(!active.value||document.hidden)return
   carry+=dt*speed.value
   while(carry>=1000&&active.value){
     carry-=1000
     const old=last.value?.id
     game.value=engine.step(game.value)
     if(game.value.finished){finish();return}
     if(old!==last.value?.id){
       sound.cue(last.value?.kind==='alert'||game.value.decision?'alert':'radio')
       save()
     } else if(game.value.minute%5===0)save()
   }
 }
 function play(resume:boolean){
   if(resume&&!stored.value)return
   game.value=resume?stored.value!:engine.createGame()
   dialog.value=null;speed.value=1;paused.value=resume;intro.value=false
   carry=0;prev=performance.now()
   void sound.on().then(()=>sound.cue('radio'))
   save()
 }
 function toHome(){
   save()
   intro.value=true;paused.value=true;dialog.value=null
   game.value=engine.createGame();speed.value=1;sound.sleep()
 }
 function act(cmd:Command){
   const preview=engine.preview(game.value,cmd)
   if(!preview.ok||intro.value||game.value.finished)return
   game.value=engine.order(game.value,cmd)
   if(cmd.type==='choice') {
     // La primera restricción requiere tiempo para planear la rotación.
     if(metrics.value.margin<0)paused.value=true
     carry=0
   }
   sound.cue(cmd.type==='mode'&&cmd.mode==='off'?'cut':cmd.type==='dispatch'?'radio':'key')
   save()
 }
 function setSpeed(n?:number){
   if(intro.value||dialog.value||game.value.decision||game.value.finished)return
   if(n){speed.value=n;paused.value=false}
   else paused.value=!paused.value
   if(paused.value)save()
   else void sound.on()
   prev=performance.now();sound.cue('key')
 }
 function visibility(){
   if(document.hidden){
     if(!intro.value)paused.value=true
     save();sound.sleep()
   }else if(!intro.value)void sound.on()
 }
 watch(calm,v=>storageWrite('calm',v?'yes':'no'))
 watch(active,()=>{prev=performance.now()})
 onMounted(()=>{
   timer=window.setInterval(frame,75)
   document.addEventListener('visibilitychange',visibility)
   window.addEventListener('pagehide',save)
 })
 onUnmounted(()=>{
   clearInterval(timer);sound.sleep()
   document.removeEventListener('visibilitychange',visibility)
   window.removeEventListener('pagehide',save)
 })
 return {engine,city,story,game,metrics,report,stored,active,warning,sound,calm,intro,paused,speed,dialog,best,previousBest,last,timeText,play,toHome,act,setSpeed,save}
}
