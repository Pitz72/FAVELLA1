import { create } from 'zustand'
import type {
  FileNode,
  EngineLexicon,
  SidecarStatus,
  Diagnostic,
  WorldSummary,
  GameState,
  WorldGraph,
  WorldSnapshot,
  DebugEntry,
  Outline,
  OutlineSpan,
  OutlineProperty,
  SerializeSpec,
  WorldRules,
  WorldVariables,
  WorldRelations,
  WorldDialogues,
  WorldWords,
  WorldStory,
  WorldWinnability,
  Pulsantiera,
  OutlineExit,
  OutlineRoom,
  ReferencesResult,
  UpdaterStatus, EngineOutputEvent} from '../../shared/protocol'
import { FAVELLA_LANG_ID } from './monaco/favella-language'
import { SEZIONI, type Sezione } from './sezioni'
import {
  chiave,
  normalizza,
  stessoFile,
  nomeFile,
  cartellaDi,
  unisci,
  relativo,
  estraiInclusioni,
  righeInclusioni,
  radiceDi,
  membriDi,
  conEstensione,
  type GrafoInclusioni
} from './utils/progetto'
import { rinominaStanzaInMappa, copiaPosizioni, copiaPosizioniCartella } from './utils/posizioniMappa'
import { calcolaContenuti, type Modifica, type FileDaModificare, stessaFrase } from './utils/modifiche'
import { idDiNome, nomeValido } from './utils/posizione'
import { ASPETTO_PREDEFINITO, isAspetto, type Aspetto } from './aspetto'

/** Vista attiva del dock destro (null = dock chiuso). */
export type RightTab =
  | 'gioca'
  | 'presentazione'
  | 'mappa'
  | 'stanze'
  | 'stato'
  | 'debug'
  | 'oggetti'
  | 'relazioni'
  | 'personaggi'
  | 'regole'
  | 'stati'
  | 'dialoghi'
  | 'parole'
  | null

/** Confronto di percorsi tollerante (Windows: case-insensitive, slash misti). */
export function stessoPercorso(a: string | null, b: string | null): boolean {
  return stessoFile(a, b)
}

/** Richiesta di portare il cursore a una posizione (dal pannello Problemi). */
export interface RevealRequest {
  path: string
  line: number
  col: number
  nonce: number
}

/** Scelta dell'utente nel dialogo «modifiche non salvate». */
export type UnsavedChoice = 'save' | 'discard' | 'cancel'

/** [Studio 1.2] Un avviso in basso a destra; può avere un'azione (es. «Annulla»). */
export interface Avviso {
  id: number
  testo: string
  tipo: 'info' | 'ok' | 'errore'
  azione?: { etichetta: string; esegui: () => void }
}

/** [Studio 1.2] Una modifica fatta dai pannelli, per poterla annullare. */
export interface PassoPannello {
  etichetta: string
  /** percorso → testo prima e dopo la modifica. */
  prima: Record<string, string>
  dopo: Record<string, string>
}

/** [Studio 1.2] Richiesta di selezionare un elemento in un pannello (es. dalla Mappa). */
export interface RichiestaSelezione {
  tipo: 'stanza' | 'oggetto' | 'personaggio'
  id: string
  nonce: number
}

/** Richiesta in sospeso di conferma «modifiche non salvate» (modal integrato). */
export interface UnsavedPrompt {
  names: string[]
  resolve: (choice: UnsavedChoice) => void
}

export interface OpenFile {
  path: string
  name: string
  content: string
  savedContent: string
  language: string
}

/**
 * Modifica programmatica del buffer (editor visuali, mappa, rinomina…). EditorPane la
 * applica via Monaco (executeEdits, come cambio minimo) così l'UNDO è nativo; in
 * parallelo lo store aggiorna subito il contenuto per ricaricare mappa e pannelli senza
 * attendere il giro asincrono di onChange. Riguarda solo il file aperto: gli altri file
 * della storia cambiano nei loro buffer, e Monaco li legge quando li si apre.
 */
export interface PendingEdit {
  path: string
  /** Il testo intero che il file deve avere dopo la modifica. */
  finale: string
  nonce: number
}

interface StudioState {
  // Progetto
  projectRoot: string | null
  tree: FileNode[]
  // Editor
  openFiles: OpenFile[]
  activePath: string | null
  // Motore
  lexicon: EngineLexicon | null
  sidecarStatus: SidecarStatus
  // Cursore (per la status bar)
  cursor: { line: number; column: number }
  // Compilazione & diagnostica (Fase 2)
  problems: Diagnostic[]
  problemsFile: string | null
  worldSummary: WorldSummary | null
  compiling: boolean
  reveal: RevealRequest | null
  // Dock destro (Fasi 3-4): quale vista è attiva
  rightTab: RightTab
  // Gioco (Fase 3)
  gameLines: RigaRacconto[]
  gameState: GameState | null
  gameButtons: Pulsantiera | null
  gameRunning: boolean
  gameBusy: boolean
  gameError: string | null
  gameNotice: string | null
  // [UX T6] Errore dell'ultima azione di un editor visuale (serializzazione fallita,
  // frase in un file incluso, direzione non valida…): mostrato INLINE nel dock, dove
  // l'azione è nata, invece che solo nel toast globale. Si pulisce all'azione riuscita
  // successiva o con la ✕ del banner.
  editError: string | null
  // Mappa + Inspector (Fase 4)
  worldGraph: WorldGraph | null
  worldSnapshot: WorldSnapshot | null
  worldLoading: boolean
  // Debugger (Fase 5)
  debugHistory: DebugEntry[]
  debugLoading: boolean
  // Guardia «modifiche non salvate»: richiesta di conferma in sospeso (modal)
  unsavedPrompt: UnsavedPrompt | null
  // Editor visuali (Fase 6a)
  outline: Outline | null
  outlineLoading: boolean
  // Editor di regole/eventi (Fase 6c)
  rules: WorldRules | null
  rulesLoading: boolean
  // Pannello Stati & Contatori
  variables: WorldVariables | null
  variablesLoading: boolean
  // [1.6.0 / B3] Pannello Relazioni di prima classe
  relations: WorldRelations | null
  relationsLoading: boolean
  // Editor dialoghi/NPC (Fase 6b)
  dialogues: WorldDialogues | null
  dialoguesLoading: boolean
  words: WorldWords | null
  wordsLoading: boolean
  // [Studio 1.5] La presentazione e le impostazioni della storia.
  story: WorldStory | null
  storyLoading: boolean
  // [1.6.0] Grafo di vincibilità (una vista del .fav): caricato dall'overlay della mappa.
  winnability: WorldWinnability | null
  winnabilityLoading: boolean
  pendingEdit: PendingEdit | null
  // [Studio 1.1] Storie a più file. `inclusioniDisco` è il grafo degli «Includi» letto dai
  // file sul disco (i buffer aperti, più nuovi, lo correggono: vedi grafoCorrente);
  // `revisione` sale a ogni cambio del testo, da qualunque parte arrivi, e fa ricompilare;
  // `destinazioneNuovi` è il file che riceve le cose nuove (null = il file aperto).
  inclusioniDisco: GrafoInclusioni
  revisione: number
  /** Sale a ogni editError nuovo (anche uguale al precedente): la Finestra mostra solo i suoi. */
  editErrorN: number
  /**
   * [Studio 1.5] La revisione del testo su cui sono stati calcolati i modelli dei pannelli
   * (e quindi le righe delle loro frasi). Una modifica fatta da un pannello vale solo se
   * il testo è ancora quello: altrimenti la riga indicata potrebbe essere un'altra frase.
   */
  modelliRev: number
  /** La mappa del mondo GIOCATO (la Prova, la finestra di gioco); `worldGraph` è sempre il testo. */
  sessionGraph: WorldGraph | null
  loadSessionGraph: () => Promise<void>
  destinazioneNuovi: string | null
  // [Studio 0.10] Interfaccia a sezioni: il testo si può affiancare ai pannelli
  // visuali; la Prova ha una colonna a lato (partita / mappa / debug); la
  // leggibilità (zoom) e i pannelli ripiegabili si ricordano fra le sessioni.
  affiancaTesto: boolean
  provaLato: 'stato' | 'mappa' | 'debug'
  zoom: number
  esploraAperto: boolean
  problemiAperti: boolean
  // Auto-updater
  updaterStatus: UpdaterStatus
  updateModalOpen: boolean
  // [Studio 1.2] Avvisi, annulla dei pannelli, selezione richiesta, partita altrove.
  avvisi: Avviso[]
  storicoPannelli: PassoPannello[]
  selezione: RichiestaSelezione | null
  /** La partita del motore è nella finestra di gioco a parte: la Prova qui è ferma. */
  partitaAltrove: boolean
  /** [Studio 1.2] Leggibilità: tema (notte/carta) e contrasto (normale/alto). */
  aspetto: Aspetto
  /** Aggiornamenti automatici: null = non ancora chiesto. */
  aggiornamentiAuto: boolean | null

