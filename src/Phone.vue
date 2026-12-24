<script setup lang="ts">
import {computed,nextTick,onBeforeUnmount,onMounted,ref} from 'vue'
import {
  ArrowLeft, ArrowUpRight, BatteryFull, CheckCheck, ChevronRight, CloudSun,
  HardHat, Heart, MapPin, MessagesSquare, Newspaper, Pause, PhoneIncoming, PhoneCall, Pin, Radio,
  RadioTower, Signal, SignalLow, TriangleAlert, VolumeX, Wifi, X,
} from 'lucide-vue-next'
import type {session} from './session'
import {formatTime} from './core'
import {temps} from './ui'
import {broadcasts} from './broadcast'
import {callsFor,conversations,newCount,published,type Conversation} from './phone/inbox'
import ClaimCard from './phone/ClaimCard.vue'
import PledgeNote from './phone/PledgeNote.vue'
import NewsPage from './phone/NewsPage.vue'
import {frontPage,type Outlet} from './phone/newsroom'
import Portrait from './phone/Portrait.vue'
import RadioDial from './phone/RadioDial.vue'
import WeatherScene from './phone/WeatherScene.vue'
import Avatar from './family/Avatar.vue'
import FamilyChat from './family/FamilyChat.vue'
import {familyPrompt, names, unreadFamily} from './family/engine'

const props=defineProps<{s:ReturnType<typeof session>;familyFirst?:boolean}>()
const emit=defineEmits<{close:[];select:[id:string];read:[id:number]}>()
const {game,story,city,metrics:m,sound,chapter,calm}=props.s
const enabled=sound.enabled
const zones=Object.fromEntries(city.zones.map(z=>[z.id,z.name]))
const navigation=[
  {key:'chats',icon:MessagesSquare,label:'Chats',heading:'Mensajes'},
  {key:'calls',icon:PhoneCall,label:'Llamadas',heading:'Llamadas'},
  {key:'radio',icon:Radio,label:'Radio',heading:city.id==='tucuman'?'FM del Parque':'Radio local'},
  {key:'news',icon:Newspaper,label:'Prensa',heading:'Prensa local'},
] as const
type Tab=typeof navigation[number]['key']
const root=ref<HTMLDialogElement>()
const panel=ref<HTMLElement>()
const heading=ref<HTMLElement>()
const subview=ref('')
const tab=ref<Tab>('chats')
const family=computed(()=>game.value.family)
const familyOpen=computed(()=>subview.value==='family' && !!family.value)
const familyLatest=computed(()=>family.value?.entries.at(-1))
const familyUnread=computed(()=>unreadFamily(game.value))
const familyWritten=ref(0)
const prompt=computed(()=>familyPrompt(game.value))
const supplyLabels={full:'Con luz',limited:'Al 50 %',off:'Sin luz',fault:'Avería'}
const written=props.s.readId.value
const read=ref(new Set<string>())
const threads=computed(()=>conversations(game.value.messages,game.value.minute))
const active=computed(()=>threads.value.find(t=>t.key===subview.value))
const calls=computed(()=>callsFor(story,game.value))
const notices=computed(()=>game.value.messages.filter(m=>m.kind==='radio'||m.kind==='alert'||m.kind==='success').reverse())
const predictions=computed(()=>published(props.s.forecast,game.value.minute))
const paper=ref<Outlet>('hora')
const press=computed(()=>frontPage(city,story,game.value,m.value))
function selectPaper(value:Outlet){
  paper.value=value
  if(panel.value)panel.value.scrollTop=0
}
const clip=broadcasts[chapter]
const headingText=computed(()=>familyOpen.value?'La familia':subview.value==='forecast'?'Pronóstico':active.value?.title??navigation.find(t=>t.key===tab.value)!.heading)
const badges=(t:Conversation)=>read.value.has(t.key)?0:newCount(t,written)
const unread=computed(()=>threads.value.reduce((n,t)=>n+badges(t),familyUnread.value))
const crewSummary=computed(()=>m.value.freeCrews===0?'No hay equipos disponibles':
  m.value.freeCrews===1?'Una cuadrilla disponible':m.value.freeCrews+' cuadrillas disponibles')
