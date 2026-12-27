import type { Saved } from '../campaign'
import { storageRead, storageWrite } from '../ui'

// Comparar contra la última copia observada en esta pestaña, incluso en pagehide.
// Un cambio ajeno bloquea esta sesión hasta recargar, sin bloquear otras guardias.
export function createSaveGuard(key: string, onConflict: () => void) {
  let expected = storageRead(key)
  let stale = false
  const tab = globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random()
  function check() {
    if (!stale && storageRead(key) !== expected) {
      stale = true
      onConflict()
    }
    return !stale
  }
  function write(save: Saved) {
    if (!check()) return false
    const raw = JSON.stringify({ ...save, tab })
    if (raw === expected) return true
    if (!storageWrite(key, raw)) return false
    expected = raw
    return check()
  }
  function changed(event: StorageEvent) {
    if (event.key === null || event.key === 'blackout.' + key || event.key === 'blackout.imported') {
      if (!stale && event.key === 'blackout.imported') {
        stale = true
        onConflict()
      } else check()
    }
  }
  return {
    write,
    check,
    changed,
    refresh() {
      expected = storageRead(key)
    },
  }
}
