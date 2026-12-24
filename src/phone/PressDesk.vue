<script setup lang="ts">
import {computed,nextTick,ref,watch} from 'vue'
import {ArrowLeft,ArrowUpRight,ChevronRight,FileText,History,Landmark,MessagesSquare,MicVocal,Newspaper,Radio,Scale,Building2,PlugZap,Network,UtilityPole,PhoneForwarded} from 'lucide-vue-next'
import type {session} from '../session'
import {archive as clippings} from './archive'
import {interviews,type Interview} from './interviews'
import {regulatorReply,roundHeadline,type Company} from './utilities'
import type {Outlet} from './newsroom'
import Masthead from './Masthead.vue'

const props=defineProps<{s:ReturnType<typeof session>;paper:Outlet;archive:boolean}>()
const {city,game,metrics}=props.s
const emit=defineEmits<{top:[];home:[]}>()
const list=computed(()=>interviews(city,game.value,metrics.value,props.paper))
const symbols:Record<Interview['id'],typeof Landmark>={
  edet:PlugZap,transnoa:Network,transener:UtilityPole,ersept:Scale,provincia:Landmark,municipio:Building2,oposicion:MicVocal,
}
const id=ref<Interview['id']>()
// Solo guardamos el recorrido de esta lectura. Las citas cambian junto con la edición.
const trail=ref<Company[]>([])
const sources=computed(()=>trail.value.map(key=>list.value.find(item=>item.id===key)!))
const note=computed(()=>{
  const item=list.value.find(item=>item.id===id.value)
  if(!item||!trail.value.length)return item
  const first=item.referral?{q:item.referral.challenge,a:item.dialogue[0].a}:regulatorReply(props.paper)
  return {...item,dialogue:[first,...item.dialogue.slice(1)]}
})
const closed=computed(()=>note.value?.referral && trail.value[0]===note.value.id)
const returning=computed(()=>note.value?.referral?.to===trail.value[0])
const visible=ref(1)
const category=ref('Todas')
const items=computed(()=>clippings.filter(c=>category.value==='Todas'||c.section===category.value))
const content=ref<HTMLElement>()
function open(name?:Interview['id'],via:Company[]=[]){
  id.value=name
  trail.value=via
  visible.value=1
  emit('top')
  void nextTick(()=>content.value?.querySelector<HTMLElement>('[data-heading]')?.focus({preventScroll:true}))
}
function follow(){
  const current=note.value
  if(current?.referral)open(current.referral.to,[...trail.value,current.id])
}
function ask(all=false){
  visible.value=all?note.value!.dialogue.length:visible.value+1
  void nextTick(()=>{
    const item=content.value?.querySelector<HTMLElement>('.exchange:last-of-type')
    item?.focus({preventScroll:true})
    item?.scrollIntoView({block:'nearest',behavior:'instant'})
    content.value?.querySelector<HTMLElement>('.desk-action')?.scrollIntoView({block:'nearest',behavior:'instant'})
  })
}
function filter(name:string){
  category.value=name
  emit('top')
}
watch(()=>props.archive,()=>open())
watch(()=>props.paper,()=>{visible.value=1;emit('top')})
</script>

