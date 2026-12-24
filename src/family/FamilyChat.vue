<script setup lang="ts">
import { computed } from 'vue'
import { CheckCheck, Clock3, MessageCircleHeart, RadioTower, Reply, Send } from 'lucide-vue-next'
import { formatTime } from '../core'
import type { session } from '../session'
import { familyFollowup, familyPrompt, names } from './engine'
import Avatar from './Avatar.vue'

const props = defineProps<{ s: ReturnType<typeof session>; written: number }>()
const emit = defineEmits<{ replied: [] }>()
const { game, story } = props.s
const family = computed(() => game.value.family!)
const prompt = computed(() => familyPrompt(game.value))
const followup = computed(() => familyFollowup(game.value))
const waiting = computed(() => (followup.value?.received ?? 0) > game.value.minute)
const clock = (n: number) => formatTime(story, n)
const firstTomorrow = computed(() => family.value.entries.findIndex(e =>
  story.start + (e.from === 'vos' ? e.at : e.received) >= 1440))

function reply(id: string) {
  props.s.act({ type: 'family', id })
  emit('replied')
}
</script>

<template>
  <section class="family" aria-label="Grupo familiar">
    <div class="day">Guardia del {{ story.date }} · En pausa</div>
    <div class="history" role="log" aria-live="polite" aria-relevant="additions">
      <template v-for="(entry, i) in family.entries" :key="i">
        <div v-if="firstTomorrow === i" class="day">Después de medianoche</div>
        <div v-if="written > 0 && written === i && entry.from !== 'vos'" class="new">Sin leer al abrir</div>
        <div class="line" :class="entry.from">
          <Avatar v-if="entry.from !== 'vos'" :who="entry.from"/>
          <article>
            <b v-if="entry.from !== 'vos'">{{ names[entry.from] }}</b>
            <blockquote v-if="entry.quote">
              <Reply :size="12"/><span>{{ entry.quote }}</span>
            </blockquote>
            <p>{{ entry.text }}</p>
            <footer>
              <span v-if="entry.change" class="change" :class="{ negative: entry.change < 0 }">
                {{ entry.change > 0 ? '+' : '' }}{{ entry.change }} de vínculo
              </span>
              <small v-if="entry.received > game.minute"><Clock3 :size="12"/>En cola · {{ entry.received - game.minute }} min</small>
              <small v-else-if="entry.received > entry.at" :title="'Escrito a las ' + clock(entry.at)">
                <RadioTower :size="12"/>Demoró {{ entry.received - entry.at }} min
              </small>
              <time>{{ clock(entry.from === 'vos' ? entry.at : entry.received) }}</time>
              <CheckCheck v-if="entry.from === 'vos' && entry.received <= game.minute" :size="15" aria-label="Entregado"/>
            </footer>
          </article>
        </div>
      </template>
    </div>
    <div v-if="family.delay || family.pending.length || waiting" class="network">
      <RadioTower :size="16"/>
      <div>
        <b>{{ family.delay ? 'Antenas del Sur sin respaldo' : 'Volvió la señal. Se mantiene la cola anterior.' }}</b>
        <span v-if="family.delay">Cada mensaje tarda {{ family.delay }} min de juego.</span>
        <span v-if="family.pending.length">Próxima entrega en {{ family.pending[0].received - game.minute }} min.</span>
      </div>
    </div>
    <div v-if="prompt" class="replies" role="group" :aria-label="'Responder a ' + prompt.from">
      <div class="compose"><b>Responder a {{ prompt.from }}</b><span>Hasta las {{ clock(prompt.until) }}</span></div>
      <p v-if="family.entries.at(-1)?.text !== prompt.text" class="question">{{ prompt.text }}</p>
      <button v-for="option in prompt.options" type="button" :key="option.id"
        :data-answer="option.id" @click="reply(option.id)">
        <span>{{ option.text }}</span><Send :size="16"/>
      </button>
      <p class="aside">Es opcional. Solo cambia el vínculo familiar.</p>
    </div>
    <p v-else-if="followup" class="aside reminder" aria-live="polite">
      <Clock3 :size="15" v-if="followup.option === 'hour'"/><MessageCircleHeart v-else :size="16"/>
      <span v-if="followup.option === 'hour'">Tu palabra en casa · Luz plena a las {{ clock(followup.due) }}. El suministro se maneja desde el mapa.</span>
      <span v-else>Te van a contar cómo les fue. Cerrá el teléfono para volver a la guardia.</span>
    </p>
    <p v-else class="aside reminder"><MessageCircleHeart :size="15"/>Cerrá el teléfono para volver a la guardia.</p>
  </section>
