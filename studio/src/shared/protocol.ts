// Tipi del protocollo JSON-RPC condivisi fra main, preload e renderer.
// Devono restare allineati a favella_server.py.

export interface RpcRequest {
  jsonrpc: '2.0'
  id?: number | string | null
  method: string
  params?: unknown
}

export interface RpcResponse<T = unknown> {
  jsonrpc: '2.0'
  id: number | string | null
  result?: T
  error?: RpcError
}

export interface RpcError {
  code: number
  message: string
  data?: unknown
}

// Notifiche dal sidecar verso l'IDE (senza id), inoltrate al renderer.
export interface RpcNotification {
  jsonrpc: '2.0'
  method: string
  params?: unknown
}

// --- Payload dei metodi della Fase 0 ---

export interface EngineVersion {
  engine: string
  sidecar: string
  python: string
}

export interface EngineLexicon {
  verbs: string[]
  reserved: string[]
  directions: string[]
}

export interface ServerReady {
  sidecar: string
  engineLoaded: boolean
  engineError: string | null
}

// Eventi che il main inoltra al renderer su un canale unico.
export type EngineEvent =
  | { kind: 'ready'; data: ServerReady }
  | { kind: 'notification'; method: string; params: unknown }
  | { kind: 'status'; status: SidecarStatus; detail?: string }

export type SidecarStatus = 'starting' | 'ready' | 'crashed' | 'restarting' | 'stopped'

// --- Compile & diagnostica (Fase 2) ---

export type Severity = 'error' | 'warning'

export interface Diagnostic {
  message: string
  file: string
  line: number | null
  col: number | null
  severity: Severity
  code: string
  // Posizione best-effort (semantica senza riga certa): niente salto preciso.
  imprecise: boolean
}

export interface WorldSummary {
  rooms: string[]
  objects: string[]
  rulesCount: number
  eventsCount: number
  variables: string[]
  dialogueNodes: number
  start: string | null
}

export interface CompileResult {
  ok: boolean
  errors: Diagnostic[]
  warnings: Diagnostic[]
  worldSummary: WorldSummary | null
}

// --- Sessione di gioco (Fase 3) ---

export type Outcome = 'vinta' | 'persa' | 'terminata'

// Un'opzione di dialogo proponibile al nodo corrente (già filtrata e resa).
export interface DialogueOption {
  index: number
  text: string
}

// Istantanea read-only dello stato di gioco, allineata a _stato_partita() del sidecar.
export interface GameState {
  gameOver: boolean
  outcome: Outcome | null
  inDialogue: boolean
  dialogueOptions: DialogueOption[]
  room: string | null
  turn: number
  // [sidecar 0.12.0 / motore 1.5] 'La riga di stato è "…".', già resa; null se non c'è.
  statusLine?: string | null
}

// [motore 1.4.0 / sidecar 0.9.12] Ciò che il motore dice, come evento tipizzato
// (favella_utils.Evento). In fila, gli eventi danno lo stesso testo di 'output'.
export interface EngineOutputEvent {
  tipo: 'intestazione' | 'stanza' | 'testo' | 'elenco' | 'domanda' | 'dialogo'
    | 'opzione' | 'sistema' | 'fine' | 'errore'
  testo: string
  stacco?: boolean
  dati?: Record<string, unknown>
}

// [sidecar 0.10.0 / motore 1.4] I pulsanti-verbo proponibili adesso (gioco.pulsanti).
// Il comando si compone come verbo + ' ' + primo.testo [+ ' ' + secondo.testo].
export interface VoceComando {
  etichetta: string
  comando: string
}
export interface PrimoPulsante {
  id: string
  testo: string
}
export interface SecondoPulsante {
  id?: string
  etichetta: string
  testo: string
}
export interface VerboPulsante {
  verbo: string
  etichetta: string
  oggetto: boolean
  da_solo: boolean
  primi: PrimoPulsante[]
  secondo: 'no' | 'facoltativo' | 'obbligatorio'
  secondi?: SecondoPulsante[]
  secondi_per?: Record<string, SecondoPulsante[]>
}
export interface Pulsantiera {
  modo: 'entrambi' | 'pulsanti' | 'testo'
  fase: 'gioco' | 'dialogo' | 'conferma' | 'scelta' | 'fine'
  scelte: VoceComando[]
  oggetti: { id: string; etichetta: string; con_te: boolean }[]
  verbi: VerboPulsante[]
  uscite: { comando: string; etichetta: string; stanza: string | null }[]
  servizio: VoceComando[]
}

export interface SessionResult {
  ok: boolean
  output: string
  // [sidecar 0.10.0] I pulsanti-verbo di questo momento (null se non calcolabili).
  buttons?: Pulsantiera | null
  // [sidecar 0.9.12] Lo stesso output come eventi tipizzati (per stilizzarlo).
  events?: EngineOutputEvent[]
  running: boolean
  state: GameState | null
  // Presenti solo quando ok=false: diagnostiche d'autore (perché non si gioca).
  errors?: Diagnostic[]
  // [sidecar 0.16] Solo dopo «carica»: la partita rigiocata NON è arrivata allo stato
  // salvato (la storia, o il motore, è cambiata da allora).
  diverged?: boolean
}

// --- Mappa del mondo e Inspector (Fase 4) ---

export interface GraphRoom {
  id: string
  name: string
  isStart: boolean
}

export interface GraphEdge {
  from: string
  to: string
  direction: string
  // [sidecar 0.12.0 / motore 1.5] L'uscita vale solo mentre una condizione è vera.
  conditional?: boolean
  // [sidecar 0.14+ / motore 1.6 / Q2] Collegamento a SENSO UNICO («… senza ritorno.»):
  // la direzione ha un'opposta ma la destinazione non torna indietro di lì.
  oneWay?: boolean
}

export interface WorldGraph {
  ok: boolean
  rooms: GraphRoom[]
  edges: GraphEdge[]
  // Presenti solo quando ok=false (compilazione fallita in anteprima).
  errors?: Diagnostic[]
}

export type VariableKind = 'stato' | 'contatore'
export type ObjectKind = 'oggetto' | 'contenitore' | 'supporto' | 'personaggio'

