// Logica di preposizione concordata per le frasi di posizione/spostamento.
// Estratta da ObjectsEditor (6a.4/6c) per essere condivisa con RuleForm (6c.3,
// conseguenza di spostamento `move`). Il sidecar Python è la verità unica per la
// serializzazione; qui calcoliamo solo prep+place (come fa già l'op 'position').
import type { ObjectKind } from '../../../shared/protocol'

/** Toglie l'articolo iniziale dal nome (per «è in <stanza>» senza doppio articolo). */
export function nucleo(nome: string): string {
  return nome.replace(/^\s*(l['’]|un['’]|uno\s+|una\s+|gli\s+|il\s+|lo\s+|la\s+|le\s+|un\s+|i\s+)/i, '').trim()
}

/**
 * [Studio 1.5] Un aggettivo in -o accordato col nome: «buio» per «Il corridoio», «buia» per
 * «La cantina», «bui» / «buie» al plurale. Con «l'» o senza articolo decide l'ultima vocale.
 */
export function accordaAggettivo(nome: string, maschileSingolare: string): string {
  const radice = maschileSingolare.replace(/o$/, '')
  const art = (nome.match(/^\s*(l['’]|un['’]|uno|una|gli|il|lo|la|le|un|i)\b/i)?.[1] ?? '').toLowerCase().replace('’', "'")
  if (art === 'la' || art === 'una' || art === "un'") return radice + 'a'
  if (art === 'le') return radice + 'e'
  if (art === 'i' || art === 'gli') return radice + 'i'
  if (art === 'il' || art === 'lo' || art === 'un' || art === 'uno') return maschileSingolare
  return /a$/i.test(nucleo(nome)) ? radice + 'a' : maschileSingolare
}

/** L'identità di un elemento: il nome senza articolo, in minuscolo (come la calcola il motore). */
export function idDiNome(nome: string): string {
  // Come il motore: apostrofo tipografico = dritto, lettere accentate in forma composta.
  return nucleo(nome.normalize('NFC').replace(/’/g, "'")).toLowerCase().replace(/ +/g, ' ')
}

/** [Studio 1.5] Un nome valido per il motore: lettere, cifre, spazi, apostrofi e trattini. */
export function nomeValido(nome: string): boolean {
  return /^[\p{L}\p{N}][\p{L}\p{N}'’ \-]*$/u.test(nome.trim())
}

/** Articolo iniziale del nome (normalizzato), o null se assente. */
export function articoloDi(nome: string): string | null {
  const m = nome.match(/^\s*(l['’]|un['’]|uno|una|gli|il|lo|la|le|un|i)\b/i)
  if (!m) return null
  return m[1].toLowerCase().replace('’', "'")
}

// Articolo → preposizione articolata «in»/«su». Il serializzatore (prep articolata)
// assorbe già l'articolo del luogo → «nella scatola», «sul tavolo».
const PREP_IN: Record<string, string> = {
  "l'": "nell'", "un'": "nell'", il: 'nel', lo: 'nello', uno: 'nello',
  la: 'nella', una: 'nella', le: 'nelle', i: 'nei', gli: 'negli', un: 'nel'
}
const PREP_SU: Record<string, string> = {
  "l'": "sull'", "un'": "sull'", il: 'sul', lo: 'sullo', uno: 'sullo',
  la: 'sulla', una: 'sulla', le: 'sulle', i: 'sui', gli: 'sugli', un: 'sul'
}

export type PosTarget = { name: string; kind: 'stanza' | ObjectKind }

/** prep+place concordati verso un bersaglio (stanza, contenitore o supporto):
 * «in <stanza>», «nella scatola» (contenitore), «sul tavolo» (supporto).
 * Fallback a prep nuda + nucleo se l'articolo non è riconosciuto. */
export function prepPlace(target: PosTarget): { prep: string; place: string } {
  if (target.kind === 'stanza') {
    return { prep: 'in', place: nucleo(target.name) }
  }
  const base = target.kind === 'supporto' ? PREP_SU : PREP_IN
  const art = articoloDi(target.name)
  if (art && base[art]) {
    // place = nome completo: la prep articolata gli toglie l'articolo lato sidecar.
    return { prep: base[art], place: target.name }
  }
  // Nome senza articolo («Tavolino basso»): «su» da solo NON è una preposizione di luogo
  // valida, quindi si sceglie comunque l'articolata, indovinando dal nome (la
  // concordanza non cambia come compila).
  const n = nucleo(target.name)
  const genere = /^[aeiouàèéìòù]/i.test(n) ? "l'" : /a\s*$/i.test(n.split(/\s+/)[0]) ? 'la' : 'il'
  const tab = target.kind === 'supporto' ? PREP_SU : PREP_IN
  return { prep: tab[genere], place: n }
}

/** Spec della frase di posizione di `objName` verso un bersaglio. */
export function specPosizione(
  objName: string,
  target: PosTarget
): { op: 'position'; name: string; prep: string; place: string } {
  return { op: 'position', name: objName, ...prepPlace(target) }
}

/**
 * [Studio 1.5] Dove sta una cosa, detto in italiano: «nella scatola», «sul tavolo», «in
 * cucina», «con il giocatore», «a Saverio». Prima «nella La scatola», «in Inventario».
 */
export function luogoDetto(loc: { id: string; name: string; prep?: string | null; held?: boolean }): string {
  if (loc.id === 'inventario') return 'con il giocatore'
  if (loc.held) return `a ${loc.name.replace(/^(il|lo|la|i|gli|le|l['’])\s*/i, (a) => a.toLowerCase())}`
  const prep = (loc.prep ?? 'in').trim()
  const semplice = /^(in|su|a|di|da)$/i.test(prep)
  if (semplice) {
    const art = articoloDi(loc.name)
    const art2 = art === "un'" ? null : art
    const tab: Record<string, Record<string, string>> = {
      in: { il: 'nel', lo: 'nello', la: 'nella', "l'": "nell'", i: 'nei', gli: 'negli', le: 'nelle' },
      su: { il: 'sul', lo: 'sullo', la: 'sulla', "l'": "sull'", i: 'sui', gli: 'sugli', le: 'sulle' }
    }
    const forma = art2 ? tab[prep.toLowerCase()]?.[art2] : undefined
    if (forma) return forma + (forma.endsWith("'") ? '' : ' ') + nucleo(loc.name)
    return `${prep} ${art ? loc.name.charAt(0).toLowerCase() + loc.name.slice(1) : loc.name}`
  }
  return prep + (prep.endsWith("'") ? '' : ' ') + nucleo(loc.name)
}
