// Le posizioni delle stanze sulla mappa, spostate a mano dall'autore: per storia (il
// file principale) e per stanza, in localStorage. Il layout automatico vale solo per
// le stanze senza posizione salvata.
//
// [Studio 1.5.1] Qui anche il loro trasloco: rinominando una stanza la sua identità
// cambia, e salvando la storia (o il progetto) con un altro nome cambia la chiave
// della storia. Prima, in tutti e due i casi, le stanze tornavano al posto automatico.
import { chiave } from './progetto'

export type PosMap = Record<string, { x: number; y: number }>

const PREFISSO = 'favella.mapPos:'

function chiaveStoria(radice: string | null): string | null {
  return radice ? PREFISSO + chiave(radice) : null
}

export function loadPositions(radice: string | null): PosMap {
  const k = chiaveStoria(radice)
  if (!k) return {}
  try {
    return JSON.parse(localStorage.getItem(k) || '{}') as PosMap
  } catch {
    return {}
  }
}

function scrivi(radice: string | null, tutte: PosMap): void {
  const k = chiaveStoria(radice)
  if (!k) return
  try {
    if (Object.keys(tutte).length) localStorage.setItem(k, JSON.stringify(tutte))
    else localStorage.removeItem(k)
  } catch {
    /* best-effort */
  }
}

export function savePosition(radice: string | null, id: string, pos: { x: number; y: number }): void {
  const tutte = loadPositions(radice)
  tutte[id] = { x: Math.round(pos.x), y: Math.round(pos.y) }
  scrivi(radice, tutte)
}

export function clearPositions(radice: string | null): void {
  scrivi(radice, {})
}

/** Una stanza rinominata tiene il suo posto (la posizione passa alla nuova identità). */
export function rinominaStanzaInMappa(radice: string | null, vecchioId: string, nuovoId: string): void {
  if (!radice || !vecchioId || !nuovoId || vecchioId === nuovoId) return
  const tutte = loadPositions(radice)
  if (!tutte[vecchioId]) return
  tutte[nuovoId] = tutte[vecchioId]
  delete tutte[vecchioId]
  scrivi(radice, tutte)
}

/** «Salva con nome» della storia principale: la copia nuova parte con le stesse posizioni. */
export function copiaPosizioni(daRadice: string | null, aRadice: string | null): void {
  if (!daRadice || !aRadice) return
  const tutte = loadPositions(daRadice)
  if (Object.keys(tutte).length && Object.keys(loadPositions(aRadice)).length === 0) scrivi(aRadice, tutte)
}

/** «Salva il progetto come…»: ogni storia della cartella porta le sue posizioni nella copia. */
export function copiaPosizioniCartella(vecchiaCartella: string, nuovaCartella: string): void {
  const da = PREFISSO + chiave(vecchiaCartella) + '/'
  const a = PREFISSO + chiave(nuovaCartella) + '/'
  try {
    const chiavi: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(da)) chiavi.push(k)
    }
    for (const k of chiavi) {
      const nuova = a + k.slice(da.length)
      if (localStorage.getItem(nuova) === null) localStorage.setItem(nuova, localStorage.getItem(k) ?? '{}')
    }
  } catch {
    /* best-effort */
  }
}