export interface SnapVariable {
  name: string
  value: string | number | null
  kind: VariableKind
  // [sidecar 0.12.0 / motore 1.5] Uno stato calcolato ('… è attiva quando …'): sola lettura.
  computed?: boolean
}

export interface SnapObject {
  id: string
  name: string
  positionId: string | null
  positionLabel: string | null
  properties: string[]
  kind: ObjectKind
}

export interface WorldSnapshot {
  currentRoom: string | null
  currentRoomName: string | null
  turn: number
  status: 'in_corso' | Outcome
  inDialogue: boolean
  // [Livello 7] Capacità di trasporto: oggetti portati / massimo (null = illimitata).
  carryUsed: number
  carryMax: number | null
  variables: SnapVariable[]
  inventory: { id: string; name: string }[]
  objects: SnapObject[]
}

// --- Debugger passo-passo (Fase 5) ---

// Uno snapshot per turno con il comando che l'ha prodotto (null = stato iniziale).
export interface DebugEntry {
  turn: number
  command: string | null
  snapshot: WorldSnapshot
}

export interface SessionHistory {
  entries: DebugEntry[]
}

// --- Salvataggio partite (command-log) ---
export interface Savegame {
  version: number
  path: string
  source: string | null
  commands: string[]
  turn: number
  // [sidecar 0.16 / Studio 1.5] I buffer degli altri file della storia com'erano all'avvio,
  // l'impronta dello stato (per accorgersi, al caricamento, che la storia è cambiata) e la
  // versione del motore che ha salvato. Assenti nei salvataggi fatti con Studio 1.4.
  sources?: Record<string, string> | null
  fingerprint?: string | null
  engine?: string
}

// --- Editor visuali (Fase 6a): outline + serializzazione ---

// Ancora sorgente di una frase: file + riga iniziale/finale nel sorgente
// ORIGINALE (rimappato dagli Includi). In multi-file il file è indispensabile.
export interface OutlineSpan {
  file: string
  line: number
  endLine: number
  /**
   * [Studio 1.5, sidecar 0.16] La colonna d'inizio (1-based) e quella subito dopo il punto
   * finale: con queste si cambia SOLO la frase, anche se sulla riga ce n'è un'altra o un
   * commento. Le contano i caratteri (code point), come Python.
   */
  col?: number
  endCol?: number
}

export interface OutlineExit {
  direction: string
  to: string
  toName: string
  span: OutlineSpan | null
  // True = auto-ritorno implicito (nessuna frase propria; si edita l'originale).
  implicit: boolean
  // [motore 1.5] L'uscita vale solo mentre una condizione è vera ('… se …'): i pannelli
  // non sanno riscriverla, si cambia nel testo.
  conditional?: boolean
  // [motore 1.6 / Q2] Collegamento a SENSO UNICO («… senza ritorno.»): nessun
  // auto-ritorno dalla destinazione. Le uscite implicite non sono mai a senso unico.
  oneWay?: boolean
}

// [sidecar 0.16] Una descrizione con una condizione («La descrizione del solaio se la
// lampada è accesa è "…".»): una frase a sé, accanto alla descrizione di base. I pannelli
// la mostrano e portano alla frase; si cambia nel testo.
export interface OutlineDescExtra {
  conditionText: string
  text: string
  /** Più varianti («una di:», «in sequenza:»). */
  variants: boolean
  span: OutlineSpan | null
}

export interface OutlineRoom {
  id: string
  name: string
  isStart: boolean
  defSpan: OutlineSpan | null
  /** La frase della descrizione di BASE (senza «se»); null se non c'è. */
  descSpan: OutlineSpan | null
  /** C'è almeno una descrizione con una condizione (vedi descExtra). */
  descConditional: boolean
  /** La descrizione di base ha più varianti («una di:», «in sequenza:»): i pannelli non la riscrivono. */
  descVariants?: boolean
  descExtra?: OutlineDescExtra[]
  description: string
  /** [motore 0.24] «La cantina è buia.»: senza una luce accesa non si vede niente. */
  dark?: boolean
  darkSpan?: OutlineSpan | null
  properties?: OutlineProperty[]
  exits: OutlineExit[]
}

export interface OutlineProperty {
  name: string
  span: OutlineSpan | null
}

export interface OutlineLocation {
  /** L'id della stanza o dell'oggetto; 'inventario' se il giocatore comincia con la cosa. */
  id: string
  name: string
  prep: string | null
  span: OutlineSpan | null
  /** [sidecar 0.16] La tiene un personaggio («Saverio ha la moneta.»): id è il personaggio. */
  held?: boolean
}

export interface OutlineObject {
  id: string
  name: string
  kind: ObjectKind
  prendibile: boolean
  // [Livello 7] Bonus di capacità («X dà N spazi.»): 0 = nessuno.
  carryBonus: number
  carryBonusSpan: OutlineSpan | null
  defSpan: OutlineSpan | null
  /** La frase della descrizione di BASE (senza «se»); null se non c'è. */
  descSpan: OutlineSpan | null
  descConditional: boolean
  descVariants?: boolean
  descExtra?: OutlineDescExtra[]
  description: string
  location: OutlineLocation | null
  /** [motore 1.3] «X è anche in Y.»: la stessa cosa in più stanze (un muro, il cielo). */
  alsoIn?: OutlineLocation[]
  properties: OutlineProperty[]
  aliases: OutlineProperty[]
  /** [motore 1.1] «Il posto della lampada è "…".»: come la si vede finché nessuno la sposta. */
  initialAppearance?: string | null
  initialAppearanceSpan?: OutlineSpan | null
  /** [motore 0.24] «La torcia illumina.»: una fonte di luce. */
  lightSource?: boolean
  lightSpan?: OutlineSpan | null
  /** [motore 1.3] «X è di scena.»: fa parte dell'arredo, non compare negli elenchi. */
  scenery?: boolean
  scenerySpan?: OutlineSpan | null
  // [1.6.0 / B1] Oggetto CONTABILE («La pozione, plurale "pozioni", è contabile.»):
  // 'countable' è lo stato, 'plural' la forma plurale dichiarata (null se non contabile).
  // 'countableSpan' ancora la frase di dichiarazione (per toglierla o cambiarla);
  // 'quantity' è la quantità iniziale raccolta per luogo (inventario/stanza/contenitore),
  // ciascuna con lo span della sua frase «Il giocatore ha N …» / «Ci sono N … in …».
  countable?: boolean
  plural?: string | null
  countableSpan?: OutlineSpan | null
  quantity?: OutlineStock[]
}

