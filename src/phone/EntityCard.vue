<script setup lang="ts">
import { entidades, type Entidad } from '../content/tucuman/entidades'
import EntityLogo from './EntityLogo.vue'
defineProps<{ id: Entidad }>()
</script>

<template>
  <div class="identity" :data-entity="id">
    <div class="wordmark">
      <EntityLogo :id="id" />
      <div>
        <strong>{{ id.toUpperCase() }}</strong>
        <small>{{ entidades[id].rubro }}</small>
      </div>
    </div>
    <div class="meaning"><template v-for="([part, rest], i) in entidades[id].nombre" :key="i"><b>{{ part }}</b>{{ rest }}</template></div>
    <div class="motto">“{{ entidades[id].lema }}”</div>
  </div>
</template>

<style scoped>
.identity {
  --ink: #303a43;
  --stripe: #f47817;
  background: #fff;
  color: #202d39;
  padding: 11px 12px;
  border-left: 4px solid var(--stripe);
  text-align: left;
}
.wordmark { display: flex; align-items: center; gap: 9px; margin-bottom: 7px }
.wordmark svg { width: 38px }
.wordmark strong {
  display: block;
  font: 820 21px/1.04 Inter, sans-serif;
  letter-spacing: -.045em;
  color: var(--ink);
}
.wordmark small { display: block; margin-top: 2px; font: 600 10px/1.25 var(--mono); text-transform: uppercase; color: #52606b }
[data-entity=edeta] strong { font-style: italic; letter-spacing: .045em }
[data-entity=transnohay] { --ink: #19588a; --stripe: #009786 }
[data-entity=transnohay] strong { transform: skewX(-10deg); letter-spacing: -.055em }
[data-entity=transenero] { --ink: #224b8f; --stripe: #489acb }
[data-entity=transenero] strong { font: 700 23px/.95 var(--display); letter-spacing: .055em }
[data-entity=ersiesta] { --ink: #193954; --stripe: #ffca13 }
[data-entity=ersiesta] strong { letter-spacing: .015em }
.meaning { font: 510 13px/1.35 Inter,sans-serif; text-wrap: pretty }
.meaning b { color: var(--ink); font-weight: 830 }
.motto { margin-top: 4px; font: italic 14px/1.25 Georgia,serif; color: #41566b }
@media(max-width: 360px) {
  .identity { padding: 9px }
  .wordmark svg { width: 31px }
  .wordmark strong { font-size: 18px }
}
</style>