<template>
 <div ref="content" class="press-desk">
  <article v-if="archive" class="clippings">
    <header>
      <span><History :size="14"/> Archivo de BLACKOUT</span>
      <h3 data-heading tabindex="-1">Otro verano, otra vez</h3>
      <p>Nueve noticias reales de Tucumán entre 2022 y 2026. Los resúmenes se leen sin conexión. Los enlaces abren los medios originales.</p>
    </header>
    <div class="filter" role="group" aria-label="Filtrar por tema">
      <button v-for="label in ['Todas','Cortes','Control','Boleta']" :key="label" type="button" :aria-pressed="category===label" @click="filter(label)">{{label}}</button>
    </div>
    <section v-for="item in items" :key="item.url" class="clip">
      <div><time>{{item.date}}</time><small>{{item.section}}</small></div>
      <h4>{{item.title}}</h4>
      <p>{{item.body}}</p>
      <a :href="item.url" target="_blank" rel="noopener noreferrer" :aria-label="'Leer la nota original en '+item.source+' (abre otra pestaña)'"><FileText :size="13"/>{{item.source}}<ArrowUpRight :size="14"/></a>
    </section>
  </article>
  <article v-else class="interviews" :class="paper">
    <header><Masthead :paper="paper"/></header>
    <div class="inside">
     <div class="legend"><Radio :size="14"/> Entrevistas ficticias · Sátira</div>
     <template v-if="!note">
       <h3 data-heading tabindex="-1">¿Quién se hace cargo?</h3>
       <p>Elegí a quién entrevistar. Si una empresa le echa la culpa a otra, llamala y pedile su versión.</p>
       <template v-for="item in list" :key="item.id">
         <div v-if="item.id==='ersept'" class="guest section-label">Gobierno y control</div>
         <button :data-interview="item.id" type="button" class="entry" @click="open(item.id)">
           <i><component :is="symbols[item.id]" :size="20"/></i>
           <span><small>{{item.role}}</small><strong>{{item.headline}}</strong></span>
           <ChevronRight :size="16"/>
         </button>
       </template>
     </template>
     <template v-else-if="closed && note.referral">
       <button class="all" type="button" @click="open()"><ArrowLeft :size="14"/> Todas las entrevistas</button>
       <div class="guest">La vuelta completa · {{metrics.time}}</div>
       <h3 data-heading tabindex="-1">{{roundHeadline(paper,metrics.offline)}}</h3>
       <section class="exchange comeback">
         <h4>{{note.referral.comeback.q}}</h4>
         <p><b>{{note.id.toUpperCase()}}</b> —{{note.referral.comeback.a}}</p>
       </section>
       <button type="button" class="ask" data-regulator @click="open('ersept',trail)"><Scale :size="16"/>Llevar el caso al ERSEPT</button>
       <div class="record" v-for="source in sources" :key="source.id">
         <div class="guest">{{source.id.toUpperCase()}} <ChevronRight :size="13"/> {{source.referral?.to.toUpperCase()}}</div>
         <p>«{{source.dialogue[0].a}}»</p>
       </div>
       <div class="desk-action"><button type="button" class="all" @click="open()"><ArrowLeft :size="16"/>Otra entrevista</button></div>
     </template>
     <template v-else>
       <button class="all" type="button" @click="open()"><ArrowLeft :size="14"/> Todas las entrevistas</button>
       <div class="guest">{{note.role}} · {{metrics.time}}</div>
       <h3 data-heading tabindex="-1">{{note.headline}}</h3>
       <p>{{note.lead}}</p>
       <div aria-live="polite">
        <section v-for="(item,i) in note.dialogue.slice(0,visible)" :key="paper+i" class="exchange" tabindex="-1">
          <h4>{{item.q}}</h4>
          <p>—{{item.a}}</p>
        </section>
       </div>
       <div class="desk-action">
         <button v-if="note.referral" type="button" class="ask pass" :data-follow="note.referral.to" @click="follow">
           <PhoneForwarded :size="16"/>{{returning?'Volver a':'Llamar a'}} {{note.referral.to.toUpperCase()}} <span>{{trail.length+1}} / 3</span>
         </button>
         <template v-if="visible<note.dialogue.length">
           <button type="button" class="ask" data-ask @click="ask()"><MessagesSquare :size="16"/>Repreguntar <span>{{visible}} / {{note.dialogue.length}}</span></button>
           <button type="button" class="all" data-all @click="ask(true)">Leer la nota completa</button>
         </template>
         <template v-else>
           <button type="button" class="ask" @click="open()"><ArrowLeft :size="16"/>Otra entrevista</button>
           <p>Diálogo inventado para esta partida. Los personajes y sus declaraciones son ficticios.</p>
         </template>
       </div>
     </template>
    </div>
  </article>
  <button type="button" class="to-cover" @click="emit('home')"><Newspaper :size="16"/>Volver a la portada</button>
 </div>
</template>