// [1.6.0 / B1] La quantità iniziale di un contabile in un luogo. 'placeId' è
// 'inventario' oppure l'id di una stanza/contenitore; 'placeName' la sua etichetta;
// 'prep' la preposizione della frase di luogo (per riscriverla fedele). 'span' ancora
// la frase «Il giocatore ha N …» / «Ci sono N … in …».
export interface OutlineStock {
  placeId: string
  placeName: string
  prep: string | null
  n: number
  span: OutlineSpan | null
}

// Coppia di proprietà OPPOSTE (mutuamente esclusive): aperta↔chiusa (default del
// motore) + quelle dichiarate con 'X e Y sono opposte.'. L'IDE le offre come
// selettori a due stati nell'inspector oggetti.
export interface OutlinePair {
  a: string
  b: string
}

export interface Outline {
  ok: boolean
  rooms: OutlineRoom[]
  objects: OutlineObject[]
  // Direzioni canoniche valide in questo mondo (base + personalizzate dichiarate).
  directions: string[]
  // [Studio 1.1] Per ogni direzione, la sua opposta (nord↔sud…): serve a riscrivere il
  // ritorno di un'uscita quando se ne cambia la direzione.
  oppositeDirections?: Record<string, string>
  // Coppie di proprietà opposte note nel mondo (default + dichiarate dall'autore).
  opposites: OutlinePair[]
  // Span della frase «Il giocatore comincia in X.» (null se assente): permette
  // all'editor stanze di SOSTITUIRLA invece di accumularne di nuove.
  startSpan: OutlineSpan | null
  // [Livello 7] Capacità di trasporto BASE («Il giocatore può portare N oggetti.»):
  // null = illimitata (default).
  carryBase: number | null
  carryBaseSpan: OutlineSpan | null
  errors: Diagnostic[]
}

// Specifica strutturata per generare una frase .fav canonica (lato sidecar).
// I nomi (name/from/to/place) sono VISUALIZZATI (con articolo).
export type SerializeSpec =
  | { op: 'room_def'; name: string }
  | { op: 'object_def'; name: string; kind: ObjectKind }
  | { op: 'description'; name: string; text: string }
  // [motore 1.6 / Q2] oneWay → «… senza ritorno.» (collegamento a senso unico).
  | { op: 'connection'; from: string; direction: string; to: string; oneWay?: boolean }
  | { op: 'position'; name: string; prep: string; place: string }
  | { op: 'property'; name: string; property: string }
  | { op: 'prendibile'; name: string }
  // [1.6.0 / B1] Oggetti contabili. 'countable_decl' marca un oggetto come contabile
  // dichiarandone il plurale; 'stock_player'/'stock_place' danno la quantità iniziale
  // in inventario o in un luogo (name = la forma PLURALE, es. «pozioni»).
  | { op: 'countable_decl'; name: string; plural: string }
  | { op: 'stock_player'; name: string; n: number }
  | { op: 'stock_place'; name: string; n: number; prep?: string; place: string }
  // [Livello 7] capacità di trasporto: base globale e bonus per-oggetto.
  | { op: 'carry_base'; value: number }
  | { op: 'carry_bonus'; name: string; value: number }
  | { op: 'alias'; name: string; alias: string }
  | { op: 'start'; name: string }
  | { op: 'direction_decl'; a: string; b: string }
  | { op: 'opposite_decl'; a: string; b: string }
  | { op: 'verb_decl'; word: string; noObject?: boolean }
  | { op: 'synonym'; word: string; target: string; voluto?: boolean }
  | { op: 'commands_mode'; mode: CommandsMode }
  // [motore 1.5] verbs/firstTime/thenSay/stops: le frasi nuove, che il serializzatore
  // riscrive (i pannelli le conservano da com'erano nel testo).
  | ({
      op: 'rule'
      phase?: RulePhase
      otherwise?: ({ response: string; consequences: RuleConsequence[] } & CodaEsito) | null
      verb: string
      verbs?: string[]
      firstTime?: boolean
      target: SerializeRuleTarget | null
      condition?: RuleCondition | null
      response: string
      consequences: RuleConsequence[]
    } & CodaEsito)
  | {
      op: 'event'
      mode: 'al' | 'ogni'
      n: number
      response: string
      consequences: RuleConsequence[]
      thenSay?: string | null
      lead?: string | null
    }
  | {
      op: 'demon'
      // 'dopo' = «N turni dopo che …» (un timer che parte da un fatto), con 'n'.
      mode: DemonMode
      n?: number
      condition: RuleCondition | null
      response: string
      consequences: RuleConsequence[]
      firstTime?: boolean
      thenSay?: string | null
      /** «Quando X: …» senza «diventa vera» (facoltativo): si riscrive com'era. */
      plain?: boolean
      lead?: string | null
    }
  // Stati & contatori. 'state_decl'/'counter_decl' dichiarano la variabile;
  // 'state_init' (ri)assegna il valore iniziale di uno stato; 'state_values_comment'
  // emette il commento canonico '# valori di X: …' (ignorato dal motore).
  // [Studio 1.5] 'intended' = «(voluto)»: lo legge l'interfaccia, non la storia.
  | { op: 'state_decl'; name: string; intended?: boolean }
  | { op: 'state_init'; name: string; value: string }
  | { op: 'counter_decl'; name: string; intended?: boolean }
  // [Studio 1.5 / motore 1.5] «X è V quando COND.»: una clausola di uno stato calcolato.
  | { op: 'computed_state'; name: string; value: string; condition: RuleCondition }
  | { op: 'counter_init'; name: string; value: number }
  // [1.6.0 / Q1] «X resta sempre fra A e B.» — invariante di clamp. min/max sono
  // Operando: l'editor scrive letterali numerici; un estremo dinamico passa intatto.
  | { op: 'clamp_decl'; name: string; min: Operando; max: Operando }
  | { op: 'state_values_comment'; name: string; values: string[] }
  // Dialoghi/NPC (Fase 6b). 'npc_decl' promuove un oggetto a personaggio;
  // 'dialogue_start' ne fissa il nodo d'ingresso; 'node_line' è la battuta
  // dell'NPC al nodo; 'dialogue_option' è una scelta del giocatore (con esito
  // conduce/chiude, condizione e conseguenze opzionali).
  | { op: 'npc_decl'; name: string }
  | { op: 'dialogue_start'; name: string; node: string }
  // [Studio 1.5] 'condition' = battuta condizionale («… dice "…" se COND.»).
  | { op: 'node_line'; speaker: string; node: string; line: string; condition?: RuleCondition | null }
  | {
      op: 'dialogue_option'
      node: string
      text: string
      condition?: RuleCondition | null
      outcome: 'conduce' | 'chiude'
      dest?: string
      consequences: RuleConsequence[]
    }
  // [1.6.0 / B3] Relazioni di prima classe. 'relation_decl' dichiara una relazione
  // ('"si fida di" è una relazione molti a molti [ed è reciproca].'); 'relation_fact'
  // asserisce una coppia ('Il giocatore si fida di Saverio.'): aName/bName sono le
  // forme a metà frase (il serializzatore articola la preposizione e la maiuscola).
  | { op: 'relation_decl'; locution: string; arity: RelationArity; reciprocal: boolean }
  | { op: 'relation_fact'; aName: string; base: string; prep: string | null; bName: string }
  // [1.6.0 / C1] Procedura nominata: 'Definisci "…" come: <cons> e adesso <cons>.'.
  // 'consequences' riusa la shape delle conseguenze delle regole.
  | { op: 'procedure_def'; name: string; consequences: RuleConsequence[] }
  // [Studio 1.5 / motore 1.5] «Quando il giocatore entra in X [per la prima volta] [se …]: …».
  | ({
      op: 'arrival'
      name: string
      firstTime?: boolean
      condition?: RuleCondition | null
      response: string
      consequences: RuleConsequence[]
    } & CodaEsito)
  // [Studio 1.5 / motore 1.3] «Se chiedi a X di "…" [oppure "…"] [se …]: …».
  | ({
      op: 'topic'
      npcName: string
      keys: string[]
      condition?: RuleCondition | null
      response: string
      consequences: RuleConsequence[]
    } & CodaEsito)
  // [Studio 1.5] La presentazione e le impostazioni della storia.
  | { op: 'title' | 'author' | 'prologue' | 'ifid' | 'status_line'; text: string }
  | { op: 'message'; key: string; text: string }
  | { op: 'text_def'; name: string; text: string }
  | { op: 'anonymous_exits' | 'demons_end_turn' }
  | { op: 'free_verb'; word: string }
  // [Studio 1.5] Altre frasi sugli oggetti.
  | { op: 'light_source' | 'scenery' | 'inventory_start'; name: string }
  | { op: 'also_in'; name: string; prep: string; place: string }
  | { op: 'npc_holds'; npc: string; name: string }
  | { op: 'initial_appearance'; name: string; text: string }

