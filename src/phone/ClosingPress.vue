<script setup lang="ts">
import { computed, ref } from 'vue'
import { cityMaps } from '../geo'
import type { session } from '../session'
import { closingEdition } from './closing'
import Kiosk from './Kiosk.vue'
import Masthead from './Masthead.vue'

const props = defineProps<{ s: ReturnType<typeof session>; neighbor: string }>()
const { city, story, game, report } = props.s
const local = city.id === 'tucuman'
const outlet = ref<'hora' | 'vereda' | 'arde'>('hora')
const edition = computed(() => closingEdition(city, story, game.value, report.value, outlet.value))
const name = computed(() => cityMaps[city.id]?.newspaper || city.name)
</script>

<template>
  <Kiosk v-if="local" v-model="outlet" />
  <article class="bo-paper" :data-outlet="local ? outlet : undefined" aria-live="polite" aria-atomic="true">
    <div>
      <b v-if="local"><Masthead :paper="outlet"/></b><b v-else>{{name}}</b>
      <span>{{ edition.section }}<template v-if="local"> · {{ report.score }}/100</template></span>
    </div>
    <h3>{{ edition.headline }}</h3>
    <p>{{ edition.summary }}</p>
    <p v-if="neighbor" class="closing-neighbor">{{ neighbor }}</p>
  </article>
</template>

<style scoped>
.bo-paper[data-outlet] { color-scheme: light; overflow-wrap: anywhere }
.bo-paper[data-outlet] > div { align-items: center; gap: 6px 12px }
.bo-paper[data-outlet] > div > span { font-size: 10px; line-height: 1.25; letter-spacing: .035em }
.bo-paper[data-outlet] .closing-neighbor { margin-top: 9px; padding-top: 8px; border-top: 1px solid #12263d3b; font-style: italic }
.bo-paper[data-outlet=hora] {
  color: #103854;
  background: repeating-linear-gradient(0deg, #452b0e05, #452b0e05 1px, transparent 1px, transparent 3px), #f6f0de;
}
.bo-paper[data-outlet=hora] > div b { font-size: 22px; font-weight: 700; letter-spacing: -.05em }
.bo-paper[data-outlet=hora] p { color: #273a44 }
.bo-paper[data-outlet=vereda] { background:white; color:#222; padding:0 0 14px }
.bo-paper[data-outlet=vereda] > div { color:white; padding:12px 16px; border-bottom:4px solid #07585f;background:#00464f }
.bo-paper[data-outlet=vereda] > div b { display:flex;font: 700 26px/1 Inter,sans-serif }
.bo-paper[data-outlet=vereda] > div>span { color:#a7eff1;font-weight:600 }
.bo-paper[data-outlet=vereda] p { margin-inline:16px }
.bo-paper[data-outlet=vereda] h3 {
  font: 850 clamp(21px, 3vw, 27px)/1.08 Inter,sans-serif;
  margin-inline:16px;
  color: #222;
  letter-spacing: -.045em;
}
.bo-paper[data-outlet=vereda] p, .bo-paper[data-outlet=arde] p { font: 490 13.5px/1.45 Inter,sans-serif }
.bo-paper[data-outlet=vereda] .closing-neighbor { border: 0; padding: 4px 0 4px 10px; border-left: 4px solid #13bb95; font-weight: 620 }
.bo-paper[data-outlet=arde] { background: #fff8ea; color: #231b21; box-shadow: inset 0 -4px #ffda16; padding: 0 0 14px; overflow: hidden }
.bo-paper[data-outlet=arde] > div { padding: 10px 16px; color: white; border-bottom: 3px solid #960e10; background:#c00000 }
.bo-paper[data-outlet=arde] > div b {
  color: #ffeb45;
  font: 700 26px/1 Georgia,serif;
  letter-spacing: -.015em;
}
.bo-paper[data-outlet=arde] > div > span { font-weight: 700 }
.bo-paper[data-outlet=arde] h3 {
  color: #a9121b;
  font: 850 clamp(26px, 4vw, 35px)/.98 var(--display);
  letter-spacing: -.015em;
  text-transform: uppercase;
  margin: 11px 16px 9px;
}
.bo-paper[data-outlet=arde] p { margin-inline: 16px }
.bo-paper[data-outlet=arde] .closing-neighbor { color: #8c161c; font-weight: 650 }
@media(max-width: 420px) {
  .bo-paper[data-outlet] > div { flex-wrap: wrap; gap: 5px 8px }
  .bo-paper[data-outlet] > div > span { font-size: 9.5px }
  .bo-paper[data-outlet=arde] > div { padding-inline: 13px }
  .bo-paper[data-outlet=arde] h3, .bo-paper[data-outlet=arde] p { margin-inline: 13px }
  .bo-paper[data-outlet=vereda] p, .bo-paper[data-outlet=arde] p { font-size: 13px }
}
</style>
