<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, BookOpen, Check, Coffee, House, Newspaper, Radio, Star, Sunrise, X } from 'lucide-vue-next'
import type { HandOff } from './campaign'
import { summerEnding } from './finale/story'
import type { Outlet } from './phone/newsroom'
import Kiosk from './phone/Kiosk.vue'
import Masthead from './phone/Masthead.vue'
import Portrait from './phone/Portrait.vue'
import Avatar from './family/Avatar.vue'
import Dawn from './finale/Dawn.vue'
import LastBroadcast from './finale/LastBroadcast.vue'

const props = defineProps<{ history: HandOff[]; calm: boolean; soundEnabled: boolean }>()
const emit = defineEmits<{ close: []; enable: [] }>()
const ending = computed(() => summerEnding(props.history))
const parts = [
  { title: 'El amanecer', icon: Sunrise },
  { title: 'El cuaderno de Lili', icon: BookOpen },
  { title: 'Los diarios', icon: Newspaper },
  { title: 'FM del Parque', icon: Radio },
  { title: 'La familia', icon: House },
]
const active = ref(0)
const paper = ref<Outlet>('hora')
const dialog = ref<HTMLDialogElement>()
const article = ref<HTMLDivElement>()
function go(n: number) {
  if (n < 0 || n > parts.length - 1 || n === active.value) return
  active.value = n
  void nextTick(() => {
    if (article.value) article.value.scrollTop = 0
  })
}
function close() {
  dialog.value?.close()
  emit('close')
}
function key(event: KeyboardEvent) {
  if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
  event.preventDefault()
  go(active.value + (event.key === 'ArrowLeft' ? -1 : 1))
}
onMounted(() => {
  if (!ending.value) emit('close')
  else dialog.value?.showModal()
})
watch(ending, value => { if (!value) close() })
onBeforeUnmount(() => dialog.value?.close())
</script>

