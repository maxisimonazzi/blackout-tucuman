export const storageKey = (key: string) => 'blackout.' + key

export function storageRead(key: string, { strict = false } = {}) {
  try {
    return localStorage.getItem(storageKey(key))
  } catch {
    if (strict) throw Error('No se pudo leer el almacenamiento local. No se cambió el progreso.')
    return null
  }
}

export function storageWrite(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(storageKey(key))
    else localStorage.setItem(storageKey(key), value)
    return true
  } catch {
    return false
  }
}

// Cada operación de localStorage es independiente. Conservar los valores previos antes de empezar
// permite deshacer las escrituras en orden inverso si se agota la cuota en mitad de la operación.
export function writeProgress(changes: Map<string, string | null>) {
  const pending = Array.from(changes, ([key, value]) => ({
    key,
    value,
    previous: storageRead(key, { strict: true }),
  })).filter(({ previous, value }) => previous !== value)

  for (const [index, { key, value }] of pending.entries()) {
    if (storageWrite(key, value)) continue
    let restored = true
    for (const change of pending.slice(0, index).reverse()) {
      if (!storageWrite(change.key, change.previous)) restored = false
    }
    throw Error(
      restored
        ? 'No hay espacio o permiso. Se conservó el progreso anterior.'
        : 'El navegador impidió restaurar los datos. Conservá tu copia descargada.',
    )
  }
}