const clock=(n:number)=>formatTime(story,n)
const claimVisible=computed(()=>game.value.claim && (
  !subview.value || active.value?.channel==='crews' ||
  active.value?.entries.some(e=>e.from===game.value.claim?.from)
))
const pledgeVisible=computed(()=>game.value.pledge&&(!subview.value||active.value?.channel==='fm'))
function markRead(){emit('read',game.value.messages.at(-1)?.id??0)}
let lastScroll=0
let lastContact=''
function focusPane(bottom=false,previous=false) {
  void nextTick(()=>{
    const target=previous?panel.value?.querySelector<HTMLElement>('[data-contact="'+CSS.escape(lastContact)+'"]'):null
    ;(target??heading.value)?.focus({preventScroll:true})
    if(panel.value)panel.value.scrollTop=previous?lastScroll:bottom?panel.value.scrollHeight:0
  })
}
function open(key:string) {
  lastScroll=panel.value?.scrollTop??0
  lastContact=key
  subview.value=key
  if(key==='family' && family.value) {
    familyWritten.value=family.value.read
    if(familyUnread.value)props.s.act({type:'family',id:'read'})
  } else if(key!=='forecast') read.value.add(key)
  focusPane(key!=='forecast' && !claimVisible.value && !pledgeVisible.value)
}
function switchTab(id:Tab) {
  if(props.familyFirst && id==='chats')markRead()
  subview.value=''
  tab.value=id
  focusPane()
}
function back() {
  if(!subview.value) {emit('close');return}
  if(props.familyFirst && familyOpen.value) markRead()
  subview.value=''
  focusPane(false,true)
}
function inspectDone() {
  markRead()
  focusPane()
}
onMounted(()=>{
  root.value?.showModal()
  if(props.familyFirst && family.value) open('family')
  else {
    focusPane()
    markRead()
  }
})
onBeforeUnmount(()=>root.value?.close())
</script>