<template>
  <dialog v-if="ending" ref="dialog" class="summer-finale" :class="{quiet:calm}" aria-labelledby="summer-title"
    :data-outcome="ending.kind" @cancel.prevent="close" @keydown.stop="key">
    <header class="mast">
      <span class="badge"><Sunrise :size="18"/> BLACKOUT</span>
      <h2 id="summer-title">Fin del verano</h2>
      <button type="button" aria-label="Cerrar el final del verano" class="dismiss" data-finale-close @click="close"><X :size="18"/></button>
    </header>
    <nav class="chapters" aria-label="Páginas del final">
      <button v-for="(part,i) in parts" :key="i" :data-finale-go="i" type="button" :aria-label="part.title"
        :aria-current="active===i?'step':undefined" @click="go(i)">
        <component :is="part.icon" :size="16"/>
        <span>{{part.title}}</span>
      </button>
    </nav>
    <div ref="article" class="read" tabindex="0" :aria-label="parts[active].title" role="region">
      <section :key="active" class="page" :data-finale-step="active">
        <template v-if="active===0">
          <div class="sun"><Dawn :calm="calm" :offline="ending.offline"/></div>
          <div class="caption">
            <div class="stamp">15 de febrero · 06:00 <i/> San Miguel de Tucumán</div>
            <h3>{{ending.title}}</h3>
            <p>{{ending.scene}}</p>
            <div class="verdict">
              <strong v-if="ending.stars!==undefined" title="Suma de los últimos seis informes, con sus dificultades originales"><Star :size="17" fill="currentColor"/> {{ending.stars}} / 18</strong>
              <strong v-else><Check :size="17"/> 6 / 6</strong>
              <span>{{ending.fact}}</span>
            </div>
          </div>
        </template>

        <template v-else-if="active===1">
          <div class="paper-notes">
            <div class="personal">
              <Portrait name="Lili"/>
              <div><span>Enfermería · Relevo</span><h3>El cuaderno de Lili</h3></div>
            </div>
            <p>{{ending.book.intro}}</p>
            <p>{{ending.book.close}}</p>
            <div class="signed">Lili</div>
            <small>{{ending.book.checked}} de {{ending.book.total}} cuadras verificadas</small>
            <small v-if="ending.book.promises">{{ending.book.kept}} de {{ending.book.promises}} promesas cumplidas</small>
          </div>
          <div class="returns">
            <h4>Lo que quedó anotado</h4>
            <div v-for="memory in ending.memories" :key="memory.date">
              <time>{{memory.date}}</time><p>{{memory.note}}</p>
              <span v-if="memory.stars!==undefined" :aria-label="memory.stars+' de tres estrellas'">
                <Star v-for="n in 3" :key="n" :size="11" :fill="memory.stars>=n?'currentColor':'none'"/>
              </span><small v-else>{{memory.score}}/100</small>
            </div>
          </div>
        </template>

        <template v-else-if="active===2">
          <div class="news">
            <Kiosk v-model="paper"/>
            <article class="edition" :class="paper" aria-live="polite" aria-atomic="true">
              <div class="brand"><Masthead :paper="paper"/></div>
              <div class="dateline">Tucumán · 15 de febrero <span>Edición especial</span></div>
              <h3>{{ending.headlines[paper]}}</h3>
              <div class="clip">
                <div class="image"><Dawn :calm="true" :offline="ending.offline"/></div>
                <p>{{ending.news[paper]}}</p>
              </div>
              <footer>Fin de temporada · Prensa de ficción <b>{{ending.book.average}}/100 de promedio</b></footer>
            </article>
          </div>
        </template>

        <template v-else-if="active===3">
          <LastBroadcast :calm="calm" :enabled="soundEnabled" :dedication="ending.onAir" @enable="emit('enable')"/>
        </template>

        <template v-else>
          <div class="home">
            <header><Avatar/><div><h3>La familia</h3><span>Mamá, Fede y vos</span></div></header>
            <article v-for="(line,i) in ending.family" :key="i" :class="line.who" :style="{'--delay':i*95+'ms'}">
              <Avatar :who="line.who"/>
              <div><b>{{line.who==='fede'?'Fede':'Mamá'}}</b>
                <p>{{line.text}}</p><time>06:0{{i+1}}</time>
              </div>
            </article>
          </div>
          <div class="coffee">
            <Coffee :size="23"/>
            <p>Vero te alcanza el bolso.</p>
            <h3>«Andá, que te esperan.»</h3>
          </div>
        </template>
      </section>
    </div>
    <footer class="turn">
      <button class="previous" type="button" data-finale-prev aria-label="Página anterior" :disabled="active===0" @click="go(active-1)"><ArrowLeft :size="18"/></button>
      <span aria-live="polite" aria-atomic="true">{{active+1}} / {{parts.length}}<span class="progress-name"> · {{parts[active].title}}</span></span>
      <button type="button" class="gold" data-finale-next @click="active===parts.length-1?close():go(active+1)">
        {{active===parts.length-1?'Cerrar el verano':parts[active+1].title}}
        <component :is="active===parts.length-1?Check:ArrowRight" :size="17"/>
      </button>
    </footer>
  </dialog>
</template>