</template>

<style scoped>
.family{display:flex;flex-direction:column;gap:13px;font-size:13.5px;line-height:1.4}
.day,.new{align-self:center;padding:4px 11px;border-radius:14px;color:#b5d0ce;font-size:11px;font-weight:590;background:#172f36}
.new{color:#9ae5ca}
.history{display:flex;flex-direction:column;gap:9px}
.line{display:flex;gap:8px;align-items:flex-end;max-width:94%;align-self:flex-start;--speaker:#ffb799}
.line.fede{--speaker:#9ccffa}
.line .home-avatar{width:31px;height:31px}
.line article{background:#203444;border:1px solid #b6d4de10;border-radius:14px 14px 14px 3px;padding:7px 11px 5px;color:#f1f8fc;min-width:0;box-shadow:0 2px 4px #0002}
.line b{display:block;font-size:12px;font-weight:700;color:var(--speaker);margin-bottom:2px}
.line.vos{align-self:flex-end;max-width:86%}
.vos article{background:#116357;border-radius:14px 14px 3px 14px}
.line blockquote{background:#030b1538;padding:6px 8px;margin:3px 0 5px;border-radius:6px;border-left:3px solid #6de0bd;display:flex;align-items:flex-start;gap:4px;color:#cfe6e3;font-size:12px}
.line blockquote svg{margin-top:2px}
.line blockquote span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.line footer{display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;margin-top:3px;color:#afe9db;min-height:13px}
.line footer time{font:500 10px var(--mono);color:#bbced8}
.line.vos footer time{color:#c8ece4}
.line small,.change{font-size:10.5px;display:inline-flex;gap:4px;align-items:center}
.line small{color:#ffdda4}
.change{margin-right:auto;color:#88e6b0;font-weight:640}
.change.negative{color:#ffb9a1}
.network{background:#443529;color:#ffdfaa;border-radius:12px;padding:8px 12px;display:flex;align-items:center;gap:9px;font-size:12px}
.network b{display:block}
.network span{margin-right:3px}
.replies{padding:11px;background:#132d34ed;border:1px solid #69b8a34b;border-radius:16px;display:grid;gap:7px}
.compose{display:flex;align-items:center;justify-content:space-between;gap:5px}
.compose b{color:#a2e4cf;font-size:12px}
.compose span,.aside{font-size:11.5px;color:#b6cecf}
.question{color:#dbeded;font-size:12px}
.replies button{width:100%;min-height:43px;justify-content:space-between;gap:12px;border-radius:10px;padding:9px 11px;background:#21534e;line-height:1.35;font-size:13px;font-weight:530;text-align:left;border:1px solid #6ee2c43e;color:#f3fffc}
.replies button:hover,.replies button:focus-visible{background:#27685c;border-color:#63e8b7}
.replies button svg{color:#9ef4d8}
.aside{text-align:center}
.reminder{display:flex;align-items:center;justify-content:center;text-align:left;align-self:center;gap:7px;background:#11292f;padding:7px 12px;border-radius:11px}
.reminder svg{color:#89d2c0}
@media(max-width:365px){
  .line{max-width:98%;gap:6px}
  .line .home-avatar{width:27px;height:27px}
  .compose span,.aside{font-size:11px}
  .replies{padding:8px}
}
@media(max-height:620px){
  .family{gap:9px;font-size:13px}
  .history{gap:7px}
  .family>.day{display:none}
  .line article{padding:6px 10px 4px}
  .replies{padding:8px;gap:5px}
  .replies button{padding:7px 9px;font-size:12.5px}
}
</style>