  // Azioni
  setUpdaterStatus: (s: UpdaterStatus) => void
  setUpdateModalOpen: (v: boolean) => void
  avvisa: (testo: string, opzioni?: { tipo?: Avviso['tipo']; azione?: Avviso['azione']; durata?: number }) => void
  togliAvviso: (id: number) => void
  annullaModificaPannello: () => Promise<void>
  richiediSelezione: (tipo: RichiestaSelezione['tipo'], id: string) => void
  setPartitaAltrove: (v: boolean) => void
  setAspetto: (a: Partial<Aspetto>) => void
  setAggiornamentiAuto: (v: boolean | null) => void
  rispondiAggiornamentiAuto: (v: boolean) => Promise<void>
  /** Chiede dei file non salvati; true = si può procedere (salvati o scartati). */
  guardiaNonSalvati: () => Promise<boolean>
  openProject: () => Promise<void>
  openStory: () => Promise<void>
  /** [Studio 1.5] Apre la storia passata dal sistema (doppio clic su un .fav). */
  openRequestedStory: () => Promise<void>
  newProject: () => Promise<void>
  /** [1.2.1] La storia d'esempio della guida. */
  openExample: () => Promise<void>
  /** [1.2.1] La guida in PDF. */
  openGuide: () => Promise<void>
  refreshTree: () => Promise<void>
  openFile: (node: FileNode) => Promise<void>
  closeFile: (path: string) => void
  setActive: (path: string) => void
  updateContent: (path: string, content: string) => void
  saveFile: (path: string) => Promise<boolean>
  saveActive: () => Promise<boolean>
  saveAll: () => Promise<boolean>
  setLexicon: (lex: EngineLexicon) => void
  setSidecarStatus: (s: SidecarStatus) => void
  setCursor: (line: number, column: number) => void
  compileFile: (path: string, source?: string, sources?: Record<string, string>) => Promise<void>
  compileActive: () => Promise<void>
  requestReveal: (path: string, line: number, col: number) => void
  // Dock destro
  setRightTab: (tab: RightTab) => void
  closeDock: () => void
  setSezione: (sezione: Sezione) => void
  setAffiancaTesto: (v: boolean) => void
  setProvaLato: (lato: 'stato' | 'mappa' | 'debug') => void
  setZoom: (z: number) => void
  setEsploraAperto: (v: boolean) => void
  setProblemiAperti: (v: boolean) => void
  // Gioco (Fase 3)
  startGame: () => Promise<void>
  startGameWith: (path: string, source?: string, sources?: Record<string, string>) => Promise<void>
  launchGameWindow: () => void
  sendGameCommand: (command: string) => Promise<void>
  resetGame: () => Promise<void>
  saveGame: () => Promise<void>
  loadGame: () => Promise<void>
  clearGameNotice: () => void
  clearEditError: () => void
  // Mappa + Inspector (Fase 4)
  loadWorldGraph: () => Promise<void>
  loadWorldSnapshot: () => Promise<void>
  // Debugger (Fase 5)
  loadDebugHistory: () => Promise<void>
  // Guardia «modifiche non salvate»: apre il modal e attende la scelta
  askUnsaved: (names: string[]) => Promise<UnsavedChoice>
  resolveUnsaved: (choice: UnsavedChoice) => void
  // Editor visuali (Fase 6a)
  loadOutline: () => Promise<void>
  // Editor di regole/eventi (Fase 6c)
  loadRules: () => Promise<void>
  // Pannello Stati & Contatori
  loadVariables: () => Promise<void>
  // [1.6.0 / B3] Pannello Relazioni di prima classe
  loadRelations: () => Promise<void>
  // Editor dialoghi/NPC (Fase 6b)
  loadDialogues: () => Promise<void>
  loadWords: () => Promise<void>
  loadStory: () => Promise<void>
  // [1.6.0] Analisi di vincibilità (overlay/pannello della mappa).
  loadWinnability: () => Promise<void>
  mapAddConnection: (
    fromId: string,
    direction: string,
    toId: string,
    opposite?: string,
    // [1.6.0 / Q2] true = collegamento a senso unico («senza ritorno»).
    oneWay?: boolean
  ) => Promise<void>
  mapDeleteConnection: (aId: string, bId: string) => Promise<void>
  mapAddRoom: (name: string) => Promise<void>
  // Cambia direzione e/o destinazione di un'uscita, vista da `daId`; la toglie.
  // [1.6.0 / Q2] `oneWay` (se dato) rende/toglie il «senza ritorno» di un'uscita esplicita.
  cambiaUscita: (a: {
    daId: string
    uscita: OutlineExit
    direzione?: string
    versoId?: string
    opposta?: string
    oneWay?: boolean
  }) => Promise<void>
  eliminaUscita: (uscita: OutlineExit) => Promise<void>
  // [Studio 1.1] Il cuore delle modifiche: applica N modifiche, anche su file diversi.
  // [Studio 1.2] `etichetta` dice che cosa è cambiato (per «Annulla»); `senzaStorico`
  // la tiene fuori dalla pila (lo usa l'annulla stesso).
  /**
   * `rev`: la revisione del testo su cui sono state calcolate le modifiche (di solito
   * `modelliRev` al momento del clic). Se il testo nel frattempo è cambiato, niente si
   * scrive: si ricaricano i pannelli e si chiede di ripetere.
   */
  applica: (mods: Modifica[], etichetta?: string, senzaStorico?: boolean, rev?: number) => Promise<boolean>
  // [Studio 1.2] Toglie una frase e ne scrive un'altra in coda, in un passo solo (per gli
  // spostamenti verso una stanza o un contenitore definiti più in basso).
  spostaInCoda: (vecchia: OutlineSpan | null, spec: SerializeSpec, etichetta?: string) => Promise<boolean>
  // [Studio 1.2] Il nome di una cosa nuova è libero? null = sì, altrimenti il perché.
  nomeOccupato: (nome: string) => string | null
  ricarica: () => Promise<void>
  // Editor oggetti (6a.4): genera/sostituisce o elimina una frase.
  /** true = scritta; false = non scritta (il perché è in editError). */
  applyStatement: (spec: SerializeSpec, span?: OutlineSpan | null) => Promise<boolean>
  deleteStatement: (span: OutlineSpan, etichetta?: string) => Promise<void>
  // [1.2.3 / motore 1.5] Toglie UN nome a un oggetto o a un personaggio. Se la frase ne
  // elenca altri («si chiamano anche "a", "b" e "c"»), la riscrive con quelli che restano.
  togliNome: (entita: string, nome: OutlineProperty, tutti: OutlineProperty[]) => Promise<void>
  // Editor dialoghi (6b): appende PIÙ frasi in un solo edit (es. un nodo = battuta
  // + nodo d'ingresso + opzioni), evitando lo staleness degli span fra edit separati.
  appendStatements: (specs: SerializeSpec[]) => Promise<boolean>
  /**
   * [Studio 1.5] Più frasi in UNA modifica (un solo passo d'annullamento, nessuna riga
   * che slitta fra l'una e l'altra): ogni voce sostituisce la frase di `span`, la toglie
   * (`elimina`) o, senza span, si aggiunge in fondo.
   */
  scriviFrasi: (voci: { spec?: SerializeSpec; span?: OutlineSpan | null; elimina?: boolean }[], etichetta?: string) => Promise<boolean>
  // [Studio 1.1] Riordina il testo in modo sensato: ogni file della storia, nel suo file.
  riordinaStoria: () => Promise<void>
  // [Studio 1.1] Rinomina una stanza/un oggetto in tutte le frasi che lo citano.
  rinominaElemento: (nome: string, nuovoNome: string) => Promise<boolean>
  riferimentiElemento: (nome: string) => Promise<ReferencesResult | null>
  eliminaFrasi: (spans: OutlineSpan[], etichetta?: string, rev?: number) => Promise<boolean>
  // [Fase 7] Esporta la storia come HTML autoportante (dialogo di salvataggio).
  exportGame: () => Promise<void>
  // Rinomina un nodo di dialogo PROPAGANDO il nuovo nome a tutte le frasi che lo
  // citano (battuta, opzioni del nodo, nodo d'ingresso, ogni «conduce al nodo»).
  renameDialogueNode: (oldLabel: string, newLabel: string) => Promise<void>
  // Elimina un intero nodo: la battuta + tutte le sue opzioni + l'eventuale
  // «comincia con» che vi punta.
  deleteDialogueNode: (label: string) => Promise<void>
  // [Studio 1.1] Storie a più file e «Salva con nome».
  aggiornaInclusioni: () => Promise<void>
  impostaDestinazioneNuovi: (path: string | null) => void
  nuovoFileStoria: (nome: string, includi: boolean) => Promise<boolean>
  includiFile: (percorso: string, radice?: string) => Promise<boolean>
  togliInclusione: (percorso: string) => Promise<boolean>
  salvaConNome: () => Promise<void>
  salvaProgettoCome: () => Promise<void>
}

function linguaDa(name: string): string {
  return name.toLowerCase().endsWith('.fav') ? FAVELLA_LANG_ID : 'plaintext'
}

/**
 * Direzioni verticali comuni NON native di FAVELLA (le native sono solo
 * nord/sud/est/ovest). Se l'autore ne sceglie una dalla mappa e non è ancora
 * dichiarata, l'IDE la auto-dichiara con la sua opposta ("Alto e basso sono
 * direzioni opposte."). Per ogni altra direzione non dichiarata si avvisa.
 */
const OPPOSTE_VERTICALI: Record<string, string> = {
  alto: 'basso',
  basso: 'alto',
  sopra: 'sotto',
  sotto: 'sopra'
}

/**
 * Spezza l'output del motore in righe per la console, senza la riga vuota finale.
 * Rimuove le righe dell'ELENCO numerato delle opzioni di dialogo (formato del
 * motore «  N. testo»): nell'IDE le opzioni sono rese come bottoni, quindi nel
 * testo sarebbero un doppione. La battuta dell'NPC (senza numero) resta.
 */
/** Una riga del racconto della Prova, col suo tipo (vedi righeConsole). */
export interface RigaRacconto {
  tipo: 'stanza' | 'comando' | 'testo' | 'vuota' | 'errore' | 'fine'
  testo: string
}

// Senza eventi (un motore vecchio): le opzioni numerate dei dialoghi hanno i loro pulsanti.
const RE_OPZIONE_DIALOGO = /^ {2}\d+\. /

/**
 * [Studio 1.5] Il racconto dagli EVENTI del motore, ognuno col suo tipo: il titolo di una
 * stanza è un titolo, le opzioni di un dialogo non si ripetono (hanno i loro pulsanti), il
 * resto è testo. Prima lo si indovinava dal testo: una descrizione con «1. …» perdeva la
 * riga, e «> …» o «--- … ---» scritti dall'autore diventavano un comando o un titolo.
 */
function righeConsole(output: string, eventi?: EngineOutputEvent[]): RigaRacconto[] {
  const righe: RigaRacconto[] = []
  if (eventi && eventi.length > 0) {
    for (const ev of eventi) {
      if (ev.tipo === 'opzione' || (ev.tipo as string) === 'segnale' || (ev.tipo as string) === 'stato') continue
      if (ev.stacco && righe.length > 0) righe.push({ tipo: 'vuota', testo: '' })
      if ((ev.tipo as string) === 'comando') {
        righe.push({ tipo: 'comando', testo: ev.testo })
        continue
      }
      for (const l of ev.testo.replace(/\r\n?/g, '\n').split('\n')) {
        if (ev.tipo === 'stanza' || (ev.tipo === 'intestazione' && /^-{3}.*-{3}$/.test(l.trim()))) {
          // Il titolo di una stanza, e quello della storia in testa: titoli veri.
          righe.push({ tipo: 'stanza', testo: l.trim().replace(/^-{3}\s*(.*?)\s*-{3}$/, '$1') })
        } else if (ev.tipo === 'errore') {
          righe.push({ tipo: 'errore', testo: l })
        } else if (ev.tipo === 'fine') {
          righe.push({ tipo: l === '' ? 'vuota' : 'fine', testo: l })
        } else {
          righe.push({ tipo: l === '' ? 'vuota' : 'testo', testo: l })
        }
      }
    }
  } else if (output) {
    for (const l of output.replace(/\r\n?/g, '\n').split('\n')) {
      if (RE_OPZIONE_DIALOGO.test(l)) continue
      const titolo = /^---\s*(.+?)\s*---$/.exec(l)
      righe.push(titolo ? { tipo: 'stanza', testo: titolo[1] } : { tipo: l === '' ? 'vuota' : 'testo', testo: l })
    }
  }
  while (righe.length && righe[righe.length - 1].tipo === 'vuota') righe.pop()
  while (righe.length && righe[0].tipo === 'vuota') righe.shift()
  return righe
}

/**
 * Il messaggio di un errore, senza il prefisso tecnico che Electron aggiunge agli errori
 * che passano fra le finestre («Error invoking remote method 'rpc': Error: …»).
 */
function messaggioErrore(e: unknown): string {
  const testo = e instanceof Error ? e.message : String(e)
  return testo.replace(/^Error invoking remote method '[^']+':\s*(?:\w*Error:\s*)?/, '')
}

// [Studio 0.10] Preferenze d'interfaccia: persistite, best-effort.
function leggiPref<T>(chiave: string, def: T, valida: (v: unknown) => v is T): T {
  try {
    const grezzo = localStorage.getItem('favella.' + chiave)
    if (grezzo !== null) {
      const v = JSON.parse(grezzo)
      if (valida(v)) return v
    }
  } catch {
    /* ignora: si usa il default */
  }
  return def
}
function salvaPref(chiave: string, valore: unknown): void {
  try {
    localStorage.setItem('favella.' + chiave, JSON.stringify(valore))
  } catch {
    /* persistenza best-effort */
  }
}
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const isZoom = (v: unknown): v is number => typeof v === 'number' && v >= 0.8 && v <= 3
const isLato = (v: unknown): v is 'stato' | 'mappa' | 'debug' => v === 'stato' || v === 'mappa' || v === 'debug'
// L'ultima sotto-scheda aperta in ogni sezione (si riparte da dove si era).
const ultimaSotto: Partial<Record<Sezione, Exclude<RightTab, null>>> = {}

