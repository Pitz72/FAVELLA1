import type { OutlineSpan } from '../../../shared/protocol'
import { chiave } from './progetto'

// Le modifiche che i pannelli fanno al testo, descritte per frase. Una modifica può
// riguardare un file qualunque della storia (lo dice lo span): qui si raggruppano per
// file e si calcola il testo nuovo di ognuno, senza toccare niente.

export type Modifica =
  /** Una frase nuova in fondo a un file (di default quello dei nuovi elementi). */
  | { tipo: 'aggiungi'; testo: string; file?: string }
  /** Sostituisce le righe di una frase. */
  | { tipo: 'sostituisci'; span: OutlineSpan; testo: string }
  /** Toglie le righe di una frase. */
  | { tipo: 'elimina'; span: OutlineSpan }
  /** Rimpiazza un file per intero (riordino, rinomina). */
  | { tipo: 'file'; file: string; testo: string }

/** Applica un'aggiunta in coda (una riga a capo se manca, poi la frase). */
export function aggiungiInCoda(contenuto: string, testo: string): string {
  const base = contenuto.endsWith('\n') || contenuto === '' ? contenuto : contenuto + '\n'
  return base + testo + '\n'
}

export interface FileDaModificare {
  /** Il percorso col quale il file è già noto (aperto o letto dal disco). */
  file: string
  contenuto: string
}

export type EsitoModifiche =
  | { ok: true; contenuti: Map<string, string> }
  | { ok: false; errore: string }

/**
 * Calcola il testo nuovo di ogni file toccato. `dati` dà il contenuto di partenza di
 * ciascun file (la chiave è `chiave(percorso)`); `destinazione` è il file che
 * riceve le aggiunte senza un file proprio. Le righe si cambiano dal basso verso l'alto
 * così le righe sopra non slittano.
 */
export function calcolaContenuti(
  mods: Modifica[],
  dati: Map<string, FileDaModificare>,
  destinazione: string
): EsitoModifiche {
  const perFile = new Map<string, Modifica[]>()
  const nome = new Map<string, string>() // chiave → percorso come lo conosciamo
  const aggiungiA = (file: string, m: Modifica): void => {
    const k = chiave(file)
    if (!perFile.has(k)) perFile.set(k, [])
    perFile.get(k)!.push(m)
    if (!nome.has(k)) nome.set(k, dati.get(k)?.file ?? file)
  }
  for (const m of mods) {
    if (m.tipo === 'aggiungi') aggiungiA(m.file ?? destinazione, m)
    else if (m.tipo === 'file') aggiungiA(m.file, m)
    else aggiungiA(m.span.file, m)
  }

  const contenuti = new Map<string, string>()
  for (const [k, lista] of perFile) {
    const partenza = dati.get(k)
    if (!partenza) return { ok: false, errore: `Non riesco a leggere il file «${nome.get(k)}».` }

    const interi = lista.filter((m): m is Extract<Modifica, { tipo: 'file' }> => m.tipo === 'file')
    if (interi.length > 0) {
      if (lista.length > 1) return { ok: false, errore: 'Una modifica riscrive tutto il file e un’altra lo ritocca.' }
      contenuti.set(k, interi[0].testo)
      continue
    }

    const sullaRiga = lista.filter(
      (m): m is Extract<Modifica, { tipo: 'sostituisci' | 'elimina' }> => m.tipo === 'sostituisci' || m.tipo === 'elimina'
    )
    const esito = applicaSpan(partenza.contenuto, sullaRiga)
    if (!esito.ok) return esito
    let testo = esito.testo
    for (const m of lista) if (m.tipo === 'aggiungi') testo = aggiungiInCoda(testo, m.testo)
    contenuti.set(k, testo)
  }
  return { ok: true, contenuti }
}

type ModificaSpan = Extract<Modifica, { tipo: 'sostituisci' | 'elimina' }>

/** L'indice (UTF-16) del carattere numero `colonna` (1-based, in code point) di `riga`. */
function indiceDaColonna(riga: string, colonna: number): number | null {
  let i = 0
  for (let c = 1; c < colonna; c++) {
    if (i >= riga.length) return c === colonna ? i : null
    const cp = riga.codePointAt(i) ?? 0
    i += cp > 0xffff ? 2 : 1
  }
  return i <= riga.length ? i : null
}

/**
 * [Studio 1.5] Cambia le frasi indicate. Con le colonne si tocca solo la frase (sulla
 * stessa riga possono esserci un'altra frase o un commento, che restano); senza, le
 * righe intere come prima. Una frase tolta porta via la sua riga se la lascia vuota.
 * Prima di toccare qualcosa si controlla che lì ci sia davvero una frase (finisce col
 * punto): se il testo è cambiato sotto, non si scrive niente.
 */