export interface SerializeResult {
  ok: boolean
  text?: string
  error?: string
}

// [Autoformat / blocco C] Riordino canonico del sorgente di un file singolo.
export interface ReorderResult {
  ok: boolean
  text?: string
  reason?: string
}

// [Studio 1.1] Riordino di TUTTA la storia: ogni file, nel suo file (non scrive niente).
export interface StoryReorderResult {
  ok: boolean
  files: { path: string; text: string; changed: boolean }[]
  reason?: string | null
}

// [Studio 1.1] Rinomina di una stanza o di un oggetto in tutte le frasi che lo citano.
export interface RenameResult {
  ok: boolean
  // Solo i file modificati, col testo intero.
  files: { path: string; text: string }[]
  replaced: number
  // Dove il vecchio nome resta dentro un testo (descrizioni, risposte): non si tocca.
  mentions: { file: string; line: number; text: string }[]
  reason?: string | null
}

// [Studio 1.1] Le frasi che citano un'entità: ciò che un'eliminazione porterebbe via.
export interface ReferencesResult {
  ok: boolean
  id?: string
  kind?: 'stanza' | 'oggetto'
  name?: string
  items: { category: string; preview: string; span: OutlineSpan }[]
  reason?: string | null
}

// [Fase 7 / packaging] Export della storia come HTML autoportante (Pyodide).
export interface ExportResult {
  ok: boolean
  html?: string
  title?: string
  reason?: string
}

// --- Editor visuale di regole/eventi (Fase 6c) ---

// Condizione booleana (albero ricorsivo). Negazione (`not`) solo su has/prop/var
// (la grammatica nega infisso: «non ha», «non è»); contatori e gruppi non negabili.
export type CountCmp = '==' | '!=' | '>=' | '>' | '<' | '<='

// [v1.0.0 / Tema 1] La quantità di un confronto o di una mutazione di contatore.
// Un letterale resta un NUMBER semplice (forma storica: l'editor visuale lo edita
// con un campo numerico). Le forme DINAMICHE introdotte nei Temi sono oggetti con
// 'kind': `di [contatore]` → {kind:'var'}, `un numero fra A e B` → {kind:'rand'}.
// L'editor visuale non le ricostruisce ancora (→ «modifica nel testo»); servono
// solo a mostrarle correttamente in sola lettura e a non corromperle al salvataggio.
export type Operando =
  | number
  | { kind: 'var'; name: string }
  | { kind: 'rand'; min: number; max: number }

// [sidecar 0.16] Ogni nodo (condizione o conseguenza) porta anche 'text': la sua frase
// .fav canonica. I pannelli lo mostrano per le forme che non hanno un controllo loro; chi
// lo riscrive lo ignora (fa fede la struttura). Una forma che questa versione non conosce
// arriva comunque col suo testo, e si riscrive com'era.
interface ConTesto {
  text?: string
}

