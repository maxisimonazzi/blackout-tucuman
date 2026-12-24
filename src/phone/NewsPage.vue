<script setup lang="ts">
import {computed,ref} from 'vue'
import {ArrowUpRight, MapPin, MessagesSquare, MicVocal, History, Newspaper} from 'lucide-vue-next'
import type {session} from '../session'
import {formatTime} from '../core'
import {count} from '../ui'
import {claimNote,type Call} from './inbox'
import type {frontPage,Outlet} from './newsroom'
import {callHeadline} from './vereda'
import Cartoon from './Cartoon.vue'
import Kiosk from './Kiosk.vue'
import Masthead from './Masthead.vue'
import PressDesk from './PressDesk.vue'
import {readers} from './readers'
import {column} from './column'
import Panorama from '../street/Panorama.vue'
import {scene} from '../street/model'

const props=defineProps<{s:ReturnType<typeof session>;call?:Call;paper:Outlet;press:ReturnType<typeof frontPage>}>()
const emit=defineEmits<{paper:[paper:Outlet];select:[zone:string]}>()
const {story,city,game,metrics:m}=props.s
const local=city.id==='tucuman'
const tabs=[{name:'Portada',icon:Newspaper},{name:'Entrevistas',icon:MicVocal},{name:'Archivo real',icon:History}]
const desk=ref(0)
const picker=ref<HTMLDivElement>()
function changeDesk(index:number){
  desk.value=index
  if(picker.value?.parentElement)picker.value.parentElement.scrollTop=0
}
const comments=computed(()=>readers(city,game.value,props.press.zone))
const feature=computed(()=>column(city,game.value,m.value,props.paper))
const lead=computed(()=>props.press[props.paper])
const notice=computed(()=>game.value.messages.slice().reverse().find(msg=>msg.kind==='alert'||msg.kind==='success'))
const sector=computed(()=>city.zones.find(z=>z.id===props.press.zone))
const photo=computed(()=>sector.value&&scene(game.value,m.value,story.start,sector.value.id))
const clock=(at:number)=>formatTime(story,at)
const strap={hora:'De la redacción',vereda:'En la calle',arde:'Lo que se habla'}
const action={hora:'Decisiones de la central',vereda:'Bajo la lupa',arde:'¡Mirá lo que decidieron!'}
const claim=computed(()=>game.value.claim)
const area=(id:string)=>city.zones.find(z=>z.id===id)?.name
const credit=computed(()=>local&&photo.value?.place==='home'?'Pasaje del Sur':photo.value?.short)
const waits=computed(()=>city.zones.map(z=>({
  ...z,minutes:game.value.zones[z.id].outage,mode:game.value.zones[z.id].mode
})).sort((a,b)=>b.minutes-a.minutes||m.value.zones[a.id].fraction-m.value.zones[b.id].fraction).slice(0,3))
const waitText=(minutes:number)=>minutes.toLocaleString('es-AR',{maximumFractionDigits:1})+' min'
</script>

