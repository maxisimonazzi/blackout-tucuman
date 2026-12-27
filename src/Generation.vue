<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ArrowUpRight, Check, CircleCheck, Droplets, Factory, Gauge, Pause, RadioTower, Waves, X, Zap } from 'lucide-vue-next'
import { HYDRO, formatTime, type HydroPlan } from './core'
import { decimal, signed } from './ui'
import type { session } from './session'
import Province from './power/Province.vue'
import { distribution } from './power/distribution'

const props = defineProps<{s: ReturnType<typeof session>}>()
const emit = defineEmits<{close: []}>()
const { engine, game, story, metrics: m, act, calm } = props.s
const dialog = ref<HTMLDialogElement>()
const heading = ref<HTMLElement>()
const selected = ref<HydroPlan>()
const flow = computed(() => distribution(story,game.value,m.value,engine.grid(game.value)?.injection ?? 0))
const hydro = computed(() => game.value.sources?.hydro)
const remaining = computed(() => Math.max(0,(hydro.value?.until ?? 0)-game.value.minute))
const plans = computed(() => (['peak','steady'] as const).map(plan => ({
  id: plan, ...HYDRO[plan], label: plan === 'peak' ? 'Pico' : 'Sostén',
  preview: engine.preview(game.value,{type:'hydro',plan}),
})))
const proposal = computed(() => plans.value.find(p=>p.id===selected.value && p.preview.ok))
const until = (minutes: number) => formatTime(story,game.value.minute + minutes)
const commonBlock = computed(() => !plans.value[0].preview.ok && plans.value[1].preview.reason===plans.value[0].preview.reason ? plans.value[0].preview.reason : '')
function request() {
  if (!proposal.value) return
  act({type:'hydro',plan:proposal.value.id})
  selected.value=undefined
}
function close(){emit('close')}
onMounted(()=>{
  dialog.value?.showModal()
  heading.value?.focus({preventScroll:true})
})
onBeforeUnmount(()=>dialog.value?.close())
</script>