export type RuleCondition = (
  | { op: 'has'; id: string; name: string }
  | { op: 'prop'; id: string; name: string; prop: string }
  | { op: 'var'; name: string; value: string; kind: 'stato' | 'contatore' }
  | { op: 'count'; name: string; cmp: CountCmp; value: Operando }
  // [0.18.0 / B1] posizione del giocatore: «il giocatore è in [stanza]».
  | { op: 'playerIn'; room: string; name: string }
  // [v1.0.0 / Tema 3] confronto stato↔stato: «X è come Y» (entrambi stati).
  | { op: 'varEq'; name: string; other: string }
  // [v1.0.0 / Tema 2c] probabilità: «càpita (N su M)».
  | { op: 'chance'; num: number; den: number }
  // [motore 1.3] dove sta una cosa o un personaggio: «X è in Y», «X è qui».
  // place: id di una stanza/contenitore, oppure 'qui' | 'inventario' | 'nulla'.
  | { op: 'objIn'; id: string; name: string; place: string; placeName: string }
  // [motore 1.3] «il personaggio ha X».
  | { op: 'npcHas'; npc: string; npcName: string; id: string; name: string }
  // [motore 1.6 / B1] scorte di un contabile: «il giocatore ha almeno 2 pozioni»,
  // «non restano pozioni» (cmp '==' e value 0). 'name' è la forma plurale.
  | { op: 'stock'; id: string; name: string; cmp: '==' | '>=' | '>' | '<'; value: number }
  // [motore 1.6 / B3] una relazione: «il giocatore si fida di Saverio», «qualcuno si
  // fida del giocatore». a/b: id, 'giocatore', oppure i quantificatori 'qualcuno'/'qualcosa'.
  | RelationRef
  // La negazione: infissa dove la grammatica la offre («non ha», «non è»…), altrimenti
  // «non ( … )» (un gruppo, un confronto).
  | { op: 'not'; term: RuleCondition }
  | { op: 'and'; terms: RuleCondition[] }
  | { op: 'or'; terms: RuleCondition[] }
  | { op: 'unknown' }
) &
  ConTesto

// [motore 1.6 / B3] Il riferimento a una coppia di una relazione, in una condizione o in
// una conseguenza ('remove' = «non … più»). aName/bName sono le forme a metà frase.
export interface RelationRef {
  op: 'relation'
  a: string
  b: string
  aName: string
  bName: string
  rel: string
  base: string
  prep: string | null
  remove?: boolean
}

/** Come cambia un contatore. [motore 1.3] moltiplica, dividi (intera), modulo (il resto). */
export type CountMode = 'aumenta' | 'diminuisci' | 'diventa' | 'moltiplica' | 'dividi' | 'modulo'

// Conseguenza eseguibile (catena «e adesso …»).
export type RuleConsequence = (
  | { op: 'prop'; id: string; name: string; prop: string }
  // [motore 1.3] togliere una proprietà: «il panno non è più bagnato».
  | { op: 'unprop'; id: string; name: string; prop: string }
  | { op: 'var'; name: string; value: string; kind: 'stato' | 'contatore' }
  | { op: 'count'; name: string; mode: CountMode; value: Operando }
  // [motore 1.3] «la forza resta fra 0 e 10» (riporta il contatore nell'intervallo, adesso).
  | { op: 'limit'; name: string; min: Operando; max: Operando }
  // In scrittura (6c.3) il builder calcola la preposizione concordata e passa
  // prep/place (come l'op 'position'); in lettura restano assenti (il sidecar
  // ripiega su dest/destName). dest: id stanza/oggetto, o 'inventario'/'nulla'.
  | { op: 'move'; id: string; name: string; dest: string; destName: string; prep?: string; place?: string }
  // [0.18.0 / B2] teletrasporto del giocatore: «e adesso il giocatore è in [stanza]».
  // [motore 1.5] mode: 'mostra' = «va in» (mostra la stanza), 'tace' = «si ritrova in».
  | { op: 'teleport'; room: string; name: string; mode?: 'mostra' | 'tace' | null }
  // [motore 1.5] «segnala "gemito"»: un segnale per chi ospita la storia, niente testo.
  | { op: 'signal'; name: string }
  // [0.18.0 / B3] 'message' opzionale = testo d'esito personalizzato («vinci "…"»).
  | { op: 'end'; outcome: 'vinci' | 'perdi' | 'termina'; message?: string | null }
  // [v1.0.0 / Tema 3] copia stato↔stato: «X diventa Y» (Y è un altro stato).
  | { op: 'varCopy'; name: string; from: string }
  // [v1.0.0 / Tema 2b] estrazione: «X diventa uno fra a, b, c».
  | { op: 'pick'; name: string; values: string[]; kind: 'stato' | 'contatore' }
  // [v1.0.0 / Tema 4a] buio commutabile di una stanza: «la radura diventa buia/illuminata».
  | { op: 'dark'; room: string; name: string; dark: boolean }
  // [motore 1.3] un'uscita che si apre («la cucina collega est a il pozzo») o si chiude
  // («la cucina non collega più est») in partita.
  | { op: 'link'; room: string; name: string; direction: string; dest: string; destName: string }
  | { op: 'unlink'; room: string; name: string; direction: string }
  // [motore 1.3] un oggetto passa a un personaggio: «Saverio ha la mela».
  | { op: 'give'; npc: string; npcName: string; id: string; name: string }
  // [motore 1.6 / B3] una coppia di una relazione nasce o sparisce.
  | RelationRef
  // [1.6.0 / C1] Esegue una procedura nominata: «esegui <procedura>» (nome bare).
  | { op: 'callProc'; name: string }
  // [v1.0.0 / A5] movimento di un personaggio: «la guardia va in corridoio» (dest fissa)
  // o «il gatto cambia stanza» (adiacente, a caso). prep/place calcolati dalla UI come 'move'.
  | {
      op: 'movePNG'
      png: string
      name: string
      adjacent: boolean
      dest: string | null
      destName: string | null
      prep?: string
      place?: string
    }
  | { op: 'unknown' }
) &
  ConTesto

export interface RuleTarget {
  // [motore 1.3] 'category' = «qualcosa» / «qualcosa di pesante» (anche come secondo
  // bersaglio: «metti qualcosa in qualcosa di aperto»). Allora 'name'/'secondaryName' sono
  // già la forma da scrivere e 'category'/'secondaryCategory' la parola («pesante», '' per
  // «qualcosa» e basta, null se quel lato è un oggetto preciso).
  kind: 'object' | 'direction' | 'category'
  id: string | null
  name: string
  prep: string | null
  secondaryId: string | null
  secondaryName: string | null
  category?: string | null
  secondaryCategory?: string | null
}

