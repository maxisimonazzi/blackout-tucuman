import type { Saved } from '../campaign'
import { storageKey, storageRead, storageWrite } from './storage'

export const importKey = 'imported'
export const revision = () => globalThis.crypto?.randomUUID?.() ?? Date.now() + '-' + Math.random()

// Comparar contra la última copia observada en esta pestaña, incluso en pagehide.
// Un cambio ajeno bloquea esta sesión hasta recargar, sin bloquear otras guardias.
export function createSaveGuard(key: string, onConflict: () => void) {
  let expected = storageRead(key)
  let stale = false
  const tab = revision()
  const imported = storageRead(importKey)
  function check() {
    // El evento de otra pestaña puede llegar después de pagehide o del siguiente guardado.
    if (!stale && (storageRead(importKey) !== imported || storageRead(key) !== expected)) {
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
    if (event.key === null || event.key === storageKey(key) || event.key === storageKey(importKey)) check()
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