export function applicaSpan(contenuto: string, mods: ModificaSpan[]): { ok: true; testo: string } | { ok: false; errore: string } {
  if (mods.length === 0) return { ok: true, testo: contenuto }
  const righe = contenuto.split('\n')
  const inizioRiga: number[] = []
  let off = 0
  for (const r of righe) {
    inizioRiga.push(off)
    off += r.length + 1
  }
  const cambiato = { ok: false as const, errore: 'Il testo è cambiato sotto questa modifica: aggiorno i pannelli, ripetila.' }
  const tagli: { da: number; a: number; m: ModificaSpan; intere: boolean }[] = []
  for (const m of mods) {
    const { line, endLine } = m.span
    if (line < 1 || endLine < line || endLine > righe.length) return cambiato
    if (typeof m.span.col === 'number' && typeof m.span.endCol === 'number') {
      const c0 = indiceDaColonna(righe[line - 1], m.span.col)
      const c1 = indiceDaColonna(righe[endLine - 1], m.span.endCol)
      if (c0 === null || c1 === null) return cambiato
      const da = inizioRiga[line - 1] + c0
      const a = inizioRiga[endLine - 1] + c1
      if (a <= da || !contenuto.slice(da, a).trimEnd().endsWith('.')) return cambiato
      tagli.push({ da, a, m, intere: false })
    } else {
      tagli.push({ da: inizioRiga[line - 1], a: inizioRiga[endLine - 1] + righe[endLine - 1].length, m, intere: true })
    }
  }
  tagli.sort((x, y) => y.da - x.da)
  for (let i = 1; i < tagli.length; i++) {
    if (tagli[i].a > tagli[i - 1].da) return { ok: false, errore: 'Due modifiche vogliono cambiare la stessa frase.' }
  }
  let testo = contenuto
  for (const t of tagli) {
    if (t.m.tipo === 'sostituisci') {
      testo = testo.slice(0, t.da) + t.m.testo + testo.slice(t.a)
      continue
    }
    let da = t.da
    let a = t.a
    const inizioR = testo.lastIndexOf('\n', da - 1) + 1
    let fineR = testo.indexOf('\n', a)
    if (fineR < 0) fineR = testo.length
    const prima = testo.slice(inizioR, da)
    const dopo = testo.slice(a, fineR)
    if (t.intere || (prima.trim() === '' && dopo.trim() === '')) {
      // La riga resta vuota: via anche lei (con il suo a capo).
      da = inizioR
      a = fineR < testo.length ? fineR + 1 : fineR
      if (fineR >= testo.length && da > 0) da -= 1
    } else if (dopo.trim() === '' || dopo.trimStart().startsWith('#')) {
      // In fondo alla riga (o prima di un commento): via gli spazi davanti.
      while (da > inizioR && (testo[da - 1] === ' ' || testo[da - 1] === '\t')) da--
      if (dopo.trimStart().startsWith('#') && da > inizioR) {
        // Resta uno spazio fra la frase di prima e il commento.
        testo = testo.slice(0, da) + ' ' + testo.slice(a).trimStart()
        continue
      }
    } else {
      // In mezzo: via gli spazi dopo, così le frasi restano separate da uno solo.
      while (a < fineR && (testo[a] === ' ' || testo[a] === '\t')) a++
    }
    testo = testo.slice(0, da) + testo.slice(a)
  }
  return { ok: true, testo }
}

/** La modifica più piccola che porta `prima` a `dopo`: serve a cambiare Monaco senza
 *  spostare il cursore né riscrivere tutto il file. */
export function modificaMinima(
  prima: string,
  dopo: string
): { da: number; a: number; testo: string } | null {
  if (prima === dopo) return null
  let inizio = 0
  const max = Math.min(prima.length, dopo.length)
  while (inizio < max && prima[inizio] === dopo[inizio]) inizio++
  let fine = 0
  while (
    fine < prima.length - inizio &&
    fine < dopo.length - inizio &&
    prima[prima.length - 1 - fine] === dopo[dopo.length - 1 - fine]
  )
    fine++
  return { da: inizio, a: prima.length - fine, testo: dopo.slice(inizio, dopo.length - fine) }
}

/** Due span indicano la stessa frase (stesso file, stesse righe, stesse colonne se ci sono). */
export function stessaFrase(a: OutlineSpan | null | undefined, b: OutlineSpan | null | undefined): boolean {
  return (
    !!a &&
    !!b &&
    chiave(a.file) === chiave(b.file) &&
    a.line === b.line &&
    a.endLine === b.endLine &&
    (a.col ?? 0) === (b.col ?? 0)
  )
}