// Bersaglio in SCRITTURA (op 'rule'): solo i campi che il serializzatore emette
// (niente id, che servono solo in lettura per l'identità).
export interface SerializeRuleTarget {
  kind: 'object' | 'direction' | 'category'
  name: string
  prep: string | null
  secondaryName: string | null
}

// --- [Studio 1.0 / motore 1.4] Parole e comandi -----------------------------------
export interface WordsVerb {
  word: string
  noObject: boolean
  span: OutlineSpan | null
}
export interface WordsSynonym {
  word: string
  target: string
  voluto: boolean
  span: OutlineSpan | null
}
export type CommandsMode = 'entrambi' | 'testo' | 'pulsanti'
export interface WorldWords {
  ok: boolean
  mode: CommandsMode
  modeSpan: OutlineSpan | null
  verbs: WordsVerb[]
  synonyms: WordsSynonym[]
  // [sidecar 0.16 / motore 1.5] «"esamina" non fa passare il tempo.»
  freeVerbs?: { word: string; span: OutlineSpan | null }[]
  errors: Diagnostic[]
}

export type RulePhase = 'invece' | 'prima' | 'dopo'

// [motore 1.5] Le code di un ramo: «e poi dire "…"» (dopo le conseguenze) e «e basta»
// (ferma l'azione, solo nelle «Prima di»). I pannelli le mostrano e le conservano;
// si cambiano nel testo.
export interface CodaEsito {
  thenSay?: string | null
  stops?: boolean
  /** [sidecar 0.16] «adesso» / «e adesso» davanti alla prima conseguenza di un ramo senza
   * «dire» (facoltativo): si riscrive com'era. */
  lead?: string | null
}

// [motore 1.3] Il ramo «altrimenti» di una regola con condizione.
export interface RuleOtherwise extends CodaEsito {
  response: string
  consequences: RuleConsequence[]
}

export interface Rule extends CodaEsito {
  span: OutlineSpan | null
  // [motore 1.3] 'invece' (default), 'prima' (poi l'azione prosegue), 'dopo'.
  phase?: RulePhase
  otherwise?: RuleOtherwise | null
  verb: string
  // [motore 1.5] Una frase su più verbi («Invece di usa oppure accendi …»): tutti, il
  // primo è 'verb'.
  verbs?: string[]
  // [motore 1.5] «per la prima volta»: una condizione in più, vera finché il ramo
  // principale non è scattato una volta.
  firstTime?: boolean
  target: RuleTarget | null
  condition: RuleCondition | null
  response: string
  consequences: RuleConsequence[]
}

export interface GameEvent {
  span: OutlineSpan | null
  mode: 'al' | 'ogni'
  n: number
  response: string
  consequences: RuleConsequence[]
  thenSay?: string | null // [motore 1.5]
  lead?: string | null
}

// [Livello 8] Demone (sentinella): sorveglia una condizione a ogni turno e scatta
// da solo. 'ogni' = ogni turno in cui è vera; 'quando' = appena diventa vera (a ogni passaggio da falsa a vera).
// 'ogni' = «Ogni turno se …»; 'quando' = «Quando … [diventa vera]»; 'dopo' = «N turni
// dopo che …» (un timer che parte quando la condizione diventa vera).
export type DemonMode = 'ogni' | 'quando' | 'dopo'

export interface Demon {
  span: OutlineSpan | null
  mode: DemonMode
  /** [motore 1.3] Solo con 'dopo': quanti turni dopo. */
  n?: number
  /** «Quando X: …» scritto senza «diventa vera». */
  plain?: boolean
  condition: RuleCondition | null
  response: string
  consequences: RuleConsequence[]
  firstTime?: boolean // [motore 1.5] solo con 'quando': una volta in tutta la partita
  thenSay?: string | null // [motore 1.5]
  lead?: string | null
}

// [sidecar 0.16 / motore 1.5] Un arrivo: «Quando il giocatore entra in X [per la prima
// volta] [se …]: …». Scatta quando il giocatore arriva nella stanza, prima che sia descritta.
export interface Arrival extends CodaEsito {
  span: OutlineSpan | null
  room: string
  name: string
  firstTime?: boolean
  condition: RuleCondition | null
  response: string
  consequences: RuleConsequence[]
}

export interface RulesMenu {
  verbs: string[]
  // [sidecar 0.16] I comandi dichiarati dall'autore («"lancia" è un comando.») e, fra
  // tutti, quelli senza oggetto.
  authorVerbs?: string[]
  intransitiveVerbs?: string[]
  // [sidecar 0.16] Gli stati calcolati (si leggono nelle condizioni, non si assegnano) e
  // i nomi di stati e contatori come li scrive l'autore («la sete»).
  computedStates?: string[]
  variableNames?: Record<string, string>
  // 'countable'/'plural': un oggetto contabile e la sua forma plurale dichiarata.
  objects: { id: string; name: string; kind: ObjectKind; countable?: boolean; plural?: string | null }[]
  rooms: { id: string; name: string }[]
  directions: string[]
  states: string[]
  counters: string[]
  // Valori ammessi per ogni stato (osservati ∪ commento canonico). Alimenta il
  // dropdown del valore-stato nel builder di regole. Mappa id-stato -> valori.
  stateValues: Record<string, string[]>
  // [1.6.0 / B3] Relazioni dichiarate (per le conseguenze/condizioni di relazione).
  relations?: { name: string; locution: string; arity: RelationArity; reciprocal: boolean; prep: string | null; base?: string }[]
  // [1.6.0 / C1] I nomi delle procedure nominate, per la conseguenza «esegui …».
  procedures?: string[]
}

// [1.6.0 / C1] Una procedura nominata («Definisci "…" come: …»): il nome, lo span
// della frase e il corpo (catena di conseguenze). L'editor la mostra, la crea e la
// riscrive (sostituendo lo span); «esegui …» la richiama come conseguenza.
export interface ProcedureDef {
  name: string
  span: OutlineSpan | null
  consequences: RuleConsequence[]
}

export interface WorldRules {
  ok: boolean
  rules: Rule[]
  events: GameEvent[]
  demons: Demon[]
  // [sidecar 0.16] Gli arrivi («Quando il giocatore entra in …»).
  arrivals?: Arrival[]
  menu: RulesMenu
  // [1.6.0 / C1] Le procedure nominate con il loro corpo (assente/ vuoto se nessuna).
  procedures?: ProcedureDef[]
  errors: Diagnostic[]
}