<template>
  <dialog ref="dialog" class="source" aria-labelledby="source-label" @cancel.prevent="close" @keydown.esc.stop.prevent="close" @click.self="close">
    <section>
      <header>
        <div>
          <div class="eyebrow"><RadioTower :size="14"/>Despacho regional</div>
          <h2 id="source-label" ref="heading" tabindex="-1">Origen de la energía</h2>
        </div>
        <span class="clock"><Pause :size="12"/>{{m.time}} <span>· Pausa</span></span>
        <button class="icon" type="button" aria-label="Cerrar origen de la energía" @click="close"><X :size="18"/></button>
      </header>
      <div class="scroll">
        <div class="balance">
          <div><small>Disponible</small><b>{{decimal(m.available)}} <i>MW</i></b></div>
          <div><small>En uso</small><b>{{decimal(m.load)}} <i>MW</i></b></div>
          <div :class="m.margin < 0 ? 'bad' : 'ok'"><small>{{m.margin<0?'Déficit':'Margen'}}</small><b>{{signed(m.margin)}} <i>MW</i></b></div>
        </div>
        <div class="columns">
          <div class="map">
            <Province :flow="flow" :calm="calm"/>
            <div class="legend">
              <span><Factory :size="14"/> Térmica</span>
              <span><Waves :size="14"/> Hidroeléctrica</span>
              <span><RadioTower :size="14"/> Interconexión</span>
            </div>
          </div>
          <div class="ledger">
            <h3><RadioTower :size="17"/>Enlace de El Bracho <span :class="['status',!flow.supply?'bad':flow.supply<m.demand?'warn':'ok']">{{flow.status}}</span></h3>
            <p v-if="!flow.supply">El enlace está fuera de servicio. {{game.grid?'Solo el grupo local puede alimentar su rama hasta que llegue el primer cupo.':'Aunque haya centrales generando, la ciudad debe esperar el primer cupo regional.'}}</p>
            <p v-else>Por el enlace llegan {{decimal(flow.link)}} MW de la térmica El Bracho y de la red nacional. Sumamos Independencia y las tres hidroeléctricas al cupo de la ciudad.</p>
            <dl>
              <div><dt>Cupo regional</dt><dd>{{decimal(flow.supply)}} MW</dd></div>
              <div><dt>Acuerdos de la guardia</dt><dd>{{signed(flow.agreements)}} MW</dd></div>
              <div><dt>Refuerzo hidroeléctrico</dt><dd>{{signed(flow.boost)}} MW</dd></div>
              <div v-if="game.grid"><dt>Grupo local</dt><dd>{{signed(flow.local)}} MW</dd></div>
              <div v-if="flow.mobile"><dt>Grupo móvil</dt><dd>{{
                !flow.mobile.active ? game.minute<flow.mobile.from?'Reservado · '+formatTime(story,flow.mobile.from):'Retirado'
                  : (flow.mobile.mw?'+'+flow.mobile.mw+' MW':flow.mobile.service==='water'?'Bombas':'Hospital')+' · '+(flow.mobile.until-game.minute)+' min'
              }}</dd></div>
              <div class="sum"><dt>Disponible en la ciudad</dt><dd data-total>{{decimal(flow.total)}} MW</dd></div>
            </dl>
          </div>
          <div class="reserve">
            <h3><Droplets :size="18"/>Reserva hidroeléctrica <span class="status">{{hydro ? remaining?'En curso':'Usada' : '5 MWh'}}</span></h3>
            <template v-if="!hydro">
              <p>Un pedido por guardia. Elegí un pico para reconectar o sostené el margen durante una hora.</p>
              <div class="plans">
                <button v-for="p in plans" :key="p.id" type="button" :disabled="!p.preview.ok" :aria-pressed="selected===p.id" :data-hydro="p.id" @click="selected=p.id">
                  <strong><component :is="p.id==='peak'?Zap:Gauge" :size="15"/>{{p.label}}<Check v-if="selected===p.id" :size="14"/></strong>
                  <b>{{p.mw}} MW <small>· {{p.minutes}} min</small></b>
                  <small v-if="p.preview.ok">Margen {{signed(p.preview.margin)}} MW</small>
                  <small v-else-if="!commonBlock">{{p.preview.reason}}</small>
                </button>
              </div>
              <p v-if="commonBlock" class="block">{{commonBlock}}</p>
              <button v-else type="button" class="gold" data-hydro-confirm :disabled="!proposal" @click="request">
                <template v-if="proposal">Pedir {{proposal.mw}} MW hasta las {{until(proposal.minutes)}}<ArrowUpRight :size="16"/></template>
                <template v-else>Elegí un refuerzo</template>
              </button>
            </template>
            <div v-else class="receipt" role="status">
              <strong><CircleCheck :size="17"/>{{remaining?'Refuerzo autorizado':'Cupo utilizado'}}</strong>
              <p>{{HYDRO[hydro.plan].mw}} MW de {{formatTime(story,hydro.at)}} a {{formatTime(story,hydro.until)}}.</p>
              <template v-if="remaining">
                <progress :max="HYDRO[hydro.plan].minutes" :value="remaining" :aria-label="remaining+' minutos restantes'"/>
                <p>Quedan {{remaining}} min. Con la carga actual, al retirarlo el margen sería de <b>{{signed(m.margin-flow.boost)}} MW</b>.</p>
              </template>
              <p v-else>Vas a recibir un cupo nuevo en la próxima guardia.</p>
              <button type="button" class="gold" @click="close">Volver al tablero</button>
            </div>
          </div>
        </div>
        <p class="foot">Los valores muestran potencia aportada a la partida. La capacidad real de las centrales y las conexiones pueden ser distintas.</p>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
