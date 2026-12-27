<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { Download, Upload, ShieldCheck } from 'lucide-vue-next'
import { MAX_ARCHIVE, exportCampaign, previewImport } from './archive'

const props = defineProps<{ intro: boolean }>()
const file = ref<HTMLInputElement>()
const candidate = shallowRef<ReturnType<typeof previewImport>>()
const notice = ref(''),
  busy = ref(false)
function describe(e: unknown) {
  notice.value = e instanceof Error ? e.message : 'No se pudo leer la copia.'
}
function download() {
  try {
    const url = URL.createObjectURL(new Blob([exportCampaign()], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'Blackout-' + new Date().toISOString().slice(0, 19).replaceAll(':', '-') + '.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    notice.value = 'Copia lista. Guardá el archivo JSON para continuar en otro navegador.'
  } catch (e) {
    describe(e)
  }
}
async function select() {
  const picked = file.value?.files?.[0]
  if (!picked || !props.intro || busy.value) return
  file.value!.value = ''
  busy.value = true
  notice.value = ''
  candidate.value = undefined
  try {
    if (picked.size > MAX_ARCHIVE) throw Error('La copia supera los 4 MB admitidos.')
    candidate.value = previewImport(await picked.text())
  } catch (e) {
    describe(e)
  } finally {
    busy.value = false
  }
}
function cancel() {
  candidate.value = undefined
  notice.value = ''
}
function apply() {
  if (!props.intro || !candidate.value) return
  try {
    candidate.value.restore()
    location.reload()
  } catch (e) {
    candidate.value = undefined
    describe(e)
  }
}
</script>

<template>
  <div class="bo-guide">
    <ShieldCheck :size="20" />
    <div>
      <h3>Tu verano, en un archivo</h3>
      <p>
        Incluye las guardias en curso, los informes, las estrellas y tus récords. Los ajustes de sonido quedan
        en este dispositivo.
      </p>
    </div>
  </div>
  <div class="bo-links">
    <button data-export @click="download">
      <Download :size="19" /><span
        >Exportar campaña<small>Descargar una copia en este dispositivo</small></span
      >
    </button>
    <button v-if="intro" data-import :disabled="busy" @click="file?.click()">
      <Upload :size="19" /><span
        >Importar campaña<small>Elegí una copia de BLACKOUT en formato JSON</small></span
      >
    </button>
  </div>
  <input ref="file" hidden type="file" accept=".json,application/json" @change="select" />
  <p v-if="!intro" class="bo-lead">Para importar una copia, volvé a la portada y abrí Ajustes.</p>
  <p role="status" aria-live="polite" class="bo-lead">{{ notice }}</p>
  <div v-if="candidate" data-import-confirm>
    <p class="bo-lead">{{ candidate.active }} en curso · {{ candidate.done }} completadas</p>
    <p v-if="candidate.hasCurrent" class="bo-warning">
      Al importar se reemplaza toda la campaña de este navegador. Exportá la actual si querés conservarla.
    </p>
    <p v-else class="bo-lead">La campaña se abrirá desde la portada.</p>
    <div class="bo-actions">
      <button class="bo-secondary" @click="cancel">Cancelar</button>
      <button class="gold" data-apply-import @click="apply">
        {{ candidate.hasCurrent ? 'Reemplazar campaña' : 'Cargar campaña' }}
      </button>
    </div>
  </div>
</template>