// --- Pannello Stati & Contatori ---

// Uno STATO globale (variabile enum-like). 'values' è l'elenco curato dei valori
// ammessi (valore iniziale ∪ commento canonico '# valori di X: …'). Gli span
// permettono all'IDE di modificare/eliminare le frasi via splice Monaco.
export interface VarState {
  name: string
  initial: string | null
  initialSpan: OutlineSpan | null
  declSpan: OutlineSpan | null
  values: string[]
  valuesComment: { span: OutlineSpan | null; values: string[] } | null
  /** [sidecar 0.16] «(voluto)»: lo legge l'interfaccia, non la storia (niente avviso «mai letto»). */
  intended?: boolean
}

// [1.6.0 / Q1] L'invariante di clamp di un contatore: «La X resta sempre fra A e B.».
// Gli estremi sono Operando (un letterale numerico o un «[contatore]» dinamico); lo
// span ancora la frase per riscriverla o toglierla. L'editor edita gli estremi
// LETTERALI; uno estremo dinamico resta in sola lettura (si cambia nel testo).
export interface ClampInvariant {
  min: Operando
  max: Operando
  span: OutlineSpan | null
}

export interface VarCounter {
  name: string
  declSpan: OutlineSpan | null
  // [0.16.0] Valore iniziale (default 0) e span della frase «X parte da N.» (null se assente).
  initial: number
  initialSpan: OutlineSpan | null
  // [1.6.0 / Q1] Invariante di clamp dichiarata (null se il contatore non ne ha).
  clamp?: ClampInvariant | null
  /** [sidecar 0.16] «(voluto)». */
  intended?: boolean
}

// [1.6.0 / C2] Uno STATO CALCOLATO («La protezione è attiva quando …»): il suo
// valore viene da una condizione, non da un'assegnazione. L'editor lo mostra in SOLA
// LETTURA (si cambia nel testo): 'values' sono i valori che può assumere, 'spans'
// ancorano ogni frase «X è V quando C» (per toglierle tutte in un colpo).
export interface VarComputed {
  name: string
  values: string[]
  spans: OutlineSpan[]
  // [sidecar 0.16] Ogni clausola «X è V quando C», nell'ordine del testo (vince la prima
  // vera): il valore, la condizione (struttura e testo) e la sua frase.
  clauses?: { value: string; condition: RuleCondition | null; conditionText: string; span: OutlineSpan | null }[]
}

export interface WorldVariables {
  ok: boolean
  states: VarState[]
  counters: VarCounter[]
  // [1.6.0 / C2] Stati calcolati (sola lettura); assente/ vuoto se la storia non ne ha.
  computed?: VarComputed[]
  errors: Diagnostic[]
}

// --- [1.6.0 / B3] Pannello Relazioni di prima classe ------------------------------

// L'arietà di una relazione: quante coppie può reggere su ciascun lato. 'uno-a-uno'
// e 'uno-a-molti' sfrattano le coppie in conflitto quando se ne aggiunge una nuova
// (lo fa il motore); 'molti-a-molti' le accumula.
export type RelationArity = 'uno-a-uno' | 'uno-a-molti' | 'molti-a-molti'

// Una coppia ASSERITA d'autore (la frase 'Il giocatore si fida di Saverio.'). 'a'/'b'
// sono gli id dei membri (o 'giocatore'); 'aName'/'bName' le forme a metà frase, già
// pronte per il serializzatore 'relation_fact'. 'span' ancora la frase per toglierla.
// 'base'/'prep' ripetono i dati della relazione, così la coppia è una spec completa.
export interface RelationPair {
  a: string
  b: string
  aName: string
  bName: string
  rel: string
  base: string
  prep: string | null
  span: OutlineSpan | null
}

// Una relazione dichiarata ('"si fida di" è una relazione molti a molti ed è
// reciproca.'): la locuzione, l'arietà, la reciprocità, la preposizione finale (se
// c'è), la base (locuzione senza preposizione) e lo span della dichiarazione, più le
// coppie asserite. L'editor mostra solo le FRASI SCRITTE (scatola di vetro): il
// rovescio della reciprocità e gli sfratti dell'arietà non compaiono come righe.
export interface RelationDecl {
  name: string
  locution: string
  arity: RelationArity
  reciprocal: boolean
  prep: string | null
  base: string
  declSpan: OutlineSpan | null
  pairs: RelationPair[]
}

// Un possibile membro di una coppia (per il form «aggiungi coppia»): il giocatore o
// un'entità/stanza. 'name' è la forma a metà frase (aName/bName del serializzatore).
export interface RelationMember {
  id: string
  name: string
  kind: 'giocatore' | ObjectKind | 'stanza'
}

export interface WorldRelations {
  ok: boolean
  relations: RelationDecl[]
  members: RelationMember[]
  errors: Diagnostic[]
}

// --- [1.6.0] Grafo di vincibilità (analisi statica del motore) --------------------
//
// Una VISTA del .fav (non lo modifica): l'IDE mostra «per vincere serve…», le stanze
// irraggiungibili, gli oggetti orfani, i finali irraggiungibili. Il cuore è il report
// di collaudo.analizza_vincibilita; in più il sidecar deriva gli id (stanze/oggetti)
// per evidenziarli sulla mappa, coerenti con le liste del report.

export type WinnabilityEsito = 'vincibile-staticamente' | 'ostruzione-possibile' | 'nessuna-vittoria'

// Un nodo della «catena della vittoria»: un requisito, se è vero all'avvio, e i
// produttori (conseguenze/azioni) che lo soddisfano, coi loro prerequisiti (ricorsivo).
export interface WinnabilityChainNode {
  requisito: string
  vero_all_avvio: boolean
  bloccante: boolean
  ciclico: boolean
  produttori: {
    dove: string
    comando: string | null
    prerequisiti: WinnabilityChainNode[]
    troncato?: boolean
  }[]
}

// Una sorgente di vittoria (una conseguenza «vinci»): la sua condizione, la catena a
// ritroso e i requisiti «bloccanti» (né veri all'avvio né producibili).
export interface WinnabilitySource {
  tipo: string
  contesto: string
  comando: string | null
  condizione: string
  catena: WinnabilityChainNode[]
  bloccanti: string[]
  ostruzione_sospetta: boolean
}

