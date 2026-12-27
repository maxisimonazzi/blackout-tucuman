<script setup lang="ts">
import { AudioLines, Layers3, MountainSnow, Sparkles } from 'lucide-vue-next'
import { cityMaps } from '../geo'
import type { City } from '../core'
const props = defineProps<{ city: City }>()
const emit = defineEmits<{ close: [] }>()
const profile = cityMaps[props.city.id]
</script>
<template>
  <p class="bo-lead">
    BLACKOUT es una obra de ficción y sátira ambientada en {{ city.name }}. La red, las cifras y los
    incidentes son parte del juego. Las entrevistas, acusaciones y respuestas son inventadas. Ninguna
    declaración del juego debe atribuirse a una persona o institución real.
  </p>
  <p>
    Las marcas y nombres comerciales pertenecen a sus respectivos titulares. Las menciones a EDET, TRANSNOA,
    TRANSENER, ERSEPT y otras entidades tienen fines narrativos. El juego es independiente y no cuenta con su
    patrocinio ni aval. Los diarios del juego son parodias.
  </p>
  <div class="bo-guide">
    <Layers3 :size="20" />
    <div>
      <h3>Cartografía</h3>
      <p>
        ©
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer"
          >colaboradores de OpenStreetMap</a
        >. Datos bajo
        <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener noreferrer"
          >ODbL 1.0</a
        >. El mapa agrupa los barrios en sectores de juego.
      </p>
      <p v-for="link in profile?.links" :key="link.url">
        <a :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.name }}</a>
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <MountainSnow :size="20" />
    <div>
      <h3>Relieve</h3>
      <p>
        <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener noreferrer"
          >Mapzen Terrain Tiles</a
        >
        ·
        <a
          href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md"
          target="_blank"
          rel="noopener noreferrer"
          >Créditos del terreno</a
        >.
      </p>
      <p lang="en">
        United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S.
        Geological Survey.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <AudioLines :size="20" />
    <div>
      <h3>Sonido</h3>
      <p>
        Ambiente, festejo de la cuadra y micros de la radio generados con Sound. Señales de la consola
        sintetizadas en el navegador.
      </p>
    </div>
  </div>
  <div class="bo-guide">
    <Sparkles :size="20" />
    <div>
      <h3>Interfaz</h3>
      <p>
        Íconos de <a href="https://lucide.dev/license" target="_blank" rel="noopener noreferrer">Lucide</a>.
        Tipografías Barlow Condensed, Inter e IBM Plex Mono.
      </p>
    </div>
  </div>
</template>