<style scoped>
.summer-finale{--edge:clamp(16px,3.4vw,35px);width:min(850px,100vw - 28px);max-width:none;max-height:calc(100dvh - 28px);height:min(670px,100dvh - 28px);padding:0;margin:auto;overflow:hidden;background:#0a1625;color:#f5f6fa;border:1px solid #c2d4e347;border-radius:18px;box-shadow:0 30px 120px #000c;user-select:text}
.summer-finale[open]{display:flex;flex-direction:column}
.summer-finale::backdrop{background:#040915cd;backdrop-filter:blur(9px)}
.summer-finale :focus-visible{outline-offset:-3px}
.mast,.turn,.chapters,.badge,.previous,.verdict,.verdict strong,.home header,.personal,.home article,.stamp{display:flex;align-items:center}
.mast{gap:14px;padding:10px var(--edge);background:#101f31;flex:none}
.badge,.stamp,.dateline,.paper-notes span,.returns time,.turn>span{font:500 11px/1.35 var(--mono);text-transform:uppercase;letter-spacing:.055em}
.badge,.stamp{color:var(--gold);gap:8px}
.mast h2{font:630 16px/1.3 Inter,sans-serif;letter-spacing:-.025em;border-left:1px solid #47566b;padding-left:14px}
.dismiss,.previous{margin-left:auto;width:39px;height:39px;background:#152538;border:1px solid #344356;border-radius:9px;color:#d8ecff}
.dismiss:hover,.previous:hover:enabled{background:#22394e}
.chapters{display:grid;grid-template-columns:1fr 1.35fr 1fr 1.15fr 1fr;padding:0 calc(var(--edge) - 8px);border-bottom:1px solid var(--line);flex:none}
.chapters button{color:#afc4d9;min-width:0;min-height:45px;gap:7px;font:610 12px Inter,sans-serif;border-bottom:2px solid transparent}
.chapters button:hover{color:#fff}
.chapters [aria-current]{color:#ffcf54;background:linear-gradient(0deg,#ffbf3112,transparent);border-color:currentColor}
.read{overflow-y:auto;overscroll-behavior:contain;min-height:0;flex:1;background:radial-gradient(ellipse at 85% 0%,#293b54,transparent 78%),#0b1726}
.page{min-height:100%;position:relative}
.summer-finale:not(.quiet) .page{animation:unfold .32s ease-out both}
.turn{flex:none;padding:13px var(--edge);border-top:1px solid var(--line);gap:15px}
.turn .gold{margin-left:auto}
.turn>span{color:#b9c9dd}
.previous{margin-left:0}
.previous:disabled{opacity:.35}
[data-finale-step="0"]{display:flex;align-items:flex-end;isolation:isolate;background:#0a1527}
.sun{position:absolute;inset:0 0 auto;z-index:-1;height:clamp(375px,49vw,428px);overflow:hidden}
.sun:after{content:'';position:absolute;inset:0;background:linear-gradient(0deg,#0a1527 1%,#0a152783 32%,transparent 54%),linear-gradient(65deg,#071124b5,transparent 63%)}
.caption{padding:238px var(--edge) 22px;width:100%}
.stamp{width:fit-content;font-size:11px;border-radius:4px;padding:5px 9px;background:#121e32d9;flex-wrap:wrap}
.stamp i{display:block;width:3px;height:3px;border-radius:50%;background:currentColor}
.caption h3,.coffee h3{font:800 clamp(38px,5.2vw,60px)/1.02 var(--display);letter-spacing:-.018em;text-wrap:balance;margin:9px 0}
.caption>p{font:500 clamp(14px,1.75vw,16px)/1.55 Inter,sans-serif;max-width:67ch;color:#edf1fc;text-wrap:pretty}
.verdict{gap:17px;color:#becfe2;border-top:1px solid #9db1cc34;margin-top:16px;padding-top:14px;font-size:13px}
.verdict strong{color:var(--gold);gap:7px;white-space:nowrap;font:700 15px var(--mono)}
[data-finale-step="1"],[data-finale-step="4"]{display:grid;grid-template-columns:1fr 1.2fr;align-items:center;gap:30px;padding:var(--edge)}
.paper-notes{background:linear-gradient(90deg,transparent 22px,#d38d8552 22px 24px,transparent 24px),repeating-linear-gradient(0deg,#3b698626 0 1px,transparent 1px 24px),#ffefcc;box-shadow:0 8px 38px #0005;transform:rotate(-1deg);border-radius:3px 14px 5px 4px;padding:22px 20px 24px 35px;color:#233955}
.personal{gap:10px;margin-bottom:14px}
.paper-notes h3{font:700 22px/1.1 Georgia,serif;letter-spacing:-.025em}
.paper-notes p,.signed{font:italic 17px/24px Georgia,serif;margin-top:12px}
.signed{text-align:right;padding-right:17%;font-size:25px;color:#1e547c;transform:rotate(-5deg)}
.paper-notes small{display:block;font:570 12px/1.55 Inter,sans-serif}
.returns h4{font:710 25px/1.2 var(--display);margin:0 0 12px}
.returns>div{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;border-top:1px solid var(--line);min-height:53px;padding:9px 0;font-size:13px;color:#e1eaf3}
.returns time{color:#99b7cd;font-size:10px}
.returns span{display:flex;gap:1px;color:#ffc54b}
.news{margin:auto;padding:18px var(--edge);max-width:780px}
.edition{color:#183852;background:#fbf2de;padding:0 23px 15px;border-radius:4px;overflow:hidden}
.brand{text-align:center;padding:10px 16px 13px;font-size:clamp(23px,5vw,43px);border-bottom:2px solid}
.dateline,.edition footer{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;padding:8px 0 6px;font-size:10px;border-bottom:1px solid #3c56754d}
.edition h3{font:750 clamp(27px,3.9vw,37px)/1.02 Georgia,serif;letter-spacing:-.03em;margin:13px 0 17px;text-wrap:pretty}
.clip{display:grid;grid-template-columns:1.1fr 1fr;gap:18px;align-items:center}
.image{overflow:hidden;border-radius:3px;height:135px}
.clip p{font:520 15px/1.5 Inter,sans-serif;color:#303849}
.edition footer{margin-top:12px;font-size:12px;border:0;border-top:1px solid #3c56754d}
.vereda{color:#102a29;background:white}
.arde{color:#8e1820;background:#fff8ed}
.vereda .brand,.arde .brand{margin-inline:-23px;background:#00464f;border-bottom:3px solid #11bb9b}
.vereda h3{font:820 clamp(25px,3.3vw,34px)/1.05 Inter,sans-serif;letter-spacing:-.045em}
.arde .brand{background:#c00;border-color:#ffdc20}
.arde h3{font:840 clamp(30px,4.5vw,43px)/1 var(--display)}
[data-finale-step="4"]{grid-template-columns:1.3fr 1fr;background:radial-gradient(ellipse at bottom right,#1e5349,transparent 76%)}
.home{border:1px solid #a1efcf2e;overflow:hidden;border-radius:19px;background:#0e2527 url("./family/patio.svg") repeat;background-size:195px;box-shadow:0 11px 30px #0005;padding-bottom:9px}
.home header{padding:11px 17px;background:#173934;gap:10px;margin-bottom:12px}
.home header span{font-size:11px;color:#98d6c7}
.home-avatar{width:36px;height:36px;border-radius:50%;overflow:hidden}
.home article{padding:0 13px 9px;gap:8px;align-items:flex-start}
.home article div{padding:8px 11px 7px;background:#203c3e;border-radius:2px 13px 13px 13px;font-size:13px;line-height:1.38}
.home article b{font-size:12px;color:#ffbaaf}
.home article.fede b{color:#8ecbff}
.home article p{margin-top:3px;display:inline}
.home article b{display:block}
.home article time{font:500 10px var(--mono);float:right;margin:6px 0 0 9px;color:#a6c4be}
.summer-finale:not(.quiet) .home article{animation:unfold .32s ease-out var(--delay) both}
.coffee{color:#f1fff6}
.coffee svg{color:var(--gold);margin-bottom:8px}
.coffee p{color:#b0d4ca}
.coffee h3{font-size:clamp(32px,4.5vw,50px)}
@keyframes unfold{from{opacity:.25;transform:translateY(5px)}to{opacity:1;transform:none}}
@media(max-width:730px){
  .chapters{grid-template-columns:repeat(5,1fr)}
  .chapters span,.progress-name{display:none}
  .chapters button{min-height:41px}
  .chapters button svg{width:19px;height:19px}
  [data-finale-step="1"],[data-finale-step="4"]{grid-template-columns:1fr;gap:19px;align-content:center}
  .paper-notes h3{font-size:24px}
  .clip{grid-template-columns:1fr;gap:12px}
  .image{height:clamp(93px,31vw,150px)}
  .sun{height:clamp(215px,53dvh,510px)}
  .sun :deep(svg){width:max(100%,96dvh);margin-left:min(0px,69% - 66.24dvh)}
  [data-finale-step="0"]{align-items:center}
  .caption{padding-top:clamp(152px,36dvh,355px)}
  .verdict{flex-direction:column;align-items:flex-start;gap:6px}
  .coffee{display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center}
  .coffee h3{grid-column:1/-1}
  .coffee svg{margin-bottom:0}
}
@media(max-width:520px){
  .summer-finale{width:100vw;height:100dvh;max-height:100dvh;border-radius:0;border:0;--edge:15px}
  .mast{padding-block:7px;gap:9px}
  .mast h2{font-size:14px;padding-left:9px}
  .badge,.paper-notes span,.turn>span,.stamp{font-size:10px}
  .turn{padding:10px var(--edge) max(10px,env(safe-area-inset-bottom));gap:10px}
  .turn .gold{font-size:13px;padding:0 12px;gap:7px}
  .edition{padding:0 14px 11px}
  .news{padding:14px 12px}
  .dateline{font-size:9px}
  .clip p{font-size:14px}
  .vereda .brand,.arde .brand{margin-inline:-14px}
  .home article{padding-inline:9px}
  .home article div{font-size:12.5px}
  .home-avatar{width:31px;height:31px}
  .paper-notes{transform:none}
}
@media(max-height:520px){
  .mast{padding-block:4px}
  .chapters button{min-height:34px}
  .turn{padding-block:7px}
}
@media(prefers-reduced-motion:reduce){
  .summer-finale .page,.summer-finale .home article{animation:none!important}
}
</style>