export interface WinnabilityReport {
  versione_motore: string
  livello: number
  limite_onesto: string
  partenza: string | null
  vittoria: { n_sorgenti: number; esito: WinnabilityEsito; sorgenti: WinnabilitySource[] }
  linter: {
    stanze_isolate: string[]
    oggetti_orfani: string[]
    regole_morte: string[]
    stati_inutilizzati: string[]
  }
  regole_irraggiungibili: { comando: string; condizione: string; atomi_mai_soddisfacibili: string[] }[]
  scorte: { dove: string; requisito: string; contatore: string; perche: string }[]
}

export interface WorldWinnability {
  ok: boolean
  report: WinnabilityReport | null
  // Le stanze del mondo (id→nome), per mappare gli id sull'overlay.
  rooms: { id: string; name: string }[]
  start: string | null
  // Id derivati dal report (coerenti con le liste del linter), per l'overlay sulla mappa.
  reachableRooms: string[]
  unreachableRooms: string[]
  orphanObjects: string[]
  errors: Diagnostic[]
}

// --- Editor visuale dei dialoghi (Fase 6b) ---

// Una scelta del giocatore a un nodo. 'outcome' = ramificazione ('conduce' al
// nodo 'dest') o fine conversazione ('chiude'). Condizione/conseguenze riusano la
// shape JSON delle regole; quando assenti l'opzione è sempre disponibile/senza effetti.
export interface DialogueOptionView {
  text: string
  span: OutlineSpan | null
  condition: RuleCondition | null
  outcome: 'conduce' | 'chiude'
  dest: string | null
  consequences: RuleConsequence[]
}

// Un nodo del grafo di dialogo: la battuta dell'NPC ('line') + le opzioni del
// giocatore. 'speaker' è l'NPC che vi parla (dalla frase «X al nodo "n" dice …»).
// [sidecar 0.16] Una battuta di un nodo. Senza condizione è quella di base; con una
// condizione vale solo quando è vera (vince la prima vera, la base fa da ripiego).
export interface DialogueLine {
  text: string
  condition: RuleCondition | null
  conditionText: string
  speaker: { id: string; name: string }
  span: OutlineSpan | null
}

export interface DialogueNode {
  label: string
  speaker: { id: string; name: string } | null
  /** La battuta di base (senza «se») e la sua frase. */
  line: string
  lineSpan: OutlineSpan | null
  /** [sidecar 0.16] TUTTE le battute del nodo, anche quelle con una condizione. */
  lines?: DialogueLine[]
  options: DialogueOptionView[]
}

// [sidecar 0.16 / motore 1.3] Un argomento di conversazione: «Se chiedi a X di "…": …».
// Il giocatore scrive «chiedi a X di …»; vince la prima risposta la cui condizione è vera.
export interface DialogueTopic extends CodaEsito {
  span: OutlineSpan | null
  npc: string
  npcName: string
  keys: string[]
  condition: RuleCondition | null
  response: string
  consequences: RuleConsequence[]
  thenSay?: string | null
}

// Un personaggio (NPC). 'startNode' è l'etichetta del nodo d'ingresso del dialogo.
export interface DialogueNpc {
  id: string
  name: string
  startNode: string | null
  defSpan: OutlineSpan | null
  startSpan: OutlineSpan | null
}

// [sidecar 0.16] Lo stesso menu delle regole (oggetti, stanze, stati, relazioni,
// procedure…), più i personaggi e le etichette dei nodi.
export interface DialoguesMenu extends RulesMenu {
  npcs: { id: string; name: string }[]
  nodeLabels: string[]
}

export interface WorldDialogues {
  ok: boolean
  npcs: DialogueNpc[]
  nodes: DialogueNode[]
  // [sidecar 0.16] Gli argomenti di conversazione («Se chiedi a X di …»).
  topics?: DialogueTopic[]
  menu: DialoguesMenu
  errors: Diagnostic[]
}

// --- [sidecar 0.16 / Studio 1.5] La presentazione e le impostazioni della storia ---

export interface StoryField {
  value: string
  span: OutlineSpan | null
}
export interface StorySwitch {
  on: boolean
  span: OutlineSpan | null
}
export interface WorldStory {
  ok: boolean
  title: StoryField | null
  author: StoryField | null
  prologue: StoryField | null
  ifid: StoryField | null
  /** «La riga di stato è "…".»: una riga sempre in vista, con i segnaposto [nome]. */
  statusLine: StoryField | null
  /** I messaggi del motore che la storia ridefinisce («Il messaggio "non capisco" è "…".»). */
  messages: { key: string; text: string; span: OutlineSpan | null }[]
  /** Tutti i messaggi ridefinibili, col testo che il motore usa se non lo si cambia. */
  messageKeys: { key: string; default: string }[]
  /** I testi con un nome («Il testo "saluto" è "…".»), da richiamare con [saluto]. */
  texts: { name: string; text: string; span: OutlineSpan | null }[]
  /** «Le uscite nominano solo le stanze visitate.» */
  anonymousExits: StorySwitch
  /** «I demoni guardano la fine del turno.» */
  demonsEndOfTurn: StorySwitch
  errors: Diagnostic[]
}

// --- File system (Fase 1) ---

export interface FileNode {
  name: string
  path: string
  type: 'file' | 'dir'
  children?: FileNode[]
}

export interface OpenedProject {
  root: string
  tree: FileNode[]
}

// --- Auto-updater (GitHub Releases) ---

export type UpdaterStatus =
  | { type: 'idle' }
  | { type: 'checking'; manual?: boolean }
  | { type: 'not-available'; manual?: boolean; currentVersion: string }
  | {
      type: 'available'
      /** true se il controllo l'ha chiesto chi usa Studio (dal menu). */
      manual?: boolean
      currentVersion: string
      version: string
      releaseNotes: string
      releaseUrl: string
      assetName?: string
      assetSize?: number
      canAutoInstall: boolean
    }
  | {
      type: 'downloading'
      version: string
      percent: number
      transferred: number
      total: number
    }
  | {
      type: 'ready'
      version: string
      installerPath?: string
      canAutoInstall: boolean
    }
  | { type: 'error'; message: string; manual?: boolean }