<template>
  <div v-if="local" class="press-picker" ref="picker">
    <Kiosk v-if="desk!==2" :model-value="paper" @update:model-value="emit('paper',$event)"/>
    <div class="desk-tabs" role="group" aria-label="Secciones de prensa">
      <button v-for="(t,i) in tabs" :key="t.name" type="button" :aria-pressed="desk===i" :data-desk="i" @click="changeDesk(i)">
        <component :is="t.icon" :size="13"/>{{t.name}}
      </button>
    </div>
  </div>
  <PressDesk v-if="desk" :s="s" :archive="desk===2" :paper="paper" @top="changeDesk(desk)" @home="changeDesk(0)"/>
  <article v-else class="paper" :class="paper" :data-topic="press.topic">
    <div class="ph-edition">
      <span>{{city.name}} · {{m.day?'Madrugada':story.date}}</span>
      <b>Edición {{m.time}}</b>
    </div>
    <div v-if="!local" class="mast">{{city.name}}</div>
    <div v-else class="mast"><Masthead :paper="paper"/></div>
    <div class="headline" aria-live="polite">
      <div class="section"><span>{{lead.section}}</span></div>
      <h3>{{lead.head}}</h3>
      <p v-if="paper==='hora'">{{lead.body}}</p>
    </div>
    <button v-if="photo&&sector" class="coverage" type="button" :aria-label="'Ubicar '+sector.name+' en el mapa'" @click="emit('select',sector.id)">
      <Panorama :scene="photo" :calm="true" :paused="true"/>
      <span><MapPin :size="13"/>{{credit}}<b>Ver zona <ArrowUpRight :size="13"/></b></span>
    </button>
    <p v-if="paper!=='hora'">{{lead.body}}</p>
    <div class="facts">
      <span><strong>{{count(m.users-m.offline)}}</strong>con servicio</span>
      <span><strong>{{count(m.offline)}}</strong>sin luz</span>
      <span><strong>{{m.freeCrews}}</strong>móviles libres</span>
    </div>
    <section v-if="paper==='arde'&&comments.length" class="story comment-feed">
      <h4><MessagesSquare :size="15"/> La tribuna de los lectores</h4>
      <div v-for="post in comments" :key="post.alias">
        <strong>{{post.alias}}</strong><small>{{post.place}}</small>
        <p>{{post.text}}</p>
      </div>
    </section>
    <section v-if="call" class="story decision">
      <h4>{{action[paper]}} · {{clock(call.at)}}</h4>
      <h3>{{callHeadline(paper,city.id,story.id,call)}}</h3>
      <p><strong>{{call.from}}.</strong> «{{call.result}}»</p>
    </section>
    <details v-if="local" :key="paper" class="feature">
      <summary>
        <span>El pase de factura · Crónica de ficción</span>
        <strong>{{feature.title}}</strong>
        <b class="show">Leer nota</b><b class="hide">Cerrar nota</b>
      </summary>
      <p v-for="(line,i) in feature.paragraphs" :key="i">{{line}}</p>
      <button type="button" class="open-desk" @click="changeDesk(1)"><MicVocal :size="15"/>Qué dicen las empresas y el Gobierno <ArrowUpRight :size="15"/></button>
    </details>
    <section v-if="game.pledge&&!['promise','missed','kept'].includes(press.topic)" class="story">
      <h4>La palabra en FM · {{area(game.pledge.zone)}}</h4>
      <p>{{game.pledge.status==='pending'?'El compromiso es recuperar la luz a pleno a las '+clock(game.pledge.due)+'.':
        'A las '+clock(game.pledge.due)+(game.pledge.status==='kept'?' se cumplió el compromiso.':' faltaba luz. La central no cumplió.')}}</p>
    </section>
    <section v-if="claim" class="story">
      <h4>{{strap[paper]}} · {{area(claim.zone)}}</h4>
      <p>{{claimNote(claim,game)}}</p>
    </section>
    <section v-if="paper==='hora'" class="story reserves">
      <h4>Las reservas de la ciudad</h4>
      <div v-for="item in [{label:'Agua',level:game.water},{label:'Hospital',level:game.hospital}]" :key="item.label">
        <b>{{item.label}}</b><span><i :style="{width:item.level+'%'}"></i></span>{{Math.floor(item.level)}} %
      </div>
    </section>
    <section v-else-if="paper==='vereda'" class="story waiting">
      <h4>El reparto de los cortes</h4>
      <h3>{{waits[0].minutes?'¿Qué barrios esperaron más?':'¿Cómo arranca la guardia?'}}</h3>
      <button v-for="z in waits" type="button" :key="z.id" @click="emit('select',z.id)">
        <strong>{{z.name}}</strong><span>{{z.mode==='full'?'Con luz':z.mode==='off'?'Sin luz':'Al 50 %'}}</span>
        <b>{{waitText(z.minutes)}}</b><ArrowUpRight :size="13"/>
      </button>
      <small>Tiempo acumulado por sector. Un minuto al 50 % cuenta como medio minuto de corte.</small>
    </section>
    <section class="story">
      <h4>El humor de la cuadra</h4>
      <Cartoon :city-id="city.id" :story-id="story.id" :metrics="m"/>
    </section>
    <section v-if="notice" class="story">
      <h4>Último parte · {{clock(notice.minute)}}</h4>
      <p><strong>{{notice.from}}.</strong> {{notice.text}}</p>
    </section>
    <button v-if="local" type="button" class="open-desk" @click="changeDesk(1)"><MicVocal :size="16"/>Entrevistas de guardia<ArrowUpRight :size="15"/></button>
    <footer>Medio ficticio de BLACKOUT · Edición ilustrada</footer>
  </article>
