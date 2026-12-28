<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { CircleCheck } from 'lucide-vue-next'

const portable = Boolean(window.__LOCAL_FILES__)
const ready = ref(portable)

if (!portable && import.meta.env.PROD && 'serviceWorker' in navigator) {
  const workers = navigator.serviceWorker
  let reply: MessagePort | undefined

  function check() {
    reply?.close()
    const worker = workers.controller
    if (!worker || worker.scriptURL !== new URL('./sw.js', location.href).href) {
      ready.value = false
      return
    }
    const { port1, port2 } = new MessageChannel()
    reply = port1
    port1.onmessage = ({ data }) => {
      port1.close()
      if (reply === port1 && workers.controller === worker) ready.value = data === true
    }
    try {
      worker.postMessage('blackout:check-offline', [port2])
    } catch {
      port1.close()
      ready.value = false
    }
  }

  onMounted(() => {
    workers.addEventListener('controllerchange', check)
    window.addEventListener('focus', check)
    window.addEventListener('offline', check)
    check()
  })
  onUnmounted(() => {
    reply?.close()
    workers.removeEventListener('controllerchange', check)
    window.removeEventListener('focus', check)
    window.removeEventListener('offline', check)
  })
}
</script>

<template>
  <span class="offline-status" role="status">
    <span v-if="ready" class="offline-ready">
      <CircleCheck :size="16" aria-hidden="true" />
      <span>Disponible sin conexión</span>
    </span>
  </span>
</template>