<style scoped>
.press-desk{color:#1e282d;text-align:left}
.press-desk article{border-radius:10px;overflow:hidden}
.press-desk p{font:460 13px/1.5 Inter,sans-serif;color:#38434c}
.press-desk h3{font:740 27px/1.04 Georgia,serif;letter-spacing:-.036em;margin:8px 0 10px;text-wrap:pretty}
.press-desk h3:focus,.exchange:focus{outline:none}
.press-desk .to-cover{margin-top:10px;width:100%;min-height:44px;border:1px solid #435568;border-radius:9px;color:#daebfc;gap:8px;font-size:12px}
.clippings{background:#f5efe1;padding:16px}
.clippings header span,.legend,.guest,.clip>div,.filter,.clip a,.entry,.ask,.all{display:flex;align-items:center;gap:6px}
.clippings header span,.legend,.guest,.clip>div{color:#744c2f;font:600 10px/1.4 var(--mono);letter-spacing:.04em;text-transform:uppercase}
.filter{padding-top:14px;gap:4px}
.filter button{flex:auto;border:1px solid #b7ab9b;padding:6px 3px;min-width:0;font:620 11px Inter,sans-serif;border-radius:5px}
.filter button[aria-pressed=true]{background:#1e3d48;color:white;border-color:#1e3d48}
.clip{margin-top:17px;padding-top:15px;border-top:1px solid #30251e4a}
.clip small{font-size:10px;text-transform:uppercase;margin-left:auto}
.clip h4{font:740 20px/1.1 Georgia,serif;letter-spacing:-.022em;margin:5px 0 7px}
.clip a{width:fit-content;color:#125584;text-decoration:underline;text-underline-offset:3px;font:625 11.5px/1.35 Inter,sans-serif;margin-top:7px;padding-block:4px}
.interviews{background:#f6f1e5;--accent:#105388;--tint:#dfe9ec;--mast:#f6f1e5}
.interviews.vereda{background:white;--accent:#006659;--tint:#dcf5ef;--mast:#00464f}
.interviews.arde{background:#fffaf6;--accent:#b30911;--tint:#ffe8dc;--mast:#c00000}
.interviews header{display:flex;align-items:center;height:63px;padding-inline:9px;font-size:34px;background:var(--mast);border-bottom:1px solid #2534363d}
.interviews .inside{padding:13px 15px 4px}
.arde h3,.vereda h3{font-family:Inter,sans-serif;letter-spacing:-.045em;font-size:25px;font-weight:800}
.arde h3{font:700 30px/1.02 var(--display);letter-spacing:-.02em}
.legend{justify-content:center;background:var(--tint);color:var(--accent);padding:6px;border-radius:4px;margin-bottom:12px;font-size:10px}
.entry{width:100%;text-align:left;gap:10px;padding:14px 0;border-top:1px solid #17374a2b}
.entry:hover strong,.all:hover{text-decoration:underline}
.entry i{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:var(--tint);color:var(--accent);flex:none}
.entry span{min-width:0;flex:1}
.entry small{font:670 11px/1.24 Inter,sans-serif;color:var(--accent);display:block;margin-bottom:4px}
.entry strong{font:740 14px/1.23 Inter,sans-serif;letter-spacing:-.016em;display:block;text-wrap:pretty}
.inside>p{margin-bottom:14px}
.all{color:var(--accent);font:620 12px/1.3 Inter,sans-serif;padding:7px 0 11px}
.guest{color:var(--accent);margin-top:6px}
.exchange{padding:14px 0;border-top:1px solid #17374a30;scroll-margin-top:104px}
.exchange h4{font:750 14px/1.33 Inter,sans-serif;color:var(--accent);letter-spacing:-.018em;margin-bottom:5px}
.ask{background:var(--accent);width:100%;min-height:42px;color:white;border-radius:7px;font:670 13px Inter,sans-serif;padding:10px 14px}
.ask span{margin-left:auto;font:500 11px var(--mono)}
.section-label{margin:10px 0 7px}
.pass+.ask{margin-top:7px;background:transparent;color:var(--accent);box-shadow:inset 0 0 0 1px currentColor}
.ask:hover{filter:brightness(.9)}
.record{border-left:3px solid var(--accent);padding-left:11px;margin:15px 0}
.record .guest{margin-bottom:4px}
.comeback b{color:var(--accent)}
.desk-action{padding-block:0 9px}
.desk-action .all{width:100%;padding:12px 0 6px}
.desk-action p{padding-top:9px;font-size:11.5px}
@media(max-width:360px){.interviews header{font-size:28px;height:54px}.interviews .inside{padding-inline:11px}.entry i{width:29px;height:29px}.press-desk h3{font-size:23px}}
</style>
