<script setup lang="ts">
import {computed} from 'vue'
import type {session} from '../session'
import {formatTime} from '../core'
import {count} from '../ui'
import {headline, type Call} from './inbox'
import {pressTitle} from './vereda'
import Cartoon from './Cartoon.vue'

const props=defineProps<{s:ReturnType<typeof session>;call?:Call}>()
const {story,city,game,metrics:m}=props.s
const lead=computed(()=>headline(city,game.value,m.value))
const notice=computed(()=>game.value.messages.slice().reverse().find(msg=>msg.kind==='alert'||msg.kind==='success'))
</script>

<template>
  <article class="paper">
    <div class="ph-edition"><span>{{city.name}} · {{m.day?'Madrugada':story.date}}</span><b>Edición {{m.time}}</b></div>
    <div class="mast">La Vereda</div>
    <div class="section">Crónica de la ciudad</div>
    <h3>{{lead.head}}</h3>
    <p>{{lead.body}}</p>
    <div class="facts">
      <span><strong>{{count(m.users-m.offline)}}</strong>con servicio</span>
      <span><strong>{{Math.floor(game.water)}} %</strong>agua disponible</span>
      <span><strong>{{m.freeCrews}}</strong>equipos libres</span>
    </div>
    <section v-if="call" class="story">
      <h4>{{call.from}} · {{formatTime(story,call.at)}}</h4>
      <h3>{{pressTitle(city.id,story.id,call)}}</h3>
      <p>«{{call.result}}»</p>
    </section>
    <section class="story">
      <h4>El humor de la cuadra</h4>
      <Cartoon :city-id="city.id" :story-id="story.id" :metrics="m"/>
    </section>
    <section v-if="notice" class="story">
      <h4>Último parte · {{formatTime(story,notice.minute)}}</h4>
      <p><strong>{{notice.from}}.</strong> {{notice.text}}</p>
    </section>
    <footer>Diario ficticio de BLACKOUT</footer>
  </article>
</template>

<style scoped>
.paper{color-scheme:light;background:#f2edde;color:#1d2931;padding:14px 16px;border-radius:14px;font-family:Georgia,serif}
.ph-edition,.facts{display:flex;align-items:center;justify-content:space-between;gap:5px}
.ph-edition,.section,.story h4,footer{font:500 10px/1.3 var(--mono);letter-spacing:.045em;text-transform:uppercase}
.ph-edition{color:#4f4c41}
.mast{padding:7px 0 9px;font:italic 900 44px/1.14 Georgia,serif;letter-spacing:-.075em;text-align:center;border-bottom:4px double;margin-bottom:14px}
.section,.story h4{color:#96402e;margin-bottom:6px;font-weight:600}
.paper h3{font-size:26px;line-height:1.02;letter-spacing:-.03em;text-wrap:balance;margin-bottom:10px}
.paper p{font:450 13px/1.48 Inter,sans-serif}
.facts{border-block:1px solid #383935;padding:10px 0;margin:14px 0}
.facts span{flex:1;font:480 10.5px/1.26 Inter,sans-serif;text-align:center}
.facts span+span{border-left:1px solid #948d7e;padding:0 1px}
.facts strong{font-size:16px;display:block;line-height:1.55;font-weight:760;letter-spacing:-.045em}
.story h3{font-size:20px;margin-bottom:6px}
.story+.story,footer{margin-top:15px;border-top:1px solid #a49786;padding-top:13px}
footer{text-align:center;color:#635d54;font-size:9px}
</style>