<template>
  <dialog ref="root" aria-label="Teléfono de guardia" class="ops-phone" :class="{calm}"
    @cancel.prevent="back" @click.self="emit('close')">
    <div class="ps-screen" :class="{'in-family':familyOpen}">
      <div class="ps-status" aria-hidden="true">
        <strong>{{m.time}}</strong>
        <span class="ps-camera"></span>
        <span><VolumeX v-if="!enabled" :size="13"/><SignalLow v-if="familyOpen && family?.delay" :size="15"/><template v-else><Signal :size="15"/><Wifi :size="14"/></template><BatteryFull :size="19"/></span>
      </div>
      <header class="ps-head" :class="{inside:subview}">
        <button v-if="subview" type="button" aria-label="Volver a mensajes" @click="back"><ArrowLeft :size="20"/></button>
        <Avatar v-if="familyOpen"/>
        <Portrait v-else-if="subview" :name="active?.title??'Observatorio'"/>
        <div class="ps-title">
          <span v-if="!subview"><Pause :size="10" fill="currentColor"/> Guardia {{String(chapter+1).padStart(2,'0')}} · En pausa</span>
          <h2 ref="heading" tabindex="-1">{{headingText}}</h2>
          <small v-if="familyOpen">Mamá, Fede (tu hermano) y vos</small>
          <small v-else-if="subview">{{active?.detail??city.name}}</small>
        </div>
        <button type="button" class="ps-close" aria-label="Cerrar teléfono" @click="emit('close')"><X :size="19"/></button>
      </header>
      <div v-if="familyOpen && family" class="ps-homebar">
        <button type="button" aria-label="Ver casa en el mapa del Sur" @click="emit('select',family.zone)">
          <MapPin :size="15"/> Casa · {{zones[family.zone]}}
          <span :class="family.supply">{{supplyLabels[family.supply]}}</span><ArrowUpRight :size="14"/>
        </button>
        <span title="Vínculo familiar, independiente de la confianza pública" :aria-label="'Vínculo familiar '+family.bond+' de 100'">
          <Heart :size="14" fill="currentColor"/>Vínculo {{family.bond}}
        </span>
      </div>

      <main ref="panel" class="ps-panel" :class="{chatting:active}" tabindex="0" :aria-label="headingText">
        <template v-if="tab==='chats'">
          <ClaimCard v-if="claimVisible" :s="s" @select="emit('select',$event)" @inspected="inspectDone"/>
          <PledgeNote v-if="game.pledge&&pledgeVisible" :pledge="game.pledge"
            :minute="game.minute" :area="zones[game.pledge.zone]" :time="clock(game.pledge.due)" @select="emit('select',$event)"/>
          <template v-if="!subview||subview==='forecast'">
            <button class="ps-sky" data-contact="forecast" :disabled="!!subview" aria-label="Ver pronóstico y alertas" @click="open('forecast')">
              <WeatherScene :metrics="m"/>
              <span class="ps-degrees">{{Math.round(m.temperature)}}°</span>
              <span class="ps-wx">
                <b>{{city.name}}</b>
                <span>{{temps[m.weather]}}</span>
                <small v-if="!subview">{{predictions.length?'Ver último parte':'Ver condiciones'}}<ChevronRight :size="12"/></small>
              </span>
            </button>
          </template>
          <template v-if="!subview">
            <div class="ps-section">
              <h3>Conversaciones</h3>
              <span v-if="unread" class="ps-count">{{unread}} {{unread===1?'nuevo':'nuevos'}}</span>
              <CheckCheck v-else :size="16"/>
            </div>
            <button v-if="family && familyLatest" class="ps-row ps-family" data-contact="family"
              :class="{fresh:familyUnread}" type="button" @click="open('family')">
              <Avatar/>
              <span class="ps-preview">
                <span><strong>La familia</strong><Pin :size="12"/><small>{{prompt?'Responder':'Casa · Sur'}}</small></span>
                <span><b>{{names[familyLatest.from]}}</b> · {{familyLatest.text}}</span>
              </span>
              <span class="ps-stamp">
                <time>{{clock(familyLatest.from==='vos'?familyLatest.at:familyLatest.received)}}</time>
                <span v-if="familyUnread" class="ps-badge">{{familyUnread}}</span>
                <ChevronRight v-else :size="15"/>
              </span>
            </button>
            <button class="ps-row" v-for="thread in threads" :key="thread.key"
              :data-contact="thread.key" :class="{fresh:badges(thread)}" @click="open(thread.key)">
              <Portrait :name="thread.title"/>
              <span class="ps-preview">
                <span><strong>{{thread.title}}</strong><small v-if="thread.channel==='contact'&&thread.detail.length<=14">{{thread.detail}}</small></span>
                <span>{{thread.entries.at(-1)?.text??crewSummary}}</span>
              </span>
              <span class="ps-stamp">
                <time v-if="thread.entries.length">{{clock(thread.entries.at(-1)!.minute)}}</time>
                <span v-if="badges(thread)" class="ps-badge">{{badges(thread)}}</span>
                <ChevronRight v-else :size="15"/>
              </span>
            </button>
            <div class="ps-section"><h3>En la ciudad</h3></div>
            <button v-if="clip" type="button" class="ps-link ps-fm" @click="switchTab('radio')">
              <span class="ps-thumb"><RadioTower :size="19"/></span>
              <span><small>Radio · Apertura</small><strong>{{clip.title}}</strong></span>
              <ChevronRight :size="16"/>
            </button>
            <button type="button" class="ps-link ps-print" @click="switchTab('news')">
              <span class="ps-thumb"><Newspaper :size="19"/></span>
              <span><small>{{city.id==='tucuman'?'Prensa · Tres tapas':'Prensa local'}} · {{m.time}}</small><strong>{{press[paper].head}}</strong></span>
              <ChevronRight :size="16"/>
            </button>
          </template>

          <FamilyChat v-else-if="familyOpen" :s="s" :written="familyWritten" @replied="focusPane(true)"/>
          <template v-else-if="subview==='forecast'">
            <div class="ps-section"><h3>Partes publicados</h3><CloudSun :size="17"/></div>
            <div v-for="(entry,i) in predictions" :key="entry.at+'-'+i" class="ps-update">
              <h4>Observatorio <time>{{clock(entry.at)}}</time></h4>
              <p>{{entry.text}}</p>
            </div>
            <p v-if="!predictions.length" class="ps-empty">Todavía no hay pronósticos para esta guardia. Los partes del observatorio se publican a medida que llegan.</p>
            <p v-else class="ps-hint">Las condiciones pueden variar. Cada parte muestra la hora en que se emitió.</p>
          </template>

          <template v-else-if="active">
            <div v-if="active.channel==='crews'" class="ps-team">
              <div class="ps-section"><h3>{{crewSummary}}</h3><HardHat :size="17"/></div>
              <div v-for="c in game.crews" :key="c.id" class="ps-teamrow">
                <b>{{c.team?.name ?? 'Equipo '+c.id}}</b>
                <button v-if="c.zone" @click="emit('select',c.zone)">
                  {{zones[c.zone]}} · {{c.end-game.minute}} min <ArrowUpRight :size="14"/>
                </button>
                <span class="rest" v-else-if="c.team && c.team.restUntil>game.minute">Descansa · {{c.team.restUntil-game.minute}} min</span>
                <span class="rest" v-else-if="c.team?.limit && c.team.jobs>=c.team.limit">Sin salidas</span>
                <span v-else>Disponible</span>
              </div>
            </div>
            <div v-if="active.entries.length" class="ps-chat">
              <template v-for="(entry,i) in active.entries" :key="entry.id">
                <div v-if="entry.id>written && (!i||active.entries[i-1].id<=written)" class="ps-separator">Novedades de la guardia</div>
                <article class="ps-message" :class="[entry.kind,{mine:entry.mode&&entry.kind==='system'}]">
                  <h4 v-if="entry.from.split(' · ')[0]!==active.title"><TriangleAlert v-if="entry.kind==='alert'" :size="13"/>{{entry.from}}</h4>
                  <p>{{entry.text}}</p>
                  <small v-if="entry.sentAt!==undefined && entry.sentAt<entry.minute" class="ps-late">
                    <RadioTower :size="13"/>Escrito a las {{clock(entry.sentAt)}} · {{entry.minute-entry.sentAt}} min de demora
                  </small>
                  <footer>
                    <button v-if="entry.zone" :aria-label="'Ver '+zones[entry.zone]+' en el mapa'" @click="emit('select',entry.zone)">
                      <MapPin :size="13"/> {{zones[entry.zone]}} <ArrowUpRight :size="13"/>
                    </button>
                    <time>{{clock(entry.minute)}}</time>
                  </footer>
                </article>
              </template>
            </div>
            <button v-if="active.channel==='fm'&&clip" class="ps-link ps-fm" @click="switchTab('radio')">
              <RadioTower :size="18"/>Escuchar la apertura<ChevronRight :size="16"/>
            </button>
          </template>
        </template>
        <template v-else-if="tab==='calls'">
          <div class="ps-section"><h3>Decisiones de la guardia</h3><PhoneIncoming :size="16"/></div>
          <div v-if="!calls.length" class="ps-blank">
            <PhoneCall :size="26"/>
            <strong>Sin llamadas todavía</strong>
            <p>Cuando atiendas un llamado, acá vas a poder releer el pedido, tu respuesta y lo que pasó después.</p>
          </div>
          <details v-for="(call,i) in calls" :key="call.id" class="ps-call" :open="i===0">
            <summary>
              <Portrait :name="call.from"/>
              <span><strong>{{call.from}}</strong><small><PhoneIncoming :size="12"/>Atendida · {{clock(call.at)}}</small></span>
              <ChevronRight class="ps-fold" :size="16"/>
            </summary>
            <div class="ps-calltext">
              <h3>{{call.title}}</h3>
              <p>{{call.text}}</p>
              <div><small>Tu respuesta</small><strong>{{call.answer}}</strong><p>{{call.detail}}</p></div>
              <p>{{call.result}}</p>
            </div>
          </details>
        </template>
        <template v-else-if="tab==='radio'">
          <RadioDial :enabled="enabled" :chapter="chapter" @enable="sound.toggle()"/>
          <div class="ps-section"><h3>Partes recibidos</h3><Radio :size="17"/></div>
          <PledgeNote v-if="game.pledge" :pledge="game.pledge"
            :minute="game.minute" :area="zones[game.pledge.zone]" :time="clock(game.pledge.due)" @select="emit('select',$event)"/>
          <div v-for="entry in notices" :key="entry.id" class="ps-update" :class="[entry.kind]">
            <h4>{{entry.from}} <time>{{clock(entry.minute)}}</time></h4>
            <p>{{entry.text}}</p>
            <button v-if="entry.zone" @click="emit('select',entry.zone)"><MapPin :size="14"/>{{zones[entry.zone]}} <ArrowUpRight :size="14"/></button>
          </div>
          <p v-if="!notices.length" class="ps-empty">A la espera del primer parte de la central.</p>
        </template>
        <NewsPage v-else :s="s" :call="calls[0]" :press="press" :paper="paper" @paper="selectPaper" @select="emit('select',$event)"/>
      </main>

      <nav class="ps-nav" aria-label="Secciones del teléfono">
        <button v-for="item in navigation" :key="item.key" type="button" @click="switchTab(item.key)"
          :aria-pressed="tab===item.key" :aria-label="item.label">
          <span><component :is="item.icon" :size="20"/><i v-if="item.key==='chats'&&unread"/></span>
          {{item.label}}
        </button>
      </nav>
      <div class="ps-home" aria-hidden="true"></div>
    </div>
  </dialog>
</template>

<style scoped src="./phone/phone.css"></style>
<style scoped src="./family/phone.css"></style>