// --- Storie a più file ---------------------------------------------------------
//
// Una storia può stare in un file solo o essere divisa in moduli: il file principale
// include gli altri con «Includi "nome.fav".». Tutto ciò che Studio fa sul mondo (le
// mappe, gli editor, la prova) lavora sulla STORIA intera, cioè sul file principale con i
// suoi moduli, qualunque file sia aperto nell'editor.

export interface InfoStoria {
  /** Il file principale: quello che nessun altro include. */
  radice: string
  /** La radice e i moduli che include, nell'ordine d'inclusione. */
  membri: string[]
  grafo: GrafoInclusioni
}

// Quando un modulo è incluso da più storie, si resta su quella dove si era.
let ultimaRadice: string | null = null

/** Il grafo delle inclusioni: quello letto dal disco, con i buffer aperti (più nuovi) sopra. */
export function grafoCorrente(disco: GrafoInclusioni, aperti: OpenFile[]): GrafoInclusioni {
  const out: GrafoInclusioni = { ...disco }
  const perChiave = new Map<string, string>()
  for (const k of Object.keys(disco)) perChiave.set(chiave(k), k)
  for (const f of aperti) {
    if (!f.path.toLowerCase().endsWith('.fav')) continue
    const k = perChiave.get(chiave(f.path)) ?? f.path
    out[k] = estraiInclusioni(f.content, f.path)
  }
  return out
}

export function infoStoria(
  s: Pick<StudioState, 'activePath' | 'openFiles' | 'inclusioniDisco'>
): InfoStoria | null {
  if (!s.activePath || !s.activePath.toLowerCase().endsWith('.fav')) return null
  const grafo = grafoCorrente(s.inclusioniDisco, s.openFiles)
  const radice = radiceDi(s.activePath, grafo, ultimaRadice)
  ultimaRadice = radice
  return { radice, membri: membriDi(radice, grafo), grafo }
}

/** I buffer dei file .fav aperti (anche non salvati): il motore li legge al posto del disco. */
function fontiAperte(aperti: OpenFile[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const f of aperti) if (f.path.toLowerCase().endsWith('.fav')) out[f.path] = f.content
  return out
}

interface ContestoStoria {
  radice: string
  /** Il buffer della radice, se aperta (altrimenti il motore la legge dal disco). */
  sorgente: string | undefined
  fonti: Record<string, string>
}

function contestoStoria(s: StudioState): ContestoStoria | null {
  const st = infoStoria(s)
  if (!st) return null
  const fonti = fontiAperte(s.openFiles)
  const k = Object.keys(fonti).find((x) => stessoFile(x, st.radice))
  return { radice: st.radice, sorgente: k ? fonti[k] : undefined, fonti }
}

/** Dove vanno le cose nuove: il file scelto, o quello aperto se è della storia, o la radice. */
function destinazioneEffettiva(s: StudioState): string | null {
  const st = infoStoria(s)
  if (!st) return null
  if (s.destinazioneNuovi && st.membri.some((m) => stessoFile(m, s.destinazioneNuovi))) return s.destinazioneNuovi
  if (s.activePath && st.membri.some((m) => stessoFile(m, s.activePath))) return s.activePath
  return st.radice
}

async function serializza(
  spec: SerializeSpec
): Promise<{ ok: true; testo: string } | { ok: false; errore: string }> {
  try {
    // [Studio 1.5] Con la storia davanti, il motore scrive la frase nello stile dell'autore
    // (gli articoli di stati e contatori, le preposizioni dei luoghi). Non costa una
    // compilazione: lo stile viene dalla stessa analisi che alimenta i pannelli.
    const ctx = contestoStoria(useStudio.getState())
    const r = ctx
      ? await window.favella.serializeStatement(spec, ctx.radice, ctx.sorgente, ctx.fonti)
      : await window.favella.serializeStatement(spec)
    if (!r.ok || !r.text) return { ok: false, errore: r.error ?? 'Operazione non riuscita.' }
    return { ok: true, testo: r.text }
  } catch (e) {
    return { ok: false, errore: 'Errore di serializzazione: ' + messaggioErrore(e) }
  }
}

/**
 * Una direzione, pronta per una frase «collega»: se non è ancora valida nel mondo va
 * dichiarata IN COPPIA OPPOSTA (quella data dall'autore, o quella di default per le
 * verticali comuni). Restituisce la frase di dichiarazione (vuota se non serve) e
 * l'opposta, che serve a riscrivere i ritorni.
 */
async function preparaDirezione(
  outline: Outline,
  dir: string,
  opposta?: string
): Promise<{ ok: true; dichiarazione: string; opposta: string } | { ok: false; errore: string }> {
  if (outline.directions.includes(dir)) {
    return { ok: true, dichiarazione: '', opposta: outline.oppositeDirections?.[dir] ?? OPPOSTE_VERTICALI[dir] ?? '' }
  }
  const opp = (opposta ?? '').trim().toLowerCase() || OPPOSTE_VERTICALI[dir]
  if (!opp) {
    return {
      ok: false,
      errore: `«${dir}» non è una direzione valida. Usa «Nuova direzione» per dichiararla con la sua opposta.`
    }
  }
  const r = await serializza({ op: 'direction_decl', a: dir, b: opp })
  if (!r.ok) return r
  return { ok: true, dichiarazione: r.testo + '\n', opposta: opp }
}

/**
 * [Studio 1.5] Il ritorno automatico di un collegamento nuovo non deve rubare un'uscita
 * che l'altra stanza ha già verso un'altra parte: il motore la sovrascriveva in silenzio
 * (e l'altro collegamento diventava a senso unico). Un messaggio, o null se va bene.
 */
function ritornoOccupato(outline: Outline, da: OutlineRoom, a: OutlineRoom, opposta: string, ignora?: OutlineExit): string | null {
  if (!opposta || da.id === a.id) return null
  const gia = a.exits.find((e) => e.direction === opposta && e.to !== da.id && e !== ignora)
  if (!gia) return null
  const verso = outline.rooms.find((r) => r.id === gia.to)?.name ?? gia.to
  return `Il ritorno passerebbe da ${opposta} di «${a.name}», che porta già a «${verso}»: scegli un’altra direzione, oppure spunta «senza ritorno».`
}

let contatoreAvvisi = 0

