<script setup lang="ts">
import { Star } from 'lucide-vue-next'
defineProps<{value:number;size?:number}>()
</script>
<template>
  <span class="medals" role="img" :aria-label="value+' de 3 estrellas'" :data-stars="value">
    <Star v-for="i in 3" :key="i" aria-hidden="true" :size="size??14" :class="{lit:i<=value}" :fill="i<=value?'currentColor':'none'"/>
  </span>
</template>
<style scoped>
.medals{display:inline-flex;align-items:center;gap:2px;color:#73869a}
.medals .lit{color:var(--gold)}
</style>