</template>

<style scoped>
.press-picker{position:sticky;top:0;background:var(--ph-page);padding-bottom:9px;z-index:3}
.press-picker .kiosk{margin-bottom:4px}
.desk-tabs{display:flex;justify-content:space-between;gap:2px}
.desk-tabs button{display:flex;align-items:center;gap:5px;padding:6px 4px 8px;flex:auto;color:#bccee0;font:580 11px/1.3 Inter,sans-serif;border-bottom:2px solid #26394b}
.desk-tabs button[aria-pressed=true]{color:#ffd469;border-color:currentColor}
.desk-tabs button:hover{color:white}
.comment-feed h4,.open-desk{display:flex;align-items:center;gap:7px}
.comment-feed>div{font:550 12px/1.45 Inter,sans-serif;border-left:3px solid #df3835;background:#f4eee9;padding:8px 10px;margin-top:6px}
.comment-feed small{font-weight:500;color:#606266;margin-left:7px}
.comment-feed p{padding-top:3px}
.open-desk{font:690 12px/1.25 Inter,sans-serif;justify-content:center;margin-top:16px;border:1px solid var(--edge);border-radius:5px;width:100%;min-height:40px}
.open-desk:hover{background:#16395a0a}
.feature{border-block:1px solid var(--edge);padding:13px 0;margin:14px 0}
.feature summary{cursor:pointer;list-style:none}
.feature summary::-webkit-details-marker{display:none}
.feature span{display:block;color:var(--accent);text-transform:uppercase;font:600 10px/1.4 var(--mono)}
.feature strong{display:block;font-size:19px;letter-spacing:-.03em;line-height:1.13;margin:6px 0 4px}
.feature b{color:var(--accent);text-decoration:underline;text-underline-offset:2px;font:650 12px/1.6 Inter,sans-serif}
.feature .hide,.feature[open] .show{display:none}
.feature[open] .hide{display:inline}
.feature p{margin-top:10px}
.paper{--ink:#122e47;--accent:#8b462c;--edge:#132e4759;color-scheme:light;background:#f4f0e4;color:var(--ink);padding:12px 15px 16px;border-radius:10px;font-family:Georgia,serif;overflow:hidden}
.ph-edition,.facts{display:flex;align-items:center;justify-content:space-between;gap:5px}
.ph-edition,.section,.story h4,footer{font:500 10px/1.3 var(--mono);letter-spacing:.038em;text-transform:uppercase}
.ph-edition{color:var(--ink);font-size:9px}
.mast{padding:10px 0 11px;color:#0d669f;font:900 35px/1 Georgia,serif;text-align:center;border-bottom:4px double;margin-bottom:13px;white-space:nowrap}
.section,.story h4{color:var(--accent);margin-bottom:6px;font-weight:700}
.paper h3{font-size:26px;line-height:1.045;letter-spacing:-.032em;text-wrap:pretty;margin-bottom:9px;overflow-wrap:anywhere}
.paper p{font:450 13px/1.5 Inter,sans-serif;color:#293038}
.coverage{position:relative;display:block;width:100%;aspect-ratio:2.3;isolation:isolate;margin:12px 0;overflow:hidden;color:white;background:#123344}
.coverage:focus-visible{outline:3px solid var(--accent)}
.coverage>span{position:absolute;left:0;bottom:0;right:0;display:flex;align-items:center;text-align:left;gap:4px;font:550 11px/1.2 Inter,sans-serif;padding:28px 10px 8px;background:linear-gradient(0deg,#040b14f5,#040b14b5 41%,transparent)}
.coverage b{display:flex;align-items:center;gap:2px;margin-left:auto;font-weight:620}
.coverage:hover b{text-decoration:underline}
.facts{border-block:1px solid var(--edge);padding:9px 0;margin:12px 0}
.facts span{flex:1;font:500 10.5px/1.26 Inter,sans-serif;text-align:center}
.facts span+span{border-left:1px solid var(--edge);padding:0 2px}
.facts strong{font-size:16px;display:block;line-height:1.45;font-weight:760;letter-spacing:-.04em}
.story h3{font-size:20px;margin-bottom:6px}
.story+.story,footer{margin-top:15px;border-top:1px solid var(--edge);padding-top:13px}
.reserves>div,.waiting button{width:100%;display:flex;align-items:center;gap:8px;min-height:28px;font:550 12px/1.4 Inter,sans-serif;font-variant-numeric:tabular-nums}
.reserves b{min-width:58px}
.reserves span{flex:1;height:6px;background:#d3d5cb}
.reserves i{display:block;height:100%;background:#275378}
.waiting button{border-bottom:1px solid #d6dfed;min-height:34px}
.waiting strong{min-width:70px;text-align:left}
.waiting button:hover{color:#056451;background:#e9fbf5}
.waiting button span{color:#4b5766}
.waiting button b{margin-left:auto}
.waiting small{display:block;line-height:1.4;color:#485463;margin-top:7px}
footer{text-align:center;font-size:9px}
.vereda{--ink:#242627;--accent:#007770;background:white;font-family:Inter,sans-serif}
.vereda .mast,.arde .mast{margin:9px -15px 13px;border:none;height:58px;display:flex;justify-content:center;align-items:center}
.vereda .mast{background:#00464f;font-size:36px;border-bottom:5px solid #07585f}
.vereda .section{display:flex;gap:8px;align-items:center;letter-spacing:.075em}
.vereda .section:before{content:'';width:7px;height:7px;border-radius:50%;background:#089688}
.vereda h3{font-weight:765;letter-spacing:-.036em;line-height:1.09}
.vereda .coverage{border-radius:5px}
.vereda .facts{border:none;background:#e4f9f1;border-radius:5px}
.arde{--ink:#161514;--accent:#b31317;--edge:#1b1b1b55;background:#fffcf7;font-family:Inter,sans-serif}
.arde .mast{background:#c00000;color:white;font:700 37px/1 Georgia,serif}
.arde .section span{background:#ffda10;display:inline-block;font:870 11px/1.1 Inter,sans-serif;letter-spacing:.03em;transform:skewX(-7deg);color:#161616;padding:5px 8px}
.arde h3{font:700 31px/.99 var(--display);letter-spacing:-.018em}
.arde .story h3{font-size:24px;line-height:1.04}
.arde .facts strong{color:var(--accent)}
.arde .coverage{margin:11px 0 9px}
@media(max-width:355px){
 .desk-tabs button{gap:3px;padding-inline:2px;font-size:10.5px}
 .desk-tabs button svg{display:none}
 .arde .mast{font-size:32px}
}
@media(max-width:365px){
 .paper{padding:11px 12px}
 .vereda .mast,.arde .mast{margin-inline:-12px}
 .hora .mast{font-size:29px}
 .ph-edition{font-size:8px}
 .paper .headline h3{font-size:23px}
 .arde .headline h3{font-size:27px}
 .facts span{font-size:9px}
}
</style>