/** Questa finestra: lo Studio o la finestra di gioco a parte (caricata con #game). */
export const QUESTA_FINESTRA: 'studio' | 'finestra' =
  typeof window !== 'undefined' && window.location.hash.replace(/^#/, '') === 'game' ? 'finestra' : 'studio'

/** Lo stato di un progetto appena aperto: niente file, niente pannelli, niente partita. */
const PROGETTO_VUOTO: Partial<StudioState> = {
  openFiles: [],
  activePath: null,
  problems: [],
  problemsFile: null,
  worldSummary: null,
  reveal: null,
  rightTab: null,
  gameLines: [],
  gameState: null,
  gameButtons: null,
  gameRunning: false,
  gameError: null,
  editError: null,
  worldGraph: null,
  sessionGraph: null,
  worldSnapshot: null,
  debugHistory: [],
  outline: null,
  rules: null,
  variables: null,
  relations: null,
  dialogues: null,
  words: null,
  story: null,
  winnability: null,
  pendingEdit: null,
  inclusioniDisco: {},
  destinazioneNuovi: null,
  storicoPannelli: [],
  selezione: null
}

/**
 * Dopo l'apertura di una cartella: se c'è una sola storia (un file .fav che nessun altro
 * include), la si apre subito. Con più storie si lascia scegliere.
 */
async function apriStoriaPrincipale(get: () => StudioState): Promise<void> {
  const s = get()
  const grafo = s.inclusioniDisco
  const fav = Object.keys(grafo)
  if (fav.length === 0) return
  const incluse = new Set(Object.values(grafo).flat().map(chiave))
  const radici = fav.filter((f) => !incluse.has(chiave(f)))
  if (radici.length !== 1) return
  await s.openFile({ name: nomeFile(radici[0]), path: radici[0], type: 'file' })
}

// Le modifiche dei pannelli, in fila (vedi applica).
let codaModifiche: Promise<unknown> = Promise.resolve()

/** Al massimo tanti passi annullabili dai pannelli. */
const MAX_STORICO = 60

/**
 * Applica N modifiche, anche su file diversi: calcola il testo nuovo di ogni file
 * toccato (una frase può stare in un file incluso), lo mette nei buffer (con l'annulla
 * nativo di Monaco per il file aperto), ricorda il prima/dopo per «Annulla» e ricarica i
 * pannelli. Niente si salva da solo: i file cambiati restano «da salvare».
 */
async function applicaOra(mods: Modifica[], etichetta?: string, senzaStorico?: boolean, rev?: number): Promise<boolean> {
  const set = useStudio.setState
  const get = useStudio.getState
  set({ editError: null })
  if (mods.length === 0) return true
  // [Studio 1.5] Le righe di una frase valgono per il testo su cui il pannello le ha lette.
  // Se nel frattempo il testo è cambiato (si è scritto accanto, un'altra modifica è
  // passata prima), la stessa riga può essere un'altra frase: prima la si cancellava.
  if (rev !== undefined && rev !== get().revisione) {
    set({ editError: 'Il testo è cambiato mentre facevi questa modifica: ho aggiornato i pannelli, ripetila.' })
    void get().ricarica()
    return false
  }
  const s = get()
  const destinazione = destinazioneEffettiva(s)
  if (!destinazione) {
    set({ editError: 'Apri un file .fav per modificare la storia.' })
    return false
  }
  // Il testo di partenza di ogni file toccato: il buffer se è aperto, altrimenti il disco.
  const dati = new Map<string, FileDaModificare>()
  const daDisco = new Map<string, string>()
  const toccati = new Set<string>()
  for (const m of mods) {
    toccati.add(m.tipo === 'aggiungi' ? (m.file ?? destinazione) : m.tipo === 'file' ? m.file : m.span.file)
  }
  for (const f of toccati) {
    const aperto = s.openFiles.find((x) => stessoFile(x.path, f))
    if (aperto) {
      dati.set(chiave(f), { file: aperto.path, contenuto: aperto.content })
      continue
    }
    try {
      const testo = (await window.favella.readFile(f)).replace(/\r\n?/g, '\n')
      dati.set(chiave(f), { file: f, contenuto: testo })
      daDisco.set(chiave(f), testo)
    } catch (e) {
      set({ editError: `Non riesco a leggere «${nomeFile(f)}»: ${messaggioErrore(e)}` })
      return false
    }
  }
  const esito = calcolaContenuti(mods, dati, destinazione)
  if (!esito.ok) {
    set({ editError: esito.errore })
    void get().ricarica()
    return false
  }
  const prima: Record<string, string> = {}
  const dopo: Record<string, string> = {}
  for (const [k, nuovo] of esito.contenuti) {
    const info = dati.get(k)!
    prima[info.file] = info.contenuto
    dopo[info.file] = nuovo
  }
  set((cur) => {
    const aperti = cur.openFiles.slice()
    for (const [k, nuovo] of esito.contenuti) {
      const i = aperti.findIndex((x) => chiave(x.path) === k)
      if (i >= 0) {
        aperti[i] = { ...aperti[i], content: nuovo }
      } else {
        const info = dati.get(k)!
        // Il percorso come lo conosce Studio (l'albero, le inclusioni), non come lo scrive
        // il motore («…\\capitoli\\../comuni/x.fav»): così il file non si apre due volte.
        const percorso = percorsoNoto(info.file, cur)
        aperti.push({
          path: percorso,
          name: nomeFile(percorso),
          content: nuovo,
          savedContent: daDisco.get(k) ?? info.contenuto,
          language: linguaDa(info.file)
        })
      }
    }
    const perAttivo = cur.activePath ? esito.contenuti.get(chiave(cur.activePath)) : undefined
    const passo: PassoPannello = { etichetta: etichetta ?? etichettaDi(mods), prima, dopo }
    return {
      openFiles: aperti,
      revisione: cur.revisione + 1,
      storicoPannelli: senzaStorico ? cur.storicoPannelli : [...cur.storicoPannelli, passo].slice(-MAX_STORICO),
      pendingEdit:
        perAttivo !== undefined
          ? { path: cur.activePath as string, finale: perAttivo, nonce: (cur.pendingEdit?.nonce ?? 0) + 1 }
          : cur.pendingEdit
    }
  })
  await get().ricarica()
  return true
}

/** Il percorso di un file come lo conosce Studio (albero o inclusioni), se c'è; altrimenti ripulito. */
function percorsoNoto(percorso: string, s: StudioState): string {
  const k = chiave(percorso)
  for (const f of Object.keys(s.inclusioniDisco)) if (chiave(f) === k) return f
  for (const lista of Object.values(s.inclusioniDisco)) for (const f of lista) if (chiave(f) === k) return f
  return normalizza(percorso)
}

/**
 * Dopo un'eliminazione dai pannelli: l'avviso con «Annulla» a portata di mano.
 * [Studio 1.5] L'«Annulla» dell'avviso annulla QUELLA modifica, e solo finché è l'ultima:
 * prima annullava l'ultima in pila, anche se era un'altra fatta dopo.
 */
function avvisaConAnnulla(etichetta: string): void {
  const st = useStudio.getState()
  const passo = st.storicoPannelli[st.storicoPannelli.length - 1]
  if (!passo) {
    st.avvisa(etichetta + '.', { tipo: 'ok' })
    return
  }
  st.avvisa(etichetta + '.', {
    tipo: 'ok',
    azione: {
      etichetta: 'Annulla',
      esegui: () => {
        const ora = useStudio.getState()
        if (ora.storicoPannelli[ora.storicoPannelli.length - 1] !== passo) {
          ora.avvisa('Dopo quella modifica ne hai fatte altre: per tornare indietro usa «Annulla» del menu, un passo alla volta.', {
            tipo: 'errore'
          })
          return
        }
        void ora.annullaModificaPannello()
      }
    }
  })
}

/** Un nome generico per una modifica senza etichetta. */
function etichettaDi(mods: Modifica[]): string {
  if (mods.every((m) => m.tipo === 'elimina')) return mods.length === 1 ? 'Frase tolta' : `${mods.length} frasi tolte`
  if (mods.every((m) => m.tipo === 'aggiungi')) return 'Frase aggiunta'
  if (mods.some((m) => m.tipo === 'file')) return 'Testo riscritto'
  return 'Modifica'
}

export const useStudio = create<StudioState>((set, get) => ({
  projectRoot: null,
  tree: [],
  openFiles: [],
  activePath: null,
  lexicon: null,
  sidecarStatus: 'starting',
  cursor: { line: 1, column: 1 },
  problems: [],
  problemsFile: null,
  worldSummary: null,
  compiling: false,
  reveal: null,
  rightTab: null,
  gameLines: [],
  gameState: null,
  gameButtons: null,
  gameRunning: false,
  gameBusy: false,
  gameError: null,
  gameNotice: null,
  editError: null,
  worldGraph: null,
  worldSnapshot: null,
  worldLoading: false,
  debugHistory: [],
  debugLoading: false,
  unsavedPrompt: null,
  outline: null,
  outlineLoading: false,
  rules: null,
  rulesLoading: false,
  variables: null,
  variablesLoading: false,
  relations: null,
  relationsLoading: false,
  dialogues: null,
  dialoguesLoading: false,
  words: null,
  wordsLoading: false,
  story: null,
  storyLoading: false,
  winnability: null,
  winnabilityLoading: false,
  pendingEdit: null,
  inclusioniDisco: {},
  revisione: 0,
  editErrorN: 0,
  modelliRev: -1,
  sessionGraph: null,
  destinazioneNuovi: null,
  affiancaTesto: leggiPref('affiancaTesto', false, isBool),
  provaLato: leggiPref('provaLato', 'stato', isLato),
  zoom: leggiPref('zoom', 1.1, isZoom),
  esploraAperto: leggiPref('esploraAperto', true, isBool),
  problemiAperti: leggiPref('problemiAperti', false, isBool),
  updaterStatus: { type: 'idle' },
  updateModalOpen: false,
  avvisi: [],
  storicoPannelli: [],
  selezione: null,
  partitaAltrove: false,
  aspetto: leggiPref('aspetto', ASPETTO_PREDEFINITO, isAspetto),
  aggiornamentiAuto: false,

  setAspetto: (a) => {
    const nuovo = { ...get().aspetto, ...a }
    salvaPref('aspetto', nuovo)
    set({ aspetto: nuovo })
  },
  setAggiornamentiAuto: (v) => set({ aggiornamentiAuto: v }),
  rispondiAggiornamentiAuto: async (v) => {
    set({ aggiornamentiAuto: v })
    await window.favella.setAutoUpdates(v)
  },

  avvisa: (testo, opzioni) => {
    const id = ++contatoreAvvisi
    const avviso: Avviso = { id, testo, tipo: opzioni?.tipo ?? 'info', azione: opzioni?.azione }
    // Al massimo quattro avvisi a schermo: il più vecchio lascia il posto.
    set((s) => ({ avvisi: [...s.avvisi.slice(-3), avviso] }))
    // [Studio 1.5] Gli errori restano a lungo (e si chiudono con la ×); un avviso non
    // sparisce mentre il puntatore o il fuoco ci stanno sopra (chi ingrandisce lo schermo
    // ci arriva dopo). Prima un errore di salvataggio restava sette secondi.
    const durata = opzioni?.durata ?? (opzioni?.tipo === 'errore' ? 20000 : opzioni?.azione ? 12000 : 6000)
    const togli = (): void => {
      const zona = document.querySelector('.avvisi')
      if (zona && (zona.matches(':hover') || zona.contains(document.activeElement))) {
        setTimeout(togli, 2000)
        return
      }
      get().togliAvviso(id)
    }
    setTimeout(togli, durata)
  },
  togliAvviso: (id) => set((s) => ({ avvisi: s.avvisi.filter((a) => a.id !== id) })),

  // Annulla l'ultima modifica fatta dai pannelli (anche su file non aperti nell'editor).
  // Se nel frattempo il testo è cambiato a mano, non si tocca niente: lo si dice.
  annullaModificaPannello: async () => {
    const pila = get().storicoPannelli
    const passo = pila[pila.length - 1]
    if (!passo) return
    const aperti = get().openFiles
    for (const [percorso, dopo] of Object.entries(passo.dopo)) {
      const f = aperti.find((x) => stessoFile(x.path, percorso))
      let attuale: string | null = f ? f.content : null
      if (!f) {
        try {
          attuale = (await window.favella.readFile(percorso)).replace(/\r\n?/g, '\n')
        } catch {
          attuale = null
        }
      }
      if (attuale !== dopo) {
        set({ storicoPannelli: pila.slice(0, -1) })
        get().avvisa('Non posso annullare: il testo è cambiato dopo quella modifica. Usa Ctrl+Z nel testo.', {
          tipo: 'errore'
        })
        return
      }
    }
    set({ storicoPannelli: pila.slice(0, -1) })
    const ok = await get().applica(
      Object.entries(passo.prima).map(([file, testo]) => ({ tipo: 'file' as const, file, testo })),
      undefined,
      true,
      get().revisione
    )
    if (ok) get().avvisa(`Annullato: ${passo.etichetta.toLowerCase()}.`, { tipo: 'ok' })
  },

  richiediSelezione: (tipo, id) =>
    set((s) => ({ selezione: { tipo, id, nonce: (s.selezione?.nonce ?? 0) + 1 } })),

  setPartitaAltrove: (v) => set({ partitaAltrove: v }),

  guardiaNonSalvati: async () => {
    const sporchi = get().openFiles.filter((f) => f.content !== f.savedContent)
    if (sporchi.length === 0) return true
    const scelta = await get().askUnsaved(sporchi.map((f) => f.name))
    if (scelta === 'cancel') return false
    if (scelta === 'save') return get().saveAll()
    return true
  },

  // [Studio 1.2] Aprire o creare un altro progetto chiude quello di prima: prima si chiede
  // dei file non salvati (prima della 1.2 restavano aperti, ma fuori dalla cartella del
  // progetto nuovo non si potevano più salvare), poi si riparte puliti.
  openProject: async () => {
    if (!(await get().guardiaNonSalvati())) return
    const res = await window.favella.openProject()
    if (!res) return
    set({ ...PROGETTO_VUOTO, projectRoot: res.root, tree: res.tree })
    await get().aggiornaInclusioni()
    await apriStoriaPrincipale(get)
  },

  openStory: async () => {
    if (!(await get().guardiaNonSalvati())) return
    const res = await window.favella.openStoryFile()
    if (!res) return
    set({ ...PROGETTO_VUOTO, projectRoot: res.root, tree: res.tree })
    await get().aggiornaInclusioni()
    await get().openFile({ name: nomeFile(res.openPath), path: res.openPath, type: 'file' })
  },

  openRequestedStory: async () => {
    if (!(await get().guardiaNonSalvati())) return
    const res = await window.favella.openRequestedStory()
    if (!res) return
    set({ ...PROGETTO_VUOTO, projectRoot: res.root, tree: res.tree })
    await get().aggiornaInclusioni()
    await get().openFile({ name: nomeFile(res.openPath), path: res.openPath, type: 'file' })
  },

  newProject: async () => {
    if (!(await get().guardiaNonSalvati())) return
    const res = await window.favella.newProject()
    if (!res) return
    set({ ...PROGETTO_VUOTO, projectRoot: res.root, tree: res.tree })
    await get().aggiornaInclusioni()
    // Apre subito la storia appena creata.
    await get().openFile({ name: nomeFile(res.openPath), path: res.openPath, type: 'file' })
  },

  openExample: async () => {
    if (!(await get().guardiaNonSalvati())) return
    let res
    try {
      res = await window.favella.openExample()
    } catch (e) {
      get().avvisa('Non riesco ad aprire la storia d’esempio: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    if (!res) return
    set({ ...PROGETTO_VUOTO, projectRoot: res.root, tree: res.tree })
    await get().aggiornaInclusioni()
    await get().openFile({ name: nomeFile(res.openPath), path: res.openPath, type: 'file' })
  },

  openGuide: async () => {
    const r = await window.favella.openGuide()
    if (!r.ok) get().avvisa(r.message ?? 'Non riesco ad aprire la guida.', { tipo: 'errore' })
  },

  refreshTree: async () => {
    const root = get().projectRoot
    if (!root) return
    set({ tree: await window.favella.refreshTree(root) })
    await get().aggiornaInclusioni()
  },

  openFile: async (node) => {
    if (node.type !== 'file') return
    const esistente = get().openFiles.find((f) => stessoFile(f.path, node.path))
    if (esistente) {
      set({ activePath: esistente.path })
      return
    }
    // Normalizza i fine-riga a LF: gli span del round-trip (sidecar) e gli splice
    // degli editor visuali (split('\n')) assumono LF. Un file CRLF (editor
    // esterno, git autocrlf) farebbe slittare gli splice corrompendo il sorgente.
    // Al salvataggio il file resta LF: è la convenzione dei .fav.
    let letto: string
    try {
      letto = await window.favella.readFile(node.path)
    } catch (e) {
      get().avvisa(`Non riesco ad aprire «${node.name}»: ${messaggioErrore(e)}`, { tipo: 'errore' })
      return
    }
    const content = letto.replace(/\r\n?/g, '\n')
    const file: OpenFile = {
      path: node.path,
      name: node.name,
      content,
      savedContent: content,
      language: linguaDa(node.name)
    }
    set((s) => ({ openFiles: [...s.openFiles, file], activePath: node.path }))
  },

  closeFile: (path) => {
    set((s) => {
      const rimasti = s.openFiles.filter((f) => !stessoFile(f.path, path))
      let active = s.activePath
      if (stessoFile(active, path)) {
        active = rimasti.length ? rimasti[rimasti.length - 1].path : null
      }
      return { openFiles: rimasti, activePath: active }
    })
  },

  setActive: (path) => set({ activePath: path }),

  updateContent: (path, content) => {
    // Lo stesso testo (Monaco che rimanda una modifica arrivata dai pannelli) non è una
    // modifica: non deve invalidare i pannelli appena ricaricati.
    const f = get().openFiles.find((x) => stessoFile(x.path, path))
    if (!f || f.content === content) return
    set((s) => ({
      openFiles: s.openFiles.map((x) => (stessoFile(x.path, path) ? { ...x, content } : x)),
      revisione: s.revisione + 1
    }))
  },

  // [Studio 1.2] Si segna come salvato il testo SCRITTO, non quello di adesso: se si
  // continua a scrivere mentre il salvataggio è in corso, il file resta «da salvare».
  // Un errore di scrittura si dice (prima finiva in console e il file sembrava salvato).
  saveFile: async (path) => {
    const file = get().openFiles.find((f) => stessoFile(f.path, path))
    if (!file) return true
    path = file.path
    const scritto = file.content
    try {
      await window.favella.writeFile(path, scritto)
    } catch (e) {
      get().avvisa(`Non riesco a salvare «${file.name}»: ${messaggioErrore(e)}`, { tipo: 'errore' })
      return false
    }
    set((s) => ({
      openFiles: s.openFiles.map((f) => (f.path === path ? { ...f, savedContent: scritto } : f)),
      inclusioniDisco: { ...s.inclusioniDisco, [path]: estraiInclusioni(scritto, path) }
    }))
    return true
  },

  saveActive: async () => {
    const active = get().activePath
    return active ? get().saveFile(active) : true
  },

  saveAll: async () => {
    const sporchi = get().openFiles.filter((f) => f.content !== f.savedContent)
    let tutti = true
    for (const f of sporchi) if (!(await get().saveFile(f.path))) tutti = false
    return tutti
  },

  setLexicon: (lex) => set({ lexicon: lex }),
  setSidecarStatus: (s) => set({ sidecarStatus: s }),
  setCursor: (line, column) => set({ cursor: { line, column } }),

  compileFile: async (path, source, sources) => {
    if (!path.toLowerCase().endsWith('.fav')) return
    set({ compiling: true })
    try {
      const res = await window.favella.compile(path, source, sources)
      set({
        problems: [...res.errors, ...res.warnings],
        problemsFile: path,
        worldSummary: res.worldSummary,
        compiling: false
      })
    } catch (e) {
      // Sidecar non pronto / in crash: mostra un problema sintetico, non azzera.
      set({
        compiling: false,
        problemsFile: path,
        problems: [
          {
            message: 'Compilazione non riuscita: ' + (e instanceof Error ? e.message : String(e)),
            file: path,
            line: null,
            col: null,
            severity: 'error',
            code: 'sidecar',
            imprecise: true
          }
        ]
      })
    }
  },

  compileActive: async () => {
    // Compila la STORIA (il file principale coi suoi moduli) sui buffer live, anche non
    // salvati: la diagnostica è sempre aggiornata, qualunque file sia aperto.
    const ctx = contestoStoria(get())
    if (!ctx) return
    await get().compileFile(ctx.radice, ctx.sorgente, ctx.fonti)
  },

  requestReveal: (path, line, col) => {
    // Un problema si corregge nel testo, nel file in cui sta (anche un modulo incluso): lo
    // si porta davanti e, se il testo non è affiancato, si torna alla Storia.
    const vai = (p: string): void =>
      set((s) => ({
        activePath: p,
        reveal: { path: p, line, col, nonce: (s.reveal?.nonce ?? 0) + 1 },
        rightTab: s.affiancaTesto ? s.rightTab : null
      }))
    const aperto = get().openFiles.find((f) => stessoFile(f.path, path))
    if (aperto) vai(aperto.path)
    else {
      const noto = percorsoNoto(path, get())
      void get().openFile({ name: nomeFile(noto), path: noto, type: 'file' }).then(() => vai(noto))
    }
  },

  // --- Dock destro ----------------------------------------------------------

  setRightTab: (tab) => set({ rightTab: tab }),
  closeDock: () => set({ rightTab: null }),

  // [Studio 0.10] Cambia sezione: la Storia è il testo (nessun pannello); le altre
  // riaprono l'ultima sotto-scheda usata, o la prima.
  setSezione: (sezione) => {
    const attuale = get().rightTab
    if (attuale) {
      const sezAttuale = SEZIONI.find((d) => d.sotto.some((x) => x.tab === attuale))
      if (sezAttuale) ultimaSotto[sezAttuale.id] = attuale
    }
    if (sezione === 'storia') {
      set({ rightTab: null })
      return
    }
    const def = SEZIONI.find((d) => d.id === sezione)
    const prima = def?.sotto[0]?.tab ?? null
    const salvata = ultimaSotto[sezione]
    set({ rightTab: salvata ?? prima })
  },
  setAffiancaTesto: (v) => {
    salvaPref('affiancaTesto', v)
    set({ affiancaTesto: v })
  },
  setProvaLato: (lato) => {
    salvaPref('provaLato', lato)
    set({ provaLato: lato })
  },
  setZoom: (z) => {
    const v = Math.max(0.8, Math.min(3, Math.round(z * 100) / 100))
    salvaPref('zoom', v)
    set({ zoom: v })
  },
  setEsploraAperto: (v) => {
    salvaPref('esploraAperto', v)
    set({ esploraAperto: v })
  },
  setProblemiAperti: (v) => {
    salvaPref('problemiAperti', v)
    set({ problemiAperti: v })
  },
  setUpdaterStatus: (updaterStatus) => set({ updaterStatus }),
  setUpdateModalOpen: (updateModalOpen) => set({ updateModalOpen }),

  // --- Gioco (Fase 3) -------------------------------------------------------

  // Avvia una partita su un file/buffer espliciti. È il cuore usato sia dal dock
  // inline (startGame) sia dalla finestra di gioco dedicata (che non ha activePath).
  startGameWith: async (path, source, sources) => {
    // La partita del motore è una sola: chi la avvia la prende (vedi game:owner).
    window.favella.claimGame(QUESTA_FINESTRA)
    set({ gameBusy: true, gameError: null, partitaAltrove: false })
    try {
      const res = await window.favella.startGame(path, source, sources)
      if (!res.ok) {
        set({
          gameBusy: false,
          gameRunning: false,
          gameState: null,
          gameButtons: null,
          gameLines: [],
          gameError: res.errors?.[0]?.message ?? 'Compilazione fallita: correggi gli errori e riprova.',
          worldSnapshot: null
        })
        return
      }
      set({
        gameBusy: false,
        gameError: null,
        gameLines: righeConsole(res.output, res.events),
        gameState: res.state,
        gameButtons: res.buttons ?? null,
        gameRunning: res.running
      })
      void get().loadSessionGraph()
      void get().loadWorldSnapshot()
      window.favella.notifyGameAdvanced() // avvisa l'IDE (pannelli live)
    } catch (e) {
      set({ gameBusy: false, gameRunning: false, gameError: messaggioErrore(e) })
    }
  },

  // Avvio inline nel dock dell'IDE (gioca il file .fav attivo, buffer live).
  startGame: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({
        rightTab: 'gioca',
        gameBusy: false,
        gameRunning: false,
        gameState: null,
        gameButtons: null,
        gameLines: [],
        gameError: 'Apri un file .fav nell’editor per avviare il gioco.'
      })
      return
    }
    set({ rightTab: 'gioca' })
    await get().startGameWith(ctx.radice, ctx.sorgente, ctx.fonti)
  },

  // [IDE] Apre la finestra di gioco dedicata sul file .fav attivo (buffer live).
  launchGameWindow: () => {
    const ctx = contestoStoria(get())
    if (!ctx) return
    void window.favella.openGameWindow(ctx.radice, ctx.sorgente, ctx.fonti)
  },

  sendGameCommand: async (command) => {
    const testo = command.trim()
    if (!testo) return
    const { gameRunning, gameBusy, partitaAltrove, gameState } = get()
    // A partita finita il motore offre ancora ANNULLA, RICOMINCIA e CARICA.
    if ((!gameRunning && !gameState?.gameOver) || gameBusy) return
    if (partitaAltrove) {
      get().avvisa('La partita ora è nell’altra finestra: premi «Riprendi qui» per ricominciarla qui.', { tipo: 'errore' })
      return
    }
    // Eco del comando del giocatore in console, poi la risposta del motore.
    set((s) => ({
      gameBusy: true,
      gameLines: [...s.gameLines, ...(s.gameLines.length ? [{ tipo: 'vuota' as const, testo: '' }] : []), { tipo: 'comando' as const, testo }]
    }))
    try {
      const res = await window.favella.sendCommand(testo)
      set((s) => ({
        gameBusy: false,
        gameLines: [...s.gameLines, ...righeConsole(res.output, res.events)],
        gameState: res.state,
        gameButtons: res.buttons ?? null,
        gameRunning: res.running
      }))
      // Aggiorna lo stato live (inspector + evidenziazione stanza sulla mappa).
      void get().loadWorldSnapshot()
      window.favella.notifyGameAdvanced() // avvisa l'IDE (pannelli live)
    } catch (e) {
      set((s) => ({
        gameBusy: false,
        gameRunning: false,
        gameLines: [...s.gameLines, { tipo: 'errore' as const, testo: messaggioErrore(e) }]
      }))
    }
  },

  resetGame: async () => {
    // La partita del motore è una sola: chi la avvia la prende (vedi game:owner).
    window.favella.claimGame(QUESTA_FINESTRA)
    set({ gameBusy: true, gameError: null, partitaAltrove: false })
    try {
      const res = await window.favella.resetGame()
      if (!res.ok) {
        set({
          gameBusy: false,
          gameRunning: false,
          gameError: res.errors?.[0]?.message ?? 'Riavvio non riuscito.'
        })
        return
      }
      set({
        gameBusy: false,
        gameError: null,
        gameLines: righeConsole(res.output, res.events),
        gameState: res.state,
        gameButtons: res.buttons ?? null,
        gameRunning: res.running
      })
      void get().loadSessionGraph()
      void get().loadWorldSnapshot()
      window.favella.notifyGameAdvanced() // avvisa l'IDE (pannelli live)
    } catch (e) {
      set({ gameBusy: false, gameRunning: false, gameError: messaggioErrore(e) })
    }
  },

  // --- Salvataggio partite (command-log) ------------------------------------

  saveGame: async () => {
    if (!get().gameState) return // nessuna partita da salvare
    try {
      const save = await window.favella.gameSave()
      const res = await window.favella.writeSaveFile(save)
      if (res.ok) set({ gameNotice: `Partita salvata (turno ${save.turn}).` })
    } catch (e) {
      set({ gameError: messaggioErrore(e) })
    }
  },

  loadGame: async () => {
    let save
    try {
      save = await window.favella.readSaveFile()
    } catch (e) {
      set({ gameError: messaggioErrore(e) })
      return
    }
    if (!save) return // annullato
    // La partita del motore è una sola: chi la avvia la prende (vedi game:owner).
    window.favella.claimGame(QUESTA_FINESTRA)
    set({ gameBusy: true, gameError: null, partitaAltrove: false })
    try {
      const res = await window.favella.gameLoad(save)
      if (!res.ok) {
        set({
          gameBusy: false,
          gameRunning: false,
          gameError: res.errors?.[0]?.message ?? 'Caricamento fallito: la storia non compila più.'
        })
        return
      }
      set({
        gameBusy: false,
        gameError: null,
        gameNotice: res.diverged
          ? 'Partita caricata, ma la storia è cambiata da quando l’hai salvata: i comandi sono stati rigiocati e il punto d’arrivo non è lo stesso.'
          : `Partita caricata (turno ${save.turn}).`,
        gameLines: righeConsole(res.output, res.events),
        gameState: res.state,
        gameButtons: res.buttons ?? null,
        gameRunning: res.running
      })
      void get().loadSessionGraph()
      void get().loadWorldSnapshot()
      window.favella.notifyGameAdvanced() // avvisa l'IDE (pannelli live)
    } catch (e) {
      set({ gameBusy: false, gameRunning: false, gameError: messaggioErrore(e) })
    }
  },

  clearGameNotice: () => set({ gameNotice: null }),

  clearEditError: () => set({ editError: null }),

  // --- Mappa + Inspector (Fase 4) -------------------------------------------

  // [Studio 1.5] La mappa del TESTO, sempre: è quella che si modifica (Mondo → Mappa).
  // Prima, con una partita aperta, mostrava il mondo giocato: le stanze aggiunte non
  // comparivano e quelle tolte restavano cliccabili.
  loadWorldGraph: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ worldLoading: false, worldGraph: null })
      return
    }
    set({ worldLoading: true })
    try {
      const graph = await window.favella.worldGraph(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ worldLoading: false, worldGraph: graph })
    } catch {
      set({ worldLoading: false })
    }
  },

  // La mappa del mondo GIOCATO (con le uscite aperte durante la partita).
  loadSessionGraph: async () => {
    try {
      set({ sessionGraph: await window.favella.worldGraph() })
    } catch {
      set({ sessionGraph: null })
    }
  },

  loadWorldSnapshot: async () => {
    // Legge SEMPRE dal sidecar condiviso: la partita può girare nella finestra di
    // gioco dedicata (store separato), quindi non ci si può basare sullo stato di
    // gioco LOCALE di questa finestra. Se il sidecar non ha una sessione, l'RPC
    // solleva → snapshot null (i pannelli mostrano «avvia una partita»).
    try {
      set({ worldSnapshot: await window.favella.worldSnapshot() })
    } catch {
      set({ worldSnapshot: null })
    }
  },

  // --- Debugger (Fase 5) ----------------------------------------------------

  loadDebugHistory: async () => {
    set({ debugLoading: true })
    try {
      const h = await window.favella.sessionHistory()
      set({ debugLoading: false, debugHistory: h.entries })
    } catch {
      set({ debugLoading: false })
    }
  },

  // --- Guardia «modifiche non salvate» (modal integrato) --------------------

  askUnsaved: (names) =>
    new Promise<UnsavedChoice>((resolve) => {
      set({ unsavedPrompt: { names, resolve } })
    }),

  resolveUnsaved: (choice) => {
    const p = get().unsavedPrompt
    set({ unsavedPrompt: null })
    p?.resolve(choice)
  },

  // --- Editor visuali (Fase 6a) ----------------------------------------------

  loadOutline: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ outline: null })
      return
    }
    set({ outlineLoading: true })
    try {
      const o = await window.favella.worldOutline(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ outlineLoading: false, outline: o })
    } catch {
      set({ outlineLoading: false })
    }
  },

  loadRules: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ rules: null })
      return
    }
    set({ rulesLoading: true })
    try {
      const r = await window.favella.worldRules(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ rulesLoading: false, rules: r })
    } catch {
      set({ rulesLoading: false })
    }
  },

  loadVariables: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ variables: null })
      return
    }
    set({ variablesLoading: true })
    try {
      const v = await window.favella.worldVariables(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ variablesLoading: false, variables: v })
    } catch {
      set({ variablesLoading: false })
    }
  },

  loadWords: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ words: null })
      return
    }
    set({ wordsLoading: true })
    try {
      const w = await window.favella.worldWords(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ wordsLoading: false, words: w })
    } catch {
      set({ wordsLoading: false })
    }
  },

  loadStory: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ story: null })
      return
    }
    set({ storyLoading: true })
    try {
      const st = await window.favella.worldStory(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ storyLoading: false, story: st })
    } catch {
      set({ storyLoading: false })
    }
  },

  loadRelations: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ relations: null })
      return
    }
    set({ relationsLoading: true })
    try {
      const r = await window.favella.worldRelations(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ relationsLoading: false, relations: r })
    } catch {
      set({ relationsLoading: false })
    }
  },

  loadDialogues: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ dialogues: null })
      return
    }
    set({ dialoguesLoading: true })
    try {
      const d = await window.favella.worldDialogues(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ dialoguesLoading: false, dialogues: d })
    } catch {
      set({ dialoguesLoading: false })
    }
  },

  // [1.6.0] Analisi statica di vincibilità della storia (una vista, non modifica il testo).
  loadWinnability: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) {
      set({ winnability: null })
      return
    }
    set({ winnabilityLoading: true })
    try {
      const w = await window.favella.worldWinnability(ctx.radice, ctx.sorgente, ctx.fonti)
      set({ winnabilityLoading: false, winnability: w })
    } catch {
      set({ winnabilityLoading: false })
    }
  },

  // --- Modifiche al testo, dai pannelli e dalla mappa ------------------------
  //
  // Ogni modifica passa da `applica`: calcola il testo nuovo di OGNI file toccato (una
  // frase può stare in un file incluso, non solo in quello davanti agli occhi), lo
  // mette nei buffer (con l'annulla nativo di Monaco per il file aperto) e ricarica i
  // pannelli. Niente si salva da solo: i file cambiati restano «da salvare».

  // [Studio 1.2] Le modifiche passano in fila, una alla volta: due modifiche partite
  // insieme (due clic veloci) leggevano lo stesso testo di partenza e la seconda
  // cancellava la prima.
  applica: (mods, etichetta, senzaStorico, rev) => {
    // Le righe valgono per il testo che i pannelli mostravano AL CLIC (preso adesso, prima
    // di mettersi in fila dietro altre modifiche). Un testo intero riscritto dal motore
    // passa la sua revisione.
    const base = rev ?? get().modelliRev
    const lavoro = codaModifiche.then(() => applicaOra(mods, etichetta, senzaStorico, base))
    codaModifiche = lavoro.catch(() => undefined)
    return lavoro
  },

  spostaInCoda: async (vecchia, spec, etichetta) => {
    const rev = get().modelliRev
    set({ editError: null })
    const r = await serializza(spec)
    if (!r.ok) {
      set({ editError: r.errore })
      return false
    }
    const mods: Modifica[] = vecchia ? [{ tipo: 'elimina', span: vecchia }] : []
    mods.push({ tipo: 'aggiungi', testo: r.testo })
    return get().applica(mods, etichetta ?? 'Spostamento', undefined, rev)
  },

  nomeOccupato: (nome) => {
    const id = idDiNome(nome)
    if (!id) return 'Scrivi un nome.'
    if (!nomeValido(nome)) return 'Un nome si scrive con lettere, numeri, spazi e apostrofi: niente punti, virgole o virgolette.'
    const o = get().outline
    if (!o) return null
    const stanza = o.rooms.find((r) => r.id === id)
    if (stanza) return `C’è già una stanza che si chiama «${stanza.name}».`
    const cosa = o.objects.find((x) => x.id === id)
    if (cosa) {
      const tipo = cosa.kind === 'personaggio' ? 'un personaggio' : 'un oggetto'
      return `C’è già ${tipo} che si chiama «${cosa.name}».`
    }
    return null
  },

  ricarica: async () => {
    const rev = get().revisione
    await Promise.all([
      get().loadOutline(),
      get().loadWorldGraph(),
      get().loadRules(),
      get().loadVariables(),
      get().loadRelations(),
      get().loadDialogues(),
      get().loadWords(),
      get().loadStory()
    ])
    // I modelli valgono per questa revisione solo se nel frattempo il testo non è cambiato.
    if (get().revisione === rev) set({ modelliRev: rev })
  },

  // Genera la frase canonica dalla spec e la SCRIVE: se 'span' è dato SOSTITUISCE
  // quella frase (nel file in cui sta), altrimenti la AGGIUNGE in fondo al file dei
  // nuovi elementi.
  applyStatement: async (spec, span) => {
    const rev = get().modelliRev
    set({ editError: null })
    const r = await serializza(spec)
    if (!r.ok) {
      set({ editError: r.errore })
      return false
    }
    return get().applica([span ? { tipo: 'sostituisci', span, testo: r.testo } : { tipo: 'aggiungi', testo: r.testo }], undefined, undefined, rev)
  },

  deleteStatement: async (span, etichetta) => {
    const ok = await get().applica([{ tipo: 'elimina', span }], etichetta ?? 'Frase tolta')
    if (ok && etichetta) avvisaConAnnulla(etichetta)
  },

  togliNome: async (entita, nome, tutti) => {
    const span = nome.span
    if (!span) return
    const etichetta = `Nome «${nome.name}» tolto`
    const nellaStessaFrase = (x: OutlineProperty): boolean => stessaFrase(x.span, span)
    const restano = tutti.filter((x) => x !== nome && nellaStessaFrase(x)).map((x) => x.name)
    if (restano.length === 0) {
      await get().deleteStatement(span, etichetta)
      return
    }
    // Come la scrive il serializzatore per un nome solo («X si chiama anche "a".»), con
    // l'elenco «"a", "b" e "c"» e il verbo al plurale per «I ganci», «Gli attrezzi», «Le chiavi».
    const elenco = restano.map((n) => `"${n.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`)
    const coda = elenco.length > 1 ? elenco.slice(0, -1).join(', ') + ' e ' + elenco[elenco.length - 1] : elenco[0]
    const verbo = /^(i|gli|le)\s/i.test(entita) ? 'si chiamano' : 'si chiama'
    const ok = await get().applica([{ tipo: 'sostituisci', span, testo: `${entita} ${verbo} anche ${coda}.` }], etichetta)
    if (ok) avvisaConAnnulla(etichetta)
  },

  // Serializza N spec e le appende come UN UNICO blocco (una riga per frase): così non
  // ci sono span che slittano fra una frase e l'altra.
  scriviFrasi: async (voci, etichetta) => {
    const rev = get().modelliRev
    set({ editError: null })
    const mods: Modifica[] = []
    for (const v of voci) {
      if (v.elimina) {
        if (v.span) mods.push({ tipo: 'elimina', span: v.span })
        continue
      }
      if (!v.spec) continue
      const r = await serializza(v.spec)
      if (!r.ok) {
        set({ editError: r.errore })
        return false
      }
      mods.push(v.span ? { tipo: 'sostituisci', span: v.span, testo: r.testo } : { tipo: 'aggiungi', testo: r.testo })
    }
    return get().applica(mods, etichetta, undefined, rev)
  },

  appendStatements: async (specs) => {
    const rev = get().modelliRev
    set({ editError: null })
    if (specs.length === 0) return true
    const testi: string[] = []
    for (const spec of specs) {
      const r = await serializza(spec)
      if (!r.ok) {
        set({ editError: r.errore })
        return false
      }
      testi.push(r.testo)
    }
    return get().applica([{ tipo: 'aggiungi', testo: testi.join('\n') }], undefined, undefined, rev)
  },

  mapAddRoom: async (name) => {
    const nome = name.trim()
    if (!nome) return
    await get().applyStatement({ op: 'room_def', name: nome })
  },

  // Una connessione nuova fra due stanze. Se la direzione non è ancora valida nel mondo
  // la si dichiara IN COPPIA OPPOSTA (quella data dall'autore, o quella di default per
  // le verticali comuni): senza opposta non si scrive niente.
  mapAddConnection: async (fromId, direction, toId, opposite, oneWay) => {
    const rev = get().modelliRev
    set({ editError: null })
    const { outline } = get()
    if (!outline) return
    const da = outline.rooms.find((r) => r.id === fromId)
    const a = outline.rooms.find((r) => r.id === toId)
    if (!da || !a) return
    const dir = direction.trim().toLowerCase()
    if (da.exits.some((e) => e.direction === dir)) {
      set({ editError: `«${da.name}» ha già un’uscita a ${dir}: scegli un’altra direzione.` })
      return
    }
    const p = await preparaDirezione(outline, dir, opposite)
    if (!p.ok) {
      set({ editError: p.errore })
      return
    }
    const occupato = oneWay ? null : ritornoOccupato(outline, da, a, p.opposta)
    if (occupato) {
      set({ editError: occupato })
      return
    }
    const r = await serializza({ op: 'connection', from: da.name, direction: dir, to: a.name, oneWay })
    if (!r.ok) {
      set({ editError: r.errore })
      return
    }
    await get().applica([{ tipo: 'aggiungi', testo: p.dichiarazione + r.testo }], undefined, undefined, rev)
  },

  // Cambia una connessione già scritta: la direzione e/o la stanza dall'altra parte,
  // viste dalla stanza `daId`. Se l'uscita è solo il ritorno automatico di un'altra frase
  // («Y collega nord a X» dà a X l'uscita a sud) si riscrive quella frase d'origine, con
  // la direzione opposta: il ritorno segue da solo.
  cambiaUscita: async ({ daId, uscita, direzione, versoId, opposta, oneWay }) => {
    const rev = get().modelliRev
    set({ editError: null })
    const { outline } = get()
    if (!outline) return
    const stanza = outline.rooms.find((r) => r.id === daId)
    const destinazione = outline.rooms.find((r) => r.id === (versoId ?? uscita.to))
    if (!stanza || !destinazione) return
    if (!uscita.span) {
      set({ editError: 'Questa uscita non ha una frase da cambiare: modificala nel testo.' })
      return
    }
    // [1.2.3 / motore 1.5] Riscriverla perderebbe la condizione («… se …»).
    if (uscita.conditional) {
      set({ editError: 'Questa uscita ha una condizione: cambiala nel testo, così la condizione resta.' })
      return
    }
    const dir = (direzione ?? uscita.direction).trim().toLowerCase()
    if (stanza.exits.some((e) => e !== uscita && e.direction === dir)) {
      set({ editError: `«${stanza.name}» ha già un’uscita a ${dir}: scegli un’altra direzione.` })
      return
    }
    const p = await preparaDirezione(outline, dir, opposta)
    if (!p.ok) {
      set({ editError: p.errore })
      return
    }
    // [1.6.0 / Q2] Preserva (o cambia) il «senza ritorno» su un'uscita esplicita; il
    // ritorno automatico (implicit) non è mai a senso unico.
    const ow = oneWay ?? uscita.oneWay
    // Il ritorno (o, per un'uscita implicita, la frase d'origine riscritta) non deve rubare
    // un'uscita che la destinazione ha già verso un'altra stanza.
    const occupato = !uscita.implicit && ow ? null : ritornoOccupato(outline, stanza, destinazione, p.opposta)
    if (occupato) {
      set({ editError: occupato })
      return
    }
    const spec: SerializeSpec = uscita.implicit
      ? { op: 'connection', from: destinazione.name, direction: p.opposta, to: stanza.name }
      : { op: 'connection', from: stanza.name, direction: dir, to: destinazione.name, oneWay: ow }
    const r = await serializza(spec)
    if (!r.ok) {
      set({ editError: r.errore })
      return
    }
    const mods: Modifica[] = [{ tipo: 'sostituisci', span: uscita.span, testo: r.testo }]
    if (p.dichiarazione) mods.push({ tipo: 'aggiungi', testo: p.dichiarazione.replace(/\n$/, '') })
    await get().applica(mods, undefined, undefined, rev)
  },

  // Toglie una connessione (e con lei il ritorno): la frase «collega» da cui nasce.
  eliminaUscita: async (uscita) => {
    if (!uscita.span) {
      set({ editError: 'Questa uscita non ha una frase da togliere: modificala nel testo.' })
      return
    }
    if (await get().applica([{ tipo: 'elimina', span: uscita.span }], 'Uscita tolta')) avvisaConAnnulla('Uscita tolta')
  },

  mapDeleteConnection: async (aId, bId) => {
    set({ editError: null })
    const { outline } = get()
    if (!outline) return
    // La frase 'collega' ESPLICITA che unisce le due stanze, in una qualunque direzione.
    let span: OutlineSpan | null = null
    for (const rid of [aId, bId]) {
      const room = outline.rooms.find((r) => r.id === rid)
      if (!room) continue
      const altro = rid === aId ? bId : aId
      const ex = room.exits.find((e) => e.to === altro && !e.implicit && e.span)
      if (ex?.span) {
        span = ex.span
        break
      }
    }
    if (!span) {
      set({ editError: 'Connessione non trovata nel sorgente (forse generata da un’altra frase).' })
      return
    }
    if (await get().applica([{ tipo: 'elimina', span }], 'Collegamento tolto')) avvisaConAnnulla('Collegamento tolto')
  },

  // --- Riordino, rinomina, eliminazione ---------------------------------------

  // Riordina il testo in modo sensato: ogni file della storia, nel suo file.
  riordinaStoria: async () => {
    const rev = get().revisione
    const ctx = contestoStoria(get())
    if (!ctx) return
    let res
    try {
      res = await window.favella.reorderStory(ctx.radice, ctx.sorgente, ctx.fonti)
    } catch (e) {
      get().avvisa('Riordino non riuscito: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    if (!res.ok) {
      get().avvisa(res.reason ?? 'Riordino non riuscito.', { tipo: 'errore' })
      return
    }
    const cambiati = res.files.filter((f) => f.changed)
    if (cambiati.length === 0) {
      set({ gameNotice: 'Il testo è già in ordine.' })
      return
    }
    const ok = await get().applica(
      cambiati.map((f) => ({ tipo: 'file' as const, file: f.path, testo: f.text })),
      undefined,
      undefined,
      rev
    )
    if (ok) {
      set({
        gameNotice:
          cambiati.length === 1
            ? 'Testo riordinato.'
            : `Testo riordinato in ${cambiati.length} file. Ricordati di salvare.`
      })
    }
  },

  // Cambia il nome di una stanza o di un oggetto in ogni frase che lo cita.
  rinominaElemento: async (nome, nuovoNome) => {
    const rev = get().revisione
    set({ editError: null })
    const ctx = contestoStoria(get())
    if (!ctx) return false
    // [Studio 1.5.1] Se è una stanza, la sua posizione sulla mappa passa al nome nuovo.
    const stanzaPrima = get().outline?.rooms.find((r) => idDiNome(r.name) === idDiNome(nome))?.id ?? null
    let res
    try {
      res = await window.favella.renameEntity(ctx.radice, ctx.sorgente, ctx.fonti, nome, nuovoNome)
    } catch (e) {
      set({ editError: 'Rinomina non riuscita: ' + messaggioErrore(e) })
      return false
    }
    if (!res.ok) {
      set({ editError: res.reason ?? 'Rinomina non riuscita.' })
      return false
    }
    if (res.files.length === 0) return true
    const ok = await get().applica(
      res.files.map((f) => ({ tipo: 'file' as const, file: f.path, testo: f.text })),
      undefined,
      undefined,
      rev
    )
    if (ok && stanzaPrima) {
      const dopo = get().outline?.rooms.find((r) => idDiNome(r.name) === idDiNome(nuovoNome))?.id
      if (dopo) rinominaStanzaInMappa(ctx.radice, stanzaPrima, dopo)
    }
    if (ok && res.mentions.length > 0) {
      set({
        gameNotice:
          `Rinominato. Il vecchio nome compare ancora in ${res.mentions.length === 20 ? 'più di 19 testi' : res.mentions.length === 1 ? 'un testo' : res.mentions.length + ' testi'} ` +
          '(descrizioni, risposte): controllali.'
      })
    }
    return ok
  },

  // Che cosa porterebbe via l'eliminazione di una stanza o di un oggetto.
  riferimentiElemento: async (nome) => {
    const ctx = contestoStoria(get())
    if (!ctx) return null
    try {
      const res = await window.favella.entityReferences(ctx.radice, ctx.sorgente, ctx.fonti, nome)
      if (!res.ok) {
        set({ editError: res.reason ?? 'Non riesco a leggere i riferimenti.' })
        return null
      }
      return res
    } catch (e) {
      set({ editError: 'Non riesco a leggere i riferimenti: ' + messaggioErrore(e) })
      return null
    }
  },

  // Toglie le frasi indicate (le stesse che `riferimentiElemento` ha elencato).
  eliminaFrasi: async (spans, etichetta, rev) => {
    const visti = new Set<string>()
    const mods: Modifica[] = []
    for (const sp of spans) {
      const k = chiave(sp.file) + ':' + sp.line + ':' + (sp.col ?? 0)
      if (visti.has(k)) continue
      visti.add(k)
      mods.push({ tipo: 'elimina', span: sp })
    }
    // Niente da togliere: niente passo d'annullamento, e niente avviso «eliminato».
    if (mods.length === 0) return true
    const ok = await get().applica(mods, etichetta ?? 'Eliminazione', undefined, rev)
    if (ok && etichetta) avvisaConAnnulla(etichetta)
    return ok
  },

  exportGame: async () => {
    const ctx = contestoStoria(get())
    if (!ctx) return
    let res
    try {
      res = await window.favella.exportGameHtml(ctx.radice, ctx.sorgente, ctx.fonti)
    } catch (e) {
      get().avvisa('Esportazione non riuscita: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    if (!res.ok || !res.html) {
      get().avvisa(res.reason ?? 'Esportazione non riuscita.', { tipo: 'errore' })
      return
    }
    try {
      const w = await window.favella.writeExport(res.html, res.title ?? 'gioco')
      if (w.ok) set({ gameNotice: 'Gioco esportato in HTML: ' + (w.path ?? '') })
    } catch (e) {
      get().avvisa('Salvataggio non riuscito: ' + messaggioErrore(e), { tipo: 'errore' })
    }
  },

  // --- Dialoghi: rinomina e elimina un nodo ------------------------------------

  renameDialogueNode: async (oldLabel, newLabel) => {
    set({ editError: null })
    const d = get().dialogues
    const nl = newLabel.trim()
    if (!d?.ok || !nl || nl === oldLabel) return
    // Raccoglie ogni frase che cita l'etichetta vecchia, con la spec rigenerata.
    const jobs: { span: OutlineSpan; spec: SerializeSpec }[] = []
    for (const nd of d.nodes) {
      const isThisNode = nd.label === oldLabel
      // [Studio 1.5] TUTTE le battute del nodo, anche quelle con una condizione: prima
      // si rinominava solo la battuta di base e le altre restavano sul nodo vecchio.
      const battute = nd.lines ?? (nd.lineSpan && nd.speaker ? [{ text: nd.line, condition: null, conditionText: '', speaker: nd.speaker, span: nd.lineSpan }] : [])
      if (isThisNode) {
        for (const l of battute) {
          if (!l.span) continue
          jobs.push({
            span: l.span,
            spec: { op: 'node_line', speaker: l.speaker.name, node: nl, line: l.text, condition: l.condition }
          })
        }
      }
      for (const o of nd.options) {
        if (!o.span) continue
        const pointsHere = o.dest === oldLabel
        if (!isThisNode && !pointsHere) continue
        jobs.push({
          span: o.span,
          spec: {
            op: 'dialogue_option',
            node: isThisNode ? nl : nd.label,
            text: o.text,
            condition: o.condition,
            outcome: o.outcome,
            dest:
              o.outcome === 'conduce'
                ? pointsHere
                  ? nl
                  : (o.dest ?? undefined)
                : undefined,
            consequences: o.consequences
          }
        })
      }
    }
    for (const npc of d.npcs) {
      if (npc.startNode === oldLabel && npc.startSpan) {
        jobs.push({ span: npc.startSpan, spec: { op: 'dialogue_start', name: npc.name, node: nl } })
      }
    }
    if (jobs.length === 0) return
    const mods: Modifica[] = []
    for (const j of jobs) {
      const r = await serializza(j.spec)
      if (!r.ok) {
        set({ editError: r.errore || 'Rinomina non riuscita (opzione troppo complessa: usa il testo).' })
        return
      }
      mods.push({ tipo: 'sostituisci', span: j.span, testo: r.testo })
    }
    await get().applica(mods)
  },

  // Elimina un intero nodo: la battuta, le sue opzioni e il «comincia con» che vi punta.
  deleteDialogueNode: async (label) => {
    const d = get().dialogues
    if (!d?.ok) return
    const spans: OutlineSpan[] = []
    const nd = d.nodes.find((n) => n.label === label)
    if (nd?.lineSpan) spans.push(nd.lineSpan)
    // [Studio 1.5] Anche le battute con una condizione.
    if (nd) for (const l of nd.lines ?? []) if (l.span) spans.push(l.span)
    if (nd) for (const o of nd.options) if (o.span) spans.push(o.span)
    for (const npc of d.npcs) if (npc.startNode === label && npc.startSpan) spans.push(npc.startSpan)
    if (spans.length === 0) return
    await get().eliminaFrasi(spans)
  },

  // --- Storie a più file ---------------------------------------------------------

  aggiornaInclusioni: async () => {
    const nodi = get().tree
    const files: FileNode[] = []
    const raccogli = (lista: FileNode[]): void => {
      for (const n of lista) {
        if (n.type === 'dir') raccogli(n.children ?? [])
        else if (n.name.toLowerCase().endsWith('.fav')) files.push(n)
      }
    }
    raccogli(nodi)
    const out: GrafoInclusioni = {}
    await Promise.all(
      files.map(async (f) => {
        try {
          out[f.path] = estraiInclusioni((await window.favella.readFile(f.path)).replace(/\r\n?/g, '\n'), f.path)
        } catch {
          out[f.path] = []
        }
      })
    )
    set({ inclusioniDisco: out })
  },

  impostaDestinazioneNuovi: (path) => set({ destinazioneNuovi: path }),

  // Un file nuovo accanto agli altri. Con `includi` la storia principale lo include subito.
  nuovoFileStoria: async (nome, includi) => {
    const s = get()
    const st = infoStoria(s)
    if (!s.projectRoot) return false
    const dir = st ? cartellaDi(st.radice) : s.projectRoot
    const nomeFinale = conEstensione(nome)
    const percorso = unisci(dir, nomeFinale)
    try {
      if (await window.favella.pathExists(percorso)) {
        set({ editError: `«${nomeFinale}» esiste già in questa cartella.` })
        return false
      }
      await window.favella.writeFile(percorso, '')
    } catch (e) {
      set({ editError: 'Non riesco a creare il file: ' + messaggioErrore(e) })
      return false
    }
    await get().refreshTree()
    // Si include PRIMA di aprirlo: una volta aperto, il file nuovo sarebbe «la storia» da solo.
    if (includi && st) {
      const ok = await get().includiFile(percorso, st.radice)
      if (!ok) return false
    }
    await get().openFile({ name: nomeFinale, path: percorso, type: 'file' })
    // Il file nuovo è il posto giusto dove mettere le prossime cose.
    if (includi && st) set({ destinazioneNuovi: percorso })
    return true
  },

  // Aggiunge «Includi "x.fav".» alla storia principale (in cima, dopo gli altri Includi).
  includiFile: async (percorso, radicePassata) => {
    const rev = get().revisione
    const grafo = grafoCorrente(get().inclusioniDisco, get().openFiles)
    const radice = radicePassata ?? infoStoria(get())?.radice
    if (!radice) return false
    if (membriDi(radice, grafo).some((m) => stessoFile(m, percorso))) return true
    const aperto = get().openFiles.find((f) => stessoFile(f.path, radice))
    let contenuto: string
    if (aperto) contenuto = aperto.content
    else {
      try {
        contenuto = (await window.favella.readFile(radice)).replace(/\r\n?/g, '\n')
      } catch (e) {
        set({ editError: 'Non riesco a leggere la storia principale: ' + messaggioErrore(e) })
        return false
      }
    }
    // Un modulo non può includere chi lo include (sarebbe un giro senza fine).
    if (membriDi(percorso, grafo).some((m) => stessoFile(m, radice))) {
      set({ editError: 'Quel file include già questa storia: includerlo farebbe un giro senza fine.' })
      return false
    }
    const riga = `Includi "${relativo(cartellaDi(radice), percorso)}".`
    const esistenti = righeInclusioni(contenuto)
    const dopo = esistenti.length ? esistenti[esistenti.length - 1].riga : 0
    const righe = contenuto.split('\n')
    righe.splice(dopo, 0, riga)
    return get().applica([{ tipo: 'file', file: radice, testo: righe.join('\n') }], undefined, undefined, rev)
  },

  // Toglie «Includi "x.fav".» dalla storia principale: il file resta sul disco, ma non è più della storia.
  togliInclusione: async (percorso) => {
    const rev = get().revisione
    const st = infoStoria(get())
    if (!st) return false
    // L'inclusione sta nel file che include `percorso` (non per forza la radice).
    const chi = st.membri.find((m) => {
      const k = Object.keys(st.grafo).find((g) => stessoFile(g, m))
      return !!k && st.grafo[k].some((x) => stessoFile(x, percorso))
    })
    if (!chi) return false
    const aperto = get().openFiles.find((f) => stessoFile(f.path, chi))
    let contenuto: string
    if (aperto) contenuto = aperto.content
    else {
      try {
        contenuto = (await window.favella.readFile(chi)).replace(/\r\n?/g, '\n')
      } catch (e) {
        set({ editError: 'Non riesco a leggere il file: ' + messaggioErrore(e) })
        return false
      }
    }
    const base = cartellaDi(chi)
    const righe = contenuto.split('\n')
    const target = righeInclusioni(contenuto).find((r) => stessoFile(unisci(base, r.percorso), percorso))
    if (!target) return false
    righe.splice(target.riga - 1, 1)
    return get().applica([{ tipo: 'file', file: chi, testo: righe.join('\n') }], undefined, undefined, rev)
  },

  // «Salva con nome»: copia il file davanti a te in un altro file (dentro il progetto) e
  // passa a quello. Il file di prima resta com'è sul disco.
  salvaConNome: async () => {
    const s = get()
    const attivo = s.openFiles.find((f) => f.path === s.activePath)
    if (!attivo || !s.projectRoot) return
    let destinazione: string | null
    try {
      destinazione = await window.favella.chooseSavePath(attivo.name)
    } catch (e) {
      get().avvisa('Salva con nome non riuscito: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    if (!destinazione) return
    if (stessoFile(destinazione, attivo.path)) {
      await get().saveFile(attivo.path)
      return
    }
    const eraLaRadice = stessoFile(infoStoria(s)?.radice, attivo.path)
    // Gli «Includi» sono relativi: se il file cambia cartella vanno riscritti.
    let testo = attivo.content
    const vecchia = cartellaDi(attivo.path)
    const nuova = cartellaDi(destinazione)
    if (!stessoFile(vecchia, nuova)) {
      const righe = testo.split('\n')
      for (const inc of righeInclusioni(testo)) {
        const assoluto = unisci(vecchia, inc.percorso)
        righe[inc.riga - 1] = `Includi "${relativo(nuova, assoluto)}".`
      }
      testo = righe.join('\n')
    }
    try {
      await window.favella.writeFile(destinazione, testo)
    } catch (e) {
      get().avvisa('Non riesco a salvare: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    await get().refreshTree()
    // [Studio 1.5.1] La mappa della storia segue la copia (prima le stanze tornavano al
    // posto automatico).
    if (eraLaRadice) copiaPosizioni(attivo.path, destinazione)
    // La scheda passa al file nuovo; il vecchio, se era sporco, torna com'è sul disco.
    const nome = nomeFile(destinazione)
    set((cur) => ({
      // Via la scheda di prima e quella eventualmente già aperta sul file di destinazione
      // (restava col testo vecchio, e il primo salvataggio scriveva quello).
      openFiles: [
        ...cur.openFiles.filter((f) => !stessoFile(f.path, attivo.path) && !stessoFile(f.path, destinazione)),
        { path: destinazione as string, name: nome, content: testo, savedContent: testo, language: linguaDa(nome) }
      ],
      activePath: destinazione,
      revisione: cur.revisione + 1,
      // Gli annullamenti dei pannelli parlano dei percorsi di prima: non valgono più.
      storicoPannelli: []
    }))
    set({ gameNotice: `Salvato come «${nome}».` })
  },

  // «Salva il progetto come…»: copia tutta la cartella (storia e moduli) in una cartella
  // nuova e passa a lavorare lì.
  salvaProgettoCome: async () => {
    const s = get()
    if (!s.projectRoot) return
    const testi: Record<string, string> = {}
    for (const f of s.openFiles) if (f.content !== f.savedContent) testi[f.path] = f.content
    let res
    try {
      res = await window.favella.saveProjectAs(testi)
    } catch (e) {
      get().avvisa('Salva il progetto come… non riuscito: ' + messaggioErrore(e), { tipo: 'errore' })
      return
    }
    if (!res) return
    // [Studio 1.5.1] Le mappe di tutte le storie della cartella seguono la copia.
    copiaPosizioniCartella(res.oldRoot, res.root)
    // Ogni percorso aperto cambia radice; i buffer sporchi sono già nella copia.
    const rimappa = (p: string): string => {
      const v = chiave(res.oldRoot)
      return chiave(p).startsWith(v) ? res.root + p.slice(res.oldRoot.length) : p
    }
    set((cur) => ({
      projectRoot: res.root,
      tree: res.tree,
      openFiles: cur.openFiles.map((f) => ({ ...f, path: rimappa(f.path), savedContent: f.content })),
      activePath: cur.activePath ? rimappa(cur.activePath) : null,
      destinazioneNuovi: cur.destinazioneNuovi ? rimappa(cur.destinazioneNuovi) : null,
      revisione: cur.revisione + 1,
      storicoPannelli: []
    }))
    await get().aggiornaInclusioni()
    set({ gameNotice: 'Progetto salvato in «' + nomeFile(res.root) + '»: ora lavori sulla copia.' })
  }
}))

// [Studio 1.5] Ogni errore nuovo di una modifica ha il suo numero (anche se il testo è
// uguale a quello di prima): la Finestra aperta mostra solo quelli nati dopo di lei.
useStudio.subscribe((s, prima) => {
  if (s.editError && s.editError !== prima.editError) useStudio.setState({ editErrorN: s.editErrorN + 1 })
})
