<script setup lang="ts">
import { BookOpen, ChevronDown } from 'lucide-vue-next'
import { entidades } from '../content/tucuman/entidades'
import EntityCard from './EntityCard.vue'
</script>

<template>
  <details class="directory" data-directory>
    <summary>
      <BookOpen :size="18" />
      ¿Qué significan las siglas?
      <ChevronDown :size="16" />
    </summary>
    <div class="pages">
      <EntityCard v-for="(_, id) in entidades" :key="id" :id="id" />
    </div>
  </details>
</template>

<style scoped>
.directory { margin: 12px 0 16px; border-radius: 7px; background: #ffe597; color: #402903 }
summary {
  cursor: pointer;
  display: flex;
  align-items: center;
  min-height: 44px;
  gap: 8px;
  padding: 9px 10px;
  font: 730 13px/1.2 Inter,sans-serif;
  list-style: none;
}
summary::-webkit-details-marker { display: none }
summary svg { flex: none }
summary svg:last-child { margin-left: auto }
details[open] summary svg:last-child { transform: rotate(180deg) }
summary:hover { text-decoration: underline }
.pages { display: grid; gap: 1px; margin: 0 3px; border-bottom: 3px solid #ffe597; background: #ded7bf }
</style>