.source{position:fixed;inset:0;width:min(938px,calc(100vw - 28px));max-width:none;max-height:none;border:1px solid #3c4f5e;border-radius:17px;margin:auto;padding:0;color:var(--text);background:#0c1722;overflow:hidden;font:500 13px/1.45 Inter,sans-serif}
.source::backdrop{background:rgba(1,8,14,.76);backdrop-filter:blur(5px)}
.source section{display:flex;flex-direction:column;max-height:calc(100vh - 30px);max-height:calc(100dvh - 30px)}
header,.clock,h3,.legend,.legend span,.plans strong,.receipt strong{display:flex;align-items:center;gap:8px}
header{padding:16px 22px;background:#142230;border-bottom:1px solid var(--line)}
h2{margin-top:4px;font-size:24px;line-height:1.1;letter-spacing:-.8px;outline:none}
.clock{margin-left:auto;font:500 12px var(--mono);color:#cecfd2;padding-right:8px}
.scroll{min-height:0;overflow:auto;overscroll-behavior:contain;padding:16px 22px 14px}
.balance{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px}
.balance div{display:flex;align-items:center;justify-content:space-between;gap:5px;background:#192936;border-radius:9px;padding:9px 12px}
.balance small{font-size:12px;color:#c2d0dc}
.balance b{font:600 18px var(--mono);letter-spacing:-.45px}
.balance i{font:500 12px var(--mono)}
.columns{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:15px 19px}
.map,.reserve,.ledger{border-radius:12px;border:1px solid var(--line);min-width:0}
.map{grid-column:1;grid-row:1/3;display:flex;flex-direction:column;justify-content:center;overflow:hidden;background:#0a1620}
.legend{justify-content:center;gap:15px;font-size:11px;color:#c0d1dc;padding:10px 0;flex-wrap:wrap}
.legend span{gap:5px}.legend span:nth-child(1) svg{color:#ffc268}.legend span:nth-child(2) svg{color:#74d6fa}.legend span:nth-child(3) svg{color:#c1b3ff}
.ledger,.reserve{background:#111f2b;padding:15px 17px}
h3{font-size:15px;letter-spacing:-.28px;line-height:1.28}
h3 svg{color:var(--green)}.reserve h3 svg{color:#74d6fa}
.status{margin-left:auto;font:500 11px var(--mono);white-space:nowrap;padding:4px 7px;border-radius:4px;background:#d2eaff0b;color:#8ed8ff}
.ok{color:var(--green)}.warn,.block{color:var(--gold)}
p{margin:7px 0 0;color:#bbcad7;font-size:12px;line-height:1.47}
dl{margin:9px 0 0;font-size:12px}
dl div{display:flex;align-items:center;justify-content:space-between;gap:5px;margin:4px 0}
dt{color:#becedc}
dd{margin:0;font:500 12px var(--mono);white-space:nowrap}
.sum{border-top:1px solid var(--line);margin:8px 0 0;padding-top:8px;font-weight:700}
.sum dt{color:var(--text)}
.sum dd{color:var(--green);font-size:14px}
.plans{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:11px}
.plans button{display:flex;align-items:start;justify-content:start;flex-direction:column;gap:4px;padding:10px 11px;border-radius:9px;border:1px solid #4b5d71;background:#182a3b;text-align:left;font-weight:550}
.plans button:hover:not(:disabled){border-color:#8fa9c1}
.plans button:disabled{opacity:.73;background:#16232f}
.plans button[aria-pressed=true]{border-color:var(--gold);background:#343023}
.plans strong{color:#b7e4ff;font-size:12px;gap:5px;width:100%}
.plans strong svg+svg{margin-left:auto}
.plans button[aria-pressed=true] strong{color:var(--gold)}
.plans b{font-size:15px}.plans small{font-size:11px;color:#b8cad9;font-weight:510}
.gold{width:100%;margin-top:11px;font-size:13px;padding:0 7px}
.gold:disabled{color:#a4b7c9;background:#263541}
.receipt{margin-top:14px}
.receipt strong{color:var(--green);font-size:14px}
.receipt b{color:#fff}
progress{margin-top:14px;width:100%;height:9px;accent-color:#72ccff}
.foot{margin:12px auto 0;color:#a1b2c2;font-size:11px;text-align:center}
@media(max-width:850px){
  .columns{grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:10px}
  .ledger,.reserve{padding:12px}
  .balance div{flex-direction:column;gap:1px}
}
@media(max-width:750px){
  .source{width:min(490px,100vw);border-radius:12px}
  .source section{max-height:calc(100vh - 6px);max-height:calc(100dvh - 6px)}
  header{padding:13px}
  h2{font-size:20px}.eyebrow{font-size:10px}
  .clock span{display:none}
  .scroll{padding:11px 12px 18px}
  .columns{display:flex;flex-direction:column}
  .map{order:1}.reserve{order:2}.ledger{order:3}
  .balance{gap:5px;margin-bottom:10px}.balance div{padding:7px 1px}
  .balance b{font-size:15px;white-space:nowrap}.balance i{font-size:10px}.balance small{font-size:11px}
  .legend{gap:9px;font-size:10px}.legend span{gap:3px}
}
@media(max-width:365px){
  .clock{padding:0;gap:3px;font-size:11px}h2{font-size:18px}
  .scroll{padding-inline:8px}.balance b{font-size:13px}.legend{gap:6px}.legend svg{width:12px}
  .status{font-size:10px}.reserve,.ledger{padding:12px 10px}
  .plans button{padding:9px 8px}.plans b{font-size:14px}.gold{font-size:12px}
}
</style>
