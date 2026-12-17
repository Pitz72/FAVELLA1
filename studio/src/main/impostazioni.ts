import { app } from 'electron'
import { readFileSync, writeFileSync, renameSync, mkdirSync } from 'fs'
import { join, dirname } from 'path'

// Le impostazioni dell'app che il processo principale deve conoscere prima del renderer
// (le preferenze d'interfaccia stanno invece nel localStorage del renderer).

export interface Finestra {
  x?: number
  y?: number
  width: number
  height: number
  massimizzata: boolean
}

export interface Impostazioni {
  /** null = non ancora chiesto; true/false = la risposta di chi usa Studio. */
  aggiornamentiAutomatici: boolean | null
  /** [Studio 1.5] Dove e quanto grande era la finestra principale alla chiusura. */
  finestra: Finestra | null
}

const PREDEFINITE: Impostazioni = { aggiornamentiAutomatici: null, finestra: null }

function finestraValida(f: unknown): Finestra | null {
  if (!f || typeof f !== 'object') return null
  const v = f as Record<string, unknown>
  const numero = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)
  if (!numero(v.width) || !numero(v.height) || v.width < 400 || v.height < 300) return null
  return {
    x: numero(v.x) ? v.x : undefined,
    y: numero(v.y) ? v.y : undefined,
    width: Math.round(v.width),
    height: Math.round(v.height),
    massimizzata: v.massimizzata === true
  }
}

function percorso(): string {
  return join(app.getPath('userData'), 'impostazioni.json')
}

export function leggiImpostazioni(): Impostazioni {
  try {
    const dati = JSON.parse(readFileSync(percorso(), 'utf-8')) as Partial<Impostazioni>
    return {
      aggiornamentiAutomatici:
        typeof dati.aggiornamentiAutomatici === 'boolean' ? dati.aggiornamentiAutomatici : null,
      finestra: finestraValida(dati.finestra)
    }
  } catch {
    return { ...PREDEFINITE }
  }
}

export function scriviImpostazioni(cambi: Partial<Impostazioni>): void {
  const file = percorso()
  const tmp = file + '.tmp'
  try {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(tmp, JSON.stringify({ ...leggiImpostazioni(), ...cambi }, null, 2), 'utf-8')
    renameSync(tmp, file)
  } catch {
    /* best-effort: al prossimo avvio si richiede */
  }
}
