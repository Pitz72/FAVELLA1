// Costruttori visuali CONDIVISI di condizioni e conseguenze (la «logica senza
// codice»), usati da Regole, Eventi, Demoni, Arrivi, Procedure, Dialoghi e Argomenti.
//
// [Studio 1.5] Coprono tutto il linguaggio. Fino a Studio 1.4 sapevano costruire una
// parte delle forme: le altre o tenevano la frase in sola lettura («Nel testo»), o —
// peggio — comparivano come una riga vuota, e alcune si riscrivevano sbagliate
// («moltiplica la forza per 2» diventava «diminuisci la forza di 2»). Ora:
//  • ogni condizione e ogni conseguenza che il motore conosce ha il suo controllo;
//  • una forma che questa versione non conosce si mostra col suo testo (lo manda il
//    motore, campo `text`) e si riscrive com'era: si può togliere, non rovinare.

import { useEffect, useId, useState } from 'react'
import type {
  RuleCondition,
  RuleConsequence,
  RulesMenu,
  CountCmp,
  CountMode,
  Operando,
  RelationRef
} from '../../../shared/protocol'
import { prepPlace } from '../utils/posizione'
import { IconaChiudi } from './Icone'

// Il sottoinsieme del menu che serve ai costruttori. Sia il menu delle regole sia quello
// dei dialoghi lo soddisfano (dal sidecar 0.16 sono lo stesso menu).
export type LogicMenu = Pick<RulesMenu, 'objects' | 'rooms' | 'states' | 'counters' | 'stateValues'> &
  Partial<Pick<RulesMenu, 'directions' | 'procedures' | 'relations' | 'computedStates' | 'variableNames'>>

type Cond<K extends RuleCondition['op']> = Extract<RuleCondition, { op: K }>
type Cons<K extends RuleConsequence['op']> = Extract<RuleConsequence, { op: K }>

/** Toglie il testo canonico (`text`) da un nodo che sta per cambiare: non varrebbe più. */
function pulita<T extends { text?: string }>(nodo: T): T {
  if (nodo.text === undefined) return nodo
  const { text: _vecchio, ...resto } = nodo
  return resto as T
}

/** Il nome di uno stato o di un contatore come lo scrive l'autore («la sete»). */
export function nomeVariabile(menu: LogicMenu, id: string): string {
  return menu.variableNames?.[id] ?? id
}

/** Gli stati che una condizione può leggere: quelli dichiarati e quelli calcolati. */
function statiLeggibili(menu: LogicMenu): string[] {
  return [...menu.states, ...(menu.computedStates ?? []).filter((s) => !menu.states.includes(s))]
}

const personaggi = (menu: LogicMenu): LogicMenu['objects'] => menu.objects.filter((o) => o.kind === 'personaggio')
const contabili = (menu: LogicMenu): LogicMenu['objects'] => menu.objects.filter((o) => o.countable && o.plural)

// --- Relazioni: i membri di una coppia --------------------------------------------
// Il giocatore, un'entità (oggetto, personaggio, stanza) e — solo nelle condizioni — i
// quantificatori «qualcuno» / «qualcosa». Gli id sono quelli del motore.
const GIOCATORE = 'giocatore'
const QUALCUNO = '<qualcuno>'
const QUALCOSA = '<qualcosa>'

function nomeMembro(menu: LogicMenu, id: string): string {
  if (id === GIOCATORE) return 'il giocatore'
  if (id === QUALCUNO) return 'qualcuno'
  if (id === QUALCOSA) return 'qualcosa'
  return menu.objects.find((o) => o.id === id)?.name ?? menu.rooms.find((r) => r.id === id)?.name ?? id
}

function SelectMembro({
  valore,
  menu,
  conQuantificatori,
  etichetta,
  onScegli
}: {
  valore: string
  menu: LogicMenu
  conQuantificatori: boolean
  etichetta: string
  onScegli: (id: string) => void
}): JSX.Element {
  const noto =
    valore === GIOCATORE ||
    valore === QUALCUNO ||
    valore === QUALCOSA ||
    menu.objects.some((o) => o.id === valore) ||
    menu.rooms.some((r) => r.id === valore)
  return (
    <select aria-label={etichetta} value={valore} onChange={(e) => onScegli(e.target.value)}>
      {!noto && <option value={valore}>{valore}</option>}
      <option value={GIOCATORE}>il giocatore</option>
      {conQuantificatori && (
        <optgroup label="Chiunque, qualunque cosa">
          <option value={QUALCUNO}>qualcuno</option>
          <option value={QUALCOSA}>qualcosa</option>
        </optgroup>
      )}
      {menu.objects.length > 0 && (
        <optgroup label="Oggetti e personaggi">
          {menu.objects.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </optgroup>
      )}
      {menu.rooms.length > 0 && (
        <optgroup label="Stanze">
          {menu.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  )
}

/** Una coppia di relazione coi nomi rifatti dai suoi id (per condizioni e conseguenze). */
function relazioneCon(menu: LogicMenu, base: RelationRef, cambia: Partial<Pick<RelationRef, 'a' | 'b' | 'rel' | 'remove'>>): RelationRef {
  const a = cambia.a ?? base.a
  const b = cambia.b ?? base.b
  const nome = cambia.rel ?? base.rel
  const rel = menu.relations?.find((r) => r.name === nome)
  return {
    op: 'relation',
    a,
    b,
    aName: nomeMembro(menu, a),
    bName: nomeMembro(menu, b),
    rel: nome,
    base: rel?.base ?? (rel ? rel.locution : base.base),
    prep: rel ? rel.prep : base.prep,
    ...(cambia.remove !== undefined ? { remove: cambia.remove } : base.remove !== undefined ? { remove: base.remove } : {})
  }
}

function relazioneDiDefault(menu: LogicMenu): RelationRef | null {
  const rel = menu.relations?.[0]
  if (!rel) return null
  const altro = personaggi(menu)[0] ?? menu.objects[0]
  const b = altro ? altro.id : QUALCUNO
  return {
    op: 'relation',
    a: GIOCATORE,
    b,
    aName: 'il giocatore',
    bName: nomeMembro(menu, b),
    rel: rel.name,
    base: rel.base ?? rel.locution,
    prep: rel.prep
  }
}

function RigaRelazione({
  valore,
  menu,
  conQuantificatori,
  onChange
}: {
  valore: RelationRef
  menu: LogicMenu
  conQuantificatori: boolean
  onChange: (r: RelationRef) => void
}): JSX.Element {
  const relazioni = menu.relations ?? []
  return (
    <>
      <SelectMembro
        etichetta="Chi"
        valore={valore.a}
        menu={menu}
        conQuantificatori={conQuantificatori}
        onScegli={(a) => onChange(relazioneCon(menu, valore, { a }))}
      />
      <select aria-label="La relazione" value={valore.rel} onChange={(e) => onChange(relazioneCon(menu, valore, { rel: e.target.value }))}>
        {!relazioni.some((r) => r.name === valore.rel) && <option value={valore.rel}>{valore.rel}</option>}
        {relazioni.map((r) => (
          <option key={r.name} value={r.name}>
            {r.locution}
          </option>
        ))}
      </select>
      <SelectMembro
        etichetta="Con chi o che cosa"
        valore={valore.b}
        menu={menu}
        conQuantificatori={conQuantificatori}
        onScegli={(b) => onChange(relazioneCon(menu, valore, { b }))}
      />
    </>
  )
}

// [v1.0.0 / Tema 2b] Campo dei valori di un'estrazione «uno fra a, b, c». Usa una
// bozza locale (commit all'uscita dal campo) così l'autore può digitare virgole e
// spazi senza che il parsing istantaneo gli mangi la punteggiatura.
function PickValuesInput({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }): JSX.Element {
  const [draft, setDraft] = useState(values.join(', '))
  useEffect(() => setDraft(values.join(', ')), [values])
  const commit = (): void => {
    onChange(
      draft
        .split(',')
        .map((v) => v.trim())
        .filter((v) => v.length > 0)
    )
  }
  return (
    <input
      type="text"
      style={{ flex: 1, minWidth: 160 }}
      aria-label="I valori fra cui sorteggiare, separati da virgole"
      placeholder="valori separati da virgola (es. sereno, pioggia, nebbia)"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
    />
  )
}

// Tipi di conseguenza offerti dal builder.
export type ConsKind =
  | 'prop'
  | 'unprop'
  | 'var'
  | 'count'
  | 'limit'
  | 'move'
  | 'teleport'
  | 'end'
  | 'varCopy'
  | 'pick'
  | 'dark'
  | 'link'
  | 'unlink'
  | 'movePNG'
  | 'give'
  | 'relation'
  | 'callProc'
  | 'signal'

export const CONS_LABEL: Record<ConsKind, string> = {
  prop: 'dai una proprietà a un oggetto',
  unprop: 'togli una proprietà a un oggetto',
  var: 'cambia il valore di uno stato',
  count: 'cambia un contatore',
  limit: 'tieni un contatore fra due valori',
  move: 'sposta un oggetto',
  teleport: 'sposta il giocatore',
  end: 'fine partita',
  varCopy: 'copia uno stato in un altro', // Tema 3
  pick: 'sorteggia il valore di uno stato', // Tema 2b
  dark: 'una stanza diventa buia o si illumina', // Tema 4a
  link: 'apri un passaggio fra due stanze', // motore 1.3
  unlink: 'chiudi un passaggio', // motore 1.3
  movePNG: 'sposta un personaggio', // A5
  give: 'un personaggio riceve un oggetto', // motore 1.3
  relation: 'crea o togli un legame (relazione)', // motore 1.6
  callProc: 'esegui una procedura', // motore 1.6
  signal: 'manda un segnale a chi ospita la storia' // motore 1.5
}

// [UX 2026-06-17] Raggruppamento del menu «Fai questo…» per progressive disclosure:
// in cima gli effetti di tutti i giorni, poi le primitive più rare. Condiviso da tutti
// i moduli così l'ordine e i gruppi non divergono mai.
export const CONS_GROUPS: { label: string; kinds: ConsKind[] }[] = [
  { label: 'Effetti comuni', kinds: ['prop', 'unprop', 'var', 'count', 'move', 'teleport', 'end'] },
  { label: 'Il mondo cambia', kinds: ['dark', 'link', 'unlink', 'movePNG', 'give'] },
  { label: 'Il caso e i numeri', kinds: ['pick', 'varCopy', 'limit'] }
]

// I gruppi del menu «Fai questo…» per un dato menu: i gruppi fissi, più «Relazioni» e
// «Procedure» solo se la storia ne dichiara (un'opzione che non porta a niente è un
// vicolo cieco), e in fondo il segnale per chi ospita la storia.
export function consGroups(menu: LogicMenu): { label: string; kinds: ConsKind[] }[] {
  const gruppi = [...CONS_GROUPS]
  if (menu.relations && menu.relations.length > 0) gruppi.push({ label: 'Relazioni', kinds: ['relation'] })
  if (menu.procedures && menu.procedures.length > 0) gruppi.push({ label: 'Procedure', kinds: ['callProc'] })
  gruppi.push({ label: 'Per chi ospita la storia', kinds: ['signal'] })
  return gruppi
}

/** Il menu «+ conseguenza»: il tipo da aggiungere e il pulsante. */
export function AggiungiConseguenza({
  menu,
  onAggiungi,
  children
}: {
  menu: LogicMenu
  onAggiungi: (c: RuleConsequence) => void
  children?: React.ReactNode
}): JSX.Element {
  const [kind, setKind] = useState<ConsKind>('prop')
  const pronta = defaultCons(kind, menu)
  return (
    <div className="objed-add">
      <select aria-label="Che cosa aggiungere" value={kind} onChange={(e) => setKind(e.target.value as ConsKind)}>
        {consGroups(menu).map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.kinds.map((k) => (
              <option key={k} value={k}>
                {CONS_LABEL[k]}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <button
        className="btn btn-quieto btn-piccolo"
        disabled={!pronta}
        title={pronta ? undefined : 'Nella storia manca ancora ciò che serve (un oggetto, uno stato, una stanza…)'}
        onClick={() => pronta && onAggiungi(pronta)}
      >
        + conseguenza
      </button>
      {children}
    </div>
  )
}

// Confronti su contatore (etichette leggibili). Include ≤ (al massimo) e ≠.
export const CMP_LABELS: Record<CountCmp, string> = {
  '==': 'è',
  '!=': 'non è',
  '>=': 'è almeno',
  '>': 'è più di',
  '<': 'è meno di',
  '<=': 'è al massimo'
}

// [motore 1.5] Come la conseguenza sposta il giocatore: «è in» (come sempre),
// «va in» (mostra la stanza d'arrivo), «si ritrova in» (non la mostra).
export const TELETRASPORTO: Record<string, string> = {
  '': 'il giocatore è in',
  mostra: 'il giocatore va in',
  tace: 'il giocatore si ritrova in'
}

const MODI_CONTATORE: { modo: CountMode; etichetta: string; prima: string }[] = [
  { modo: 'aumenta', etichetta: 'aumenta', prima: 'di' },
  { modo: 'diminuisci', etichetta: 'diminuisci', prima: 'di' },
  { modo: 'diventa', etichetta: 'diventa', prima: '' },
  { modo: 'moltiplica', etichetta: 'moltiplica', prima: 'per' },
  { modo: 'dividi', etichetta: 'dividi', prima: 'per' },
  { modo: 'modulo', etichetta: 'riduci al resto della divisione', prima: 'per' }
]

/**
 * Una conseguenza in breve, per le schede. Se il motore ha mandato la frase canonica la
 * si mostra tale e quale (è il testo dell'autore); altrimenti la si compone qui.
 */
export function conseqText(c: RuleConsequence): string {
  if (c.text) return c.text
  switch (c.op) {
    case 'prop':
      return `${c.name} è ${c.prop}`
    case 'unprop':
      return `${c.name} non è più ${c.prop}`
    case 'var':
      return `${c.name} è ${c.value}`
    case 'count': {
      const m = MODI_CONTATORE.find((x) => x.modo === c.mode)
      if (c.mode === 'diventa') return `${c.name} diventa ${operandoText(c.value)}`
      if (c.mode === 'aumenta' || c.mode === 'diminuisci') return `${c.mode} ${c.name}${c.value !== 1 ? ' di ' + operandoText(c.value) : ''}`
      return `${m?.etichetta ?? c.mode} ${c.name} ${m?.prima ?? ''} ${operandoText(c.value)}`
    }
    case 'limit':
      return `${c.name} resta fra ${operandoText(c.min)} e ${operandoText(c.max)}`
    case 'move':
      return `${c.name} è in ${c.destName}`
    case 'teleport':
      return `${TELETRASPORTO[c.mode ?? ''] ?? TELETRASPORTO['']} ${c.name}`
    case 'signal':
      return `segnala “${c.name}”`
    case 'end':
      return c.message ? `${c.outcome} “${c.message}”` : c.outcome
    case 'varCopy':
      return `${c.name} diventa ${c.from}`
    case 'pick':
      return `${c.name} diventa uno fra ${c.values.join(', ')}`
    case 'dark':
      return c.dark ? `${c.name} diventa buia` : `${c.name} diventa illuminata`
    case 'link':
      return `${c.name} collega ${c.direction} a ${c.destName}`
    case 'unlink':
      return `${c.name} non collega più ${c.direction}`
    case 'give':
      return `${c.npcName} ha ${c.name}`
    case 'relation':
      return c.remove ? `${c.aName} non ${c.base} più ${c.prep ?? ''} ${c.bName}` : `${c.aName} ${c.base} ${c.prep ?? ''} ${c.bName}`
    case 'movePNG':
      return c.adjacent ? `${c.name} cambia stanza` : `${c.name} va in ${c.destName ?? '?'}`
    case 'callProc':
      return `esegui ${c.name}`
    default:
      return '…'
  }
}

/** Avvolge tra parentesi le sotto-condizioni composite (per leggibilità). */
function gruppoTesto(c: RuleCondition): string {
  return c.op === 'and' || c.op === 'or' ? `(${condText(c)})` : condText(c)
}

/** Una condizione in breve (vedi conseqText). */
export function condText(c: RuleCondition): string {
  if (c.text) return c.text
  switch (c.op) {
    case 'has':
      return `il giocatore ha ${c.name}`
    case 'prop':
      return `${c.name} è ${c.prop}`
    case 'var':
      return `${c.name} è ${c.value}`
    case 'count':
      return `${c.name} ${CMP_LABELS[c.cmp]} ${operandoText(c.value)}`
    case 'playerIn':
      return `il giocatore è in ${c.name}`
    case 'varEq':
      return `${c.name} è come ${c.other}`
    case 'chance':
      return `càpita (${c.num} su ${c.den})`
    case 'objIn':
      return c.place === 'qui' ? `${c.name} è qui` : `${c.name} è in ${c.placeName}`
    case 'npcHas':
      return `${c.npcName} ha ${c.name}`
    case 'stock':
      return c.cmp === '==' && c.value === 0 ? `non restano ${c.name}` : `il giocatore ha ${STOCK_LABELS[c.cmp]} ${c.value} ${c.name}`.replace('  ', ' ')
    case 'relation':
      return `${c.aName} ${c.base} ${c.prep ?? ''} ${c.bName}`.replace('  ', ' ')
    case 'not':
      return `non ${gruppoTesto(c.term)}`
    case 'and':
      return c.terms.map(gruppoTesto).join(' e ')
    case 'or':
      return c.terms.map(gruppoTesto).join(' oppure ')
    default:
      return '…'
  }
}

const STOCK_LABELS: Record<Cond<'stock'>['cmp'], string> = {
  '==': '',
  '>=': 'almeno',
  '>': 'più di',
  '<': 'meno di'
}

// [v1.0.0 / Tema 1] Rende leggibile la quantità di un contatore: un letterale è il
// numero; le forme dinamiche (introdotte dai Temi) si descrivono a parole.
export function operandoText(v: Operando): string {
  if (typeof v === 'number') return String(v)
  if (v.kind === 'var') return `[${v.name}]`
  return `un numero fra ${v.min} e ${v.max}`
}

/**
 * Una conseguenza si può riscrivere? Sì, sempre che il motore la conosca o, se è una forma
 * nuova per questa versione di Studio, che porti il suo testo (allora si riscrive com'era).
 */
export function conseqRepresentable(c: RuleConsequence): boolean {
  return c.op !== 'unknown' || !!c.text
}

/** Come conseqRepresentable, per una condizione (ricorsiva). */
export function condRepresentable(c: RuleCondition | null): boolean {
  if (!c) return true
  if (c.op === 'not') return condRepresentable(c.term)
  if (c.op === 'and' || c.op === 'or') return c.terms.every(condRepresentable)
  return c.op !== 'unknown' || !!c.text
}

/** Tutti i campi obbligatori di una conseguenza sono riempiti? (Altrimenti la frase non compila.) */
/**
 * [Studio 1.5] Una proprietà («accesa») o il valore di uno stato («inquieta») è UNA parola:
 * con uno spazio la frase non compila più, e il pannello lasciava scriverla.
 */
export function parolaSola(v: string): boolean {
  return /^[\p{L}\p{N}'’]+$/u.test(v.trim())
}

export function conseguenzaCompleta(c: RuleConsequence): boolean {
  switch (c.op) {
    case 'prop':
    case 'unprop':
      return parolaSola(c.prop)
    case 'var':
      return parolaSola(c.value)
    case 'pick':
      return c.values.length > 0 && c.values.every(parolaSola)
    case 'signal':
      return c.name.trim().length > 0
    case 'unknown':
      return !!c.text
    default:
      return true
  }
}

/** Come conseguenzaCompleta, per una condizione (ricorsiva). */
export function condizioneCompleta(c: RuleCondition | null): boolean {
  if (!c) return true
  switch (c.op) {
    case 'prop':
      return parolaSola(c.prop)
    case 'var':
      return parolaSola(c.value)
    case 'chance':
      return c.num >= 1 && c.den >= 1
    case 'not':
      return condizioneCompleta(c.term)
    case 'and':
    case 'or':
      return c.terms.length > 0 && c.terms.every(condizioneCompleta)
    case 'unknown':
      return !!c.text
    default:
      return true
  }
}

// [v1.0.0 / Tema 1] Widget della QUANTITÀ di un contatore: un numero, il valore di
// un altro contatore ('[forza]'), o (solo nelle conseguenze) un'estrazione casuale
// ('un numero fra A e B'). `allowRand` è false nei confronti di condizione, dove la
// grammatica (operando_confronto) non ammette la forma casuale.
export function OperandoInput({
  value,
  menu,
  allowRand,
  etichetta,
  onChange
}: {
  value: Operando
  menu: LogicMenu
  allowRand: boolean
  /** Che cos'è questa quantità, per chi non vede il contesto («quanto», «minimo»…). */
  etichetta?: string
  onChange: (v: Operando) => void
}): JSX.Element {
  const cosa = etichetta ?? 'quanto'
  const kind = typeof value === 'number' ? 'num' : value.kind
  const setKind = (k: 'num' | 'var' | 'rand'): void => {
    if (k === 'num') onChange(0)
    else if (k === 'var') onChange({ kind: 'var', name: menu.counters[0] ?? '' })
    else onChange({ kind: 'rand', min: 1, max: 6 })
  }
  return (
    <>
      <select aria-label={`${cosa}: un numero o un altro contatore`} value={kind} onChange={(e) => setKind(e.target.value as 'num' | 'var' | 'rand')}>
        <option value="num">un numero</option>
        {(menu.counters.length > 0 || kind === 'var') && <option value="var">il valore di…</option>}
        {(allowRand || kind === 'rand') && <option value="rand">a caso fra…</option>}
      </select>
      {kind === 'num' && (
        <input
          type="number"
          aria-label={cosa}
          style={{ width: 80 }}
          value={typeof value === 'number' ? value : 0}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
        />
      )}
      {typeof value === 'object' && value.kind === 'var' && (
        <select aria-label={`${cosa}: quale contatore`} value={value.name} onChange={(e) => onChange({ kind: 'var', name: e.target.value })}>
          {!menu.counters.includes(value.name) && <option value={value.name}>{nomeVariabile(menu, value.name)}</option>}
          {menu.counters.map((c) => (
            <option key={c} value={c}>
              {nomeVariabile(menu, c)}
            </option>
          ))}
        </select>
      )}
      {typeof value === 'object' && value.kind === 'rand' && (
        <>
          <input
            type="number"
            aria-label={`${cosa}: il minimo`}
            style={{ width: 64 }}
            value={value.min}
            onChange={(e) => onChange({ kind: 'rand', min: Number(e.target.value) || 0, max: value.max })}
          />
          <span className="cons-arrow">e</span>
          <input
            type="number"
            aria-label={`${cosa}: il massimo`}
            style={{ width: 64 }}
            value={value.max}
            onChange={(e) => onChange({ kind: 'rand', min: value.min, max: Number(e.target.value) || 0 })}
          />
        </>
      )}
    </>
  )
}

// --- Spostamento: dal bersaglio scelto alla conseguenza `move` -------------------
// destSel codificato: 'sp:inventario' | 'sp:nulla' | 'r:<idStanza>' | 'o:<idOggetto>'.
// Per una stanza non si manda la preposizione: la sceglie il motore, che sa come l'autore
// dice quel luogo («sulla plancia») e altrimenti scrive «in <stanza>». Per un contenitore
// o un supporto si manda quella concordata («nella scatola», «sul tavolo»).

export function buildMove(objId: string, destSel: string, menu: LogicMenu): RuleConsequence | null {
  const o = menu.objects.find((x) => x.id === objId)
  if (!o) return null
  const base = { op: 'move' as const, id: o.id, name: o.name }
  if (destSel === 'sp:inventario') return { ...base, dest: 'inventario', destName: 'inventario' }
  if (destSel === 'sp:nulla') return { ...base, dest: 'nulla', destName: 'nulla' }
  if (destSel.startsWith('r:')) {
    const r = menu.rooms.find((x) => x.id === destSel.slice(2))
    if (r) return { ...base, dest: r.id, destName: r.name }
  }
  if (destSel.startsWith('o:')) {
    const t = menu.objects.find((x) => x.id === destSel.slice(2))
    if (t) return { ...base, dest: t.id, destName: t.name, ...prepPlace({ name: t.name, kind: t.kind }) }
  }
  return null
}

/** Valore corrente del select destinazione a partire da una conseguenza move. */
export function destSelOf(c: Cons<'move'>, menu: LogicMenu): string {
  if (c.dest === 'inventario') return 'sp:inventario'
  if (c.dest === 'nulla') return 'sp:nulla'
  if (menu.rooms.some((r) => r.id === c.dest)) return 'r:' + c.dest
  if (menu.objects.some((o) => o.id === c.dest)) return 'o:' + c.dest
  return ''
}

/**
 * Le conseguenze lette dalla storia, pronte per un modulo. Gli spostamenti verso un
 * contenitore o un supporto ricevono la preposizione concordata (la lettura non la porta);
 * tutto il resto resta com'è: lo riscrive il motore, nello stile dell'autore.
 */
export function arricchisciCons(cons: RuleConsequence[], menu: LogicMenu): RuleConsequence[] {
  return cons.map((c) => {
    if (c.op === 'move' && c.prep === undefined) {
      const t = menu.objects.find((x) => x.id === c.dest)
      if (t && (t.kind === 'contenitore' || t.kind === 'supporto')) return { ...c, ...prepPlace({ name: t.name, kind: t.kind }) }
    }
    return c
  })
}

/** Conseguenza di default del tipo scelto (null se mancano gli ingredienti). */
export function defaultCons(kind: ConsKind, menu: LogicMenu): RuleConsequence | null {
  const o = menu.objects[0]
  const r = menu.rooms[0]
  switch (kind) {
    case 'prop':
      return o ? { op: 'prop', id: o.id, name: o.name, prop: '' } : null
    case 'unprop':
      return o ? { op: 'unprop', id: o.id, name: o.name, prop: '' } : null
    case 'var': {
      const s = menu.states[0]
      return s ? { op: 'var', name: s, value: '', kind: 'stato' } : null
    }
    case 'count': {
      const c = menu.counters[0]
      return c ? { op: 'count', name: c, mode: 'aumenta', value: 1 } : null
    }
    case 'limit': {
      const c = menu.counters[0]
      return c ? { op: 'limit', name: c, min: 0, max: 10 } : null
    }
    case 'move':
      return o ? buildMove(o.id, 'sp:nulla', menu) : null
    case 'teleport':
      return r ? { op: 'teleport', room: r.id, name: r.name } : null
    case 'varCopy': {
      const s = menu.states[0]
      return s ? { op: 'varCopy', name: s, from: menu.states[1] ?? s } : null
    }
    case 'pick': {
      const s = menu.states[0]
      if (!s) return null
      // Parte dai valori noti dello stato (dal commento canonico o osservati); se
      // mancano, l'autore li aggiunge nel campo. Almeno uno serve per salvare.
      return { op: 'pick', name: s, values: (menu.stateValues?.[s] ?? []).slice(), kind: 'stato' }
    }
    case 'dark':
      return r ? { op: 'dark', room: r.id, name: r.name, dark: true } : null
    case 'link': {
      const a = menu.rooms[1] ?? r
      const dir = menu.directions?.[0] ?? 'nord'
      return r && a ? { op: 'link', room: r.id, name: r.name, direction: dir, dest: a.id, destName: a.name } : null
    }
    case 'unlink': {
      const dir = menu.directions?.[0] ?? 'nord'
      return r ? { op: 'unlink', room: r.id, name: r.name, direction: dir } : null
    }
    case 'movePNG': {
      const png = personaggi(menu)[0] ?? o
      if (!png) return null
      if (r) return { op: 'movePNG', png: png.id, name: png.name, adjacent: false, dest: r.id, destName: r.name }
      // Senza stanze, solo il movimento adiacente è possibile.
      return { op: 'movePNG', png: png.id, name: png.name, adjacent: true, dest: null, destName: null }
    }
    case 'give': {
      const png = personaggi(menu)[0]
      const cosa = menu.objects.find((x) => x.kind !== 'personaggio')
      return png && cosa ? { op: 'give', npc: png.id, npcName: png.name, id: cosa.id, name: cosa.name } : null
    }
    case 'relation':
      return relazioneDiDefault(menu)
    case 'callProc': {
      const p = menu.procedures?.[0]
      return p ? { op: 'callProc', name: p } : null
    }
    case 'signal':
      return { op: 'signal', name: '' }
    default:
      return { op: 'end', outcome: 'vinci' }
  }
}

// --- Condizioni: atomi di default ---
export type AtomKind =
  | 'has'
  | 'prop'
  | 'var'
  | 'count'
  | 'playerIn'
  | 'varEq'
  | 'chance'
  | 'objIn'
  | 'npcHas'
  | 'stock'
  | 'relation'

const ATOMI_NOTI: ReadonlySet<string> = new Set([
  'has',
  'prop',
  'var',
  'count',
  'playerIn',
  'varEq',
  'chance',
  'objIn',
  'npcHas',
  'stock',
  'relation'
])

// Atomi con la negazione infissa («non ha», «non è», «non è in»…). I contatori si negano
// col confronto «non è»; «càpita» e le scorte solo dentro un gruppo negato «non ( … )».
export const NEGATABLE: ReadonlySet<string> = new Set(['has', 'prop', 'var', 'playerIn', 'varEq', 'objIn', 'npcHas', 'relation'])

export function defaultAtomOfKind(kind: AtomKind, menu: LogicMenu): RuleCondition | null {
  const o = menu.objects[0]
  switch (kind) {
    case 'has':
      return o ? { op: 'has', id: o.id, name: o.name } : null
    case 'prop':
      return o ? { op: 'prop', id: o.id, name: o.name, prop: '' } : null
    case 'var': {
      const s = statiLeggibili(menu)[0]
      return s ? { op: 'var', name: s, value: '', kind: 'stato' } : null
    }
    case 'playerIn': {
      const r = menu.rooms[0]
      return r ? { op: 'playerIn', room: r.id, name: r.name } : null
    }
    case 'varEq': {
      const stati = statiLeggibili(menu)
      return stati[0] ? { op: 'varEq', name: stati[0], other: stati[1] ?? stati[0] } : null
    }
    case 'chance':
      return { op: 'chance', num: 1, den: 2 }
    case 'objIn':
      return o ? { op: 'objIn', id: o.id, name: o.name, place: 'qui', placeName: 'qui' } : null
    case 'npcHas': {
      const png = personaggi(menu)[0]
      const cosa = menu.objects.find((x) => x.kind !== 'personaggio')
      return png && cosa ? { op: 'npcHas', npc: png.id, npcName: png.name, id: cosa.id, name: cosa.name } : null
    }
    case 'stock': {
      const c = contabili(menu)[0]
      return c ? { op: 'stock', id: c.id, name: c.plural as string, cmp: '>=', value: 1 } : null
    }
    case 'relation':
      return relazioneDiDefault(menu)
    default: {
      const c = menu.counters[0]
      return c ? { op: 'count', name: c, cmp: '>=', value: 1 } : null
    }
  }
}

/** Primo atomo costruibile con gli ingredienti disponibili (oggetti → stati → contatori). */
export function defaultAtom(menu: LogicMenu): RuleCondition | null {
  return (
    defaultAtomOfKind('has', menu) ??
    defaultAtomOfKind('playerIn', menu) ??
    defaultAtomOfKind('var', menu) ??
    defaultAtomOfKind('count', menu) ??
    defaultAtomOfKind('chance', menu)
  )
}

type Gruppo = Cond<'and'> | Cond<'or'>
const eGruppo = (c: RuleCondition): c is Gruppo => c.op === 'and' || c.op === 'or'

/**
 * [Studio 1.2] Il costruttore lavora su un GRUPPO (e/oppure) alla radice, ma il motore
 * dà una condizione semplice così com'è ('se la porta è chiusa' → {op:'prop'}). Prima
 * della 1.2 il gruppo riceveva l'atomo e l'interfaccia si fermava (finestra vuota) appena
 * si apriva una regola o una risposta con una condizione sola. Qui la si avvolge.
 */
export function comeGruppo(c: RuleCondition): Gruppo {
  return eGruppo(c) ? c : { op: 'and', terms: [c] }
}

/** Il contrario, al salvataggio: un gruppo radice con un solo termine è quel termine. */
export function semplifica(c: RuleCondition | null): RuleCondition | null {
  if (!c) return null
  if (eGruppo(c) && c.terms.length === 1) return c.terms[0]
  return c
}

// === Costruttore di CONDIZIONI annidate (AND/OR/NOT + parentesi) ===============
// Un GRUPPO è un nodo e/oppure con N termini; ogni termine è un atomo o un altro
// gruppo (le parentesi). Un gruppo annidato si può negare per intero («non ( … )»).

export function CondGroup({
  node,
  menu,
  onChange,
  onRemove,
  isRoot,
  negato,
  onNegato
}: {
  node: Gruppo
  menu: LogicMenu
  onChange: (n: RuleCondition) => void
  onRemove: () => void
  isRoot?: boolean
  /** Il gruppo è negato per intero («non ( … )»). Solo per i gruppi annidati. */
  negato?: boolean
  onNegato?: (v: boolean) => void
}): JSX.Element {
  // Difesa: anche se arrivasse un atomo, lo si tratta come un gruppo di un termine.
  node = comeGruppo(node)
  const setTerm = (i: number, t: RuleCondition): void => onChange(pulita({ ...node, terms: node.terms.map((x, j) => (j === i ? t : x)) }))
  const removeTerm = (i: number): void => {
    const terms = node.terms.filter((_, j) => j !== i)
    if (terms.length === 0) {
      onRemove()
      return
    }
    // Un gruppo annidato con un solo termine si collassa nel termine (niente
    // parentesi inutili); il gruppo radice resta gruppo.
    if (terms.length === 1 && !isRoot) {
      onChange(terms[0])
      return
    }
    onChange(pulita({ ...node, terms }))
  }
  const addAtom = (): void => {
    const a = defaultAtom(menu)
    if (a) onChange(pulita({ ...node, terms: [...node.terms, a] }))
  }
  const addGroup = (): void => {
    const a = defaultAtom(menu)
    if (a) onChange(pulita({ ...node, terms: [...node.terms, { op: 'and', terms: [a] }] }))
  }

  return (
    <div className="cond-group" role="group" aria-label={isRoot ? 'La condizione' : negato ? 'Un gruppo di condizioni, negato' : 'Un gruppo di condizioni'}>
      <div className="cond-group-head">
        {onNegato && (
          <label className="cond-non" title="Nega tutto il gruppo: «non ( … )»">
            <input type="checkbox" checked={!!negato} onChange={(e) => onNegato(e.target.checked)} />
            non (tutto il gruppo)
          </label>
        )}
        <div className="objed-seg cond-conn" role="radiogroup" aria-label="Come si combinano le condizioni">
          <button role="radio" aria-checked={node.op === 'and'} className={node.op === 'and' ? 'on' : ''} onClick={() => onChange(pulita({ ...node, op: 'and' }))}>
            tutte vere (e)
          </button>
          <button role="radio" aria-checked={node.op === 'or'} className={node.op === 'or' ? 'on' : ''} onClick={() => onChange(pulita({ ...node, op: 'or' }))}>
            almeno una (oppure)
          </button>
        </div>
        {!isRoot && (
          <button className="cons-del" title="Togli il gruppo" aria-label="Togli questo gruppo di condizioni" onClick={onRemove}>
            <IconaChiudi size={14} />
          </button>
        )}
      </div>
      <div className="cond-terms">
        {node.terms.map((t, i) => {
          if (eGruppo(t)) {
            return (
              <CondGroup
                key={i}
                node={t}
                menu={menu}
                onChange={(nt) => setTerm(i, nt)}
                onRemove={() => removeTerm(i)}
                negato={false}
                onNegato={(v) => v && setTerm(i, { op: 'not', term: t })}
              />
            )
          }
          if (t.op === 'not' && eGruppo(t.term)) {
            const interno = t.term
            return (
              <CondGroup
                key={i}
                node={interno}
                menu={menu}
                onChange={(nt) => setTerm(i, { op: 'not', term: nt })}
                onRemove={() => removeTerm(i)}
                negato
                onNegato={(v) => !v && setTerm(i, interno)}
              />
            )
          }
          return <CondAtomRow key={i} node={t} menu={menu} onChange={(nt) => setTerm(i, nt)} onRemove={() => removeTerm(i)} />
        })}
      </div>
      <div className="objed-add cond-add">
        <button className="btn btn-quieto btn-piccolo" onClick={addAtom} disabled={!defaultAtom(menu)}>
          + condizione
        </button>
        <button className="btn btn-quieto btn-piccolo" onClick={addGroup} disabled={!defaultAtom(menu)} title="Un gruppo fra parentesi, con le sue condizioni">
          + gruppo ( )
        </button>
      </div>
    </div>
  )
}

/** Il luogo di «X è in …» come valore del menu: 'qui', 'inventario', 'nulla' o un id. */
function SelectLuogo({ atom, menu, onChange }: { atom: Cond<'objIn'>; menu: LogicMenu; onChange: (a: Cond<'objIn'>) => void }): JSX.Element {
  const contenitori = menu.objects.filter((o) => (o.kind === 'contenitore' || o.kind === 'supporto') && o.id !== atom.id)
  const noto =
    ['qui', 'inventario', 'nulla'].includes(atom.place) || menu.rooms.some((r) => r.id === atom.place) || contenitori.some((o) => o.id === atom.place)
  const scegli = (v: string): void => {
    const nome =
      v === 'qui' || v === 'inventario' || v === 'nulla'
        ? v
        : (menu.rooms.find((r) => r.id === v)?.name ?? menu.objects.find((o) => o.id === v)?.name ?? v)
    onChange(pulita({ ...atom, place: v, placeName: nome }))
  }
  return (
    <select aria-label="Dove" value={atom.place} onChange={(e) => scegli(e.target.value)}>
      {!noto && <option value={atom.place}>{atom.placeName}</option>}
      <optgroup label="Rispetto al giocatore">
        <option value="qui">qui (dove sta il giocatore)</option>
        <option value="inventario">in inventario</option>
        <option value="nulla">nel nulla (sparito)</option>
      </optgroup>
      {menu.rooms.length > 0 && (
        <optgroup label="In una stanza">
          {menu.rooms.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </optgroup>
      )}
      {contenitori.length > 0 && (
        <optgroup label="Dentro o sopra">
          {contenitori.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  )
}

function SelectOggetto({
  valore,
  nomeAttuale,
  oggetti,
  etichetta,
  onScegli
}: {
  valore: string
  /** Il nome di ora, mostrato se l'oggetto non è (più) fra quelli offerti. */
  nomeAttuale: string
  oggetti: LogicMenu['objects']
  etichetta: string
  onScegli: (o: LogicMenu['objects'][number]) => void
}): JSX.Element {
  return (
    <select
      aria-label={etichetta}
      value={valore}
      onChange={(e) => {
        const o = oggetti.find((x) => x.id === e.target.value)
        if (o) onScegli(o)
      }}
    >
      {!oggetti.some((o) => o.id === valore) && <option value={valore}>{nomeAttuale}</option>}
      {oggetti.map((o) => (
        <option key={o.id} value={o.id}>
          {o.name}
        </option>
      ))}
    </select>
  )
}

function SelectStanza({
  valore,
  nomeAttuale,
  menu,
  etichetta,
  onScegli
}: {
  valore: string
  nomeAttuale: string
  menu: LogicMenu
  etichetta: string
  onScegli: (r: LogicMenu['rooms'][number]) => void
}): JSX.Element {
  return (
    <select
      aria-label={etichetta}
      value={valore}
      onChange={(e) => {
        const r = menu.rooms.find((x) => x.id === e.target.value)
        if (r) onScegli(r)
      }}
    >
      {!menu.rooms.some((r) => r.id === valore) && <option value={valore}>{nomeAttuale}</option>}
      {menu.rooms.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </select>
  )
}

function SelectVariabile({
  valore,
  nomi,
  menu,
  etichetta,
  onScegli
}: {
  valore: string
  nomi: string[]
  menu: LogicMenu
  etichetta: string
  onScegli: (nome: string) => void
}): JSX.Element {
  return (
    <select aria-label={etichetta} value={valore} onChange={(e) => onScegli(e.target.value)}>
      {!nomi.includes(valore) && <option value={valore}>{nomeVariabile(menu, valore)}</option>}
      {nomi.map((s) => (
        <option key={s} value={s}>
          {nomeVariabile(menu, s)}
        </option>
      ))}
    </select>
  )
}

function SelectDirezione({ valore, menu, onScegli }: { valore: string; menu: LogicMenu; onScegli: (d: string) => void }): JSX.Element {
  const direzioni = menu.directions ?? []
  return (
    <select aria-label="La direzione" value={valore} onChange={(e) => onScegli(e.target.value)}>
      {!direzioni.includes(valore) && <option value={valore}>{valore}</option>}
      {direzioni.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  )
}

/** Il campo del valore di uno stato, con i valori noti suggeriti. */
function ValoreStato({ nome, valore, menu, onChange }: { nome: string; valore: string; menu: LogicMenu; onChange: (v: string) => void }): JSX.Element {
  const id = useId()
  return (
    <>
      <input
        type="text"
        list={id}
        aria-label={`Il valore di ${nomeVariabile(menu, nome)}`}
        placeholder="valore (es. svelata)"
        value={valore}
        aria-invalid={valore.trim() === ''}
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id={id}>
        {(menu.stateValues?.[nome] ?? []).map((v) => (
          <option key={v} value={v} />
        ))}
      </datalist>
    </>
  )
}

// Riga di un atomo (eventualmente negato). Mostra il selettore di tipo, la casella
// «non» (dove la grammatica la offre) e gli operandi del tipo scelto.
function CondAtomRow({
  node,
  menu,
  onChange,
  onRemove
}: {
  node: RuleCondition
  menu: LogicMenu
  onChange: (n: RuleCondition) => void
  onRemove: () => void
}): JSX.Element {
  const negated = node.op === 'not'
  const atom: RuleCondition = node.op === 'not' ? node.term : node
  const togli = (
    <button className="cons-del" title="Togli" aria-label="Togli questa condizione" onClick={onRemove}>
      <IconaChiudi size={14} />
    </button>
  )

  // Una forma senza un controllo suo (sconosciuta a questa versione, o una negazione che
  // si scrive «non ( … )»): si mostra com'è scritta e si riscrive uguale.
  if (!ATOMI_NOTI.has(atom.op) || (negated && !NEGATABLE.has(atom.op))) {
    return (
      <div className="cond-atom cond-atom-testo">
        <span className="cons-testo" title="Questa condizione si cambia nel testo: qui resta com’è scritta">
          {condText(node)}
        </span>
        {togli}
      </div>
    )
  }

  const kind = atom.op as AtomKind
  // Riavvolge l'atomo nella negazione se era negato (solo per gli atomi negabili).
  const emit = (a: RuleCondition): void => {
    const p = pulita(a)
    onChange(negated && NEGATABLE.has(p.op) ? { op: 'not', term: p } : p)
  }
  const setKind = (k: AtomKind): void => {
    const a = defaultAtomOfKind(k, menu)
    if (a) emit(a)
  }
  const toggleNon = (): void => {
    if (!NEGATABLE.has(kind)) return
    onChange(negated ? atom : { op: 'not', term: atom })
  }
  const stati = statiLeggibili(menu)

  return (
    <div className="cond-atom">
      <select aria-label="Che cosa controllare" value={kind} onChange={(e) => setKind(e.target.value as AtomKind)}>
        <optgroup label="Le più usate">
          <option value="has">il giocatore ha…</option>
          <option value="playerIn">il giocatore è in…</option>
          <option value="prop">un oggetto è…</option>
          <option value="var">uno stato è…</option>
        </optgroup>
        <optgroup label="Dove sono le cose">
          <option value="objIn">una cosa o un personaggio è in…</option>
          {(personaggi(menu).length > 0 || kind === 'npcHas') && <option value="npcHas">un personaggio ha…</option>}
          {(contabili(menu).length > 0 || kind === 'stock') && <option value="stock">quante copie ha il giocatore…</option>}
        </optgroup>
        <optgroup label="Avanzate">
          <option value="count">un contatore…</option>
          {(stati.length > 0 || kind === 'varEq') && <option value="varEq">uno stato è come un altro…</option>}
          {((menu.relations?.length ?? 0) > 0 || kind === 'relation') && <option value="relation">una relazione (legame)…</option>}
          <option value="chance">càpita (probabilità)…</option>
        </optgroup>
      </select>
      {NEGATABLE.has(kind) && (
        <label className="cond-non" title="Negazione (non…)">
          <input type="checkbox" checked={negated} onChange={toggleNon} />
          non
        </label>
      )}

      {atom.op === 'has' && (
        <SelectOggetto etichetta="Quale oggetto" valore={atom.id} nomeAttuale={atom.name} oggetti={menu.objects} onScegli={(o) => emit({ op: 'has', id: o.id, name: o.name })} />
      )}

      {atom.op === 'playerIn' && (
        <SelectStanza etichetta="Quale stanza" valore={atom.room} nomeAttuale={atom.name} menu={menu} onScegli={(r) => emit({ op: 'playerIn', room: r.id, name: r.name })} />
      )}

      {atom.op === 'prop' && (
        <>
          <SelectOggetto
            etichetta="Quale oggetto"
            valore={atom.id}
            nomeAttuale={atom.name}
            oggetti={menu.objects}
            onScegli={(o) => emit({ op: 'prop', id: o.id, name: o.name, prop: atom.prop })}
          />
          <span className="cons-arrow">è</span>
          <input
            type="text"
            aria-label="La proprietà"
            placeholder="proprietà (es. aperta)"
            value={atom.prop}
            aria-invalid={atom.prop.trim() === ''}
            onChange={(e) => emit({ ...atom, prop: e.target.value })}
          />
        </>
      )}

      {atom.op === 'var' && (
        <>
          <SelectVariabile etichetta="Quale stato" valore={atom.name} nomi={stati} menu={menu} onScegli={(n) => emit({ ...atom, name: n })} />
          <span className="cons-arrow">è</span>
          <ValoreStato nome={atom.name} valore={atom.value} menu={menu} onChange={(v) => emit({ ...atom, value: v })} />
        </>
      )}

      {atom.op === 'count' && (
        <>
          <SelectVariabile etichetta="Quale contatore" valore={atom.name} nomi={menu.counters} menu={menu} onScegli={(n) => emit({ ...atom, name: n })} />
          <select aria-label="Il confronto" value={atom.cmp} onChange={(e) => emit({ ...atom, cmp: e.target.value as CountCmp })}>
            {(Object.keys(CMP_LABELS) as CountCmp[]).map((c) => (
              <option key={c} value={c}>
                {CMP_LABELS[c]}
              </option>
            ))}
          </select>
          {/* operando_confronto: niente estrazione casuale nei confronti */}
          <OperandoInput value={atom.value} menu={menu} allowRand={false} etichetta="Il valore di confronto" onChange={(v) => emit({ ...atom, value: v })} />
        </>
      )}

      {atom.op === 'varEq' && (
        <>
          <SelectVariabile etichetta="Il primo stato" valore={atom.name} nomi={stati} menu={menu} onScegli={(n) => emit({ ...atom, name: n })} />
          <span className="cons-arrow">è come</span>
          <SelectVariabile etichetta="Il secondo stato" valore={atom.other} nomi={stati} menu={menu} onScegli={(n) => emit({ ...atom, other: n })} />
        </>
      )}

      {atom.op === 'chance' && (
        <>
          <span className="cons-arrow">càpita</span>
          <input
            type="number"
            min={1}
            aria-label="Quante volte"
            style={{ width: 56 }}
            value={atom.num}
            onChange={(e) => emit({ ...atom, num: Number(e.target.value) || 1 })}
          />
          <span className="cons-arrow">su</span>
          <input
            type="number"
            min={1}
            aria-label="Su quante"
            style={{ width: 56 }}
            value={atom.den}
            onChange={(e) => emit({ ...atom, den: Number(e.target.value) || 1 })}
          />
        </>
      )}

      {atom.op === 'objIn' && (
        <>
          <SelectOggetto
            etichetta="Quale cosa o personaggio"
            valore={atom.id}
            nomeAttuale={atom.name}
            oggetti={menu.objects}
            onScegli={(o) => emit({ ...atom, id: o.id, name: o.name })}
          />
          <span className="cons-arrow">è</span>
          <SelectLuogo atom={atom} menu={menu} onChange={emit} />
        </>
      )}

      {atom.op === 'npcHas' && (
        <>
          <SelectOggetto
            etichetta="Quale personaggio"
            valore={atom.npc}
            nomeAttuale={atom.npcName}
            oggetti={personaggi(menu)}
            onScegli={(o) => emit({ ...atom, npc: o.id, npcName: o.name })}
          />
          <span className="cons-arrow">ha</span>
          <SelectOggetto
            etichetta="Quale oggetto"
            valore={atom.id}
            nomeAttuale={atom.name}
            oggetti={menu.objects.filter((o) => o.id !== atom.npc)}
            onScegli={(o) => emit({ ...atom, id: o.id, name: o.name })}
          />
        </>
      )}

      {atom.op === 'stock' && (
        <>
          <span className="cons-arrow">il giocatore ha</span>
          <select
            aria-label="Quante"
            value={atom.cmp === '==' && atom.value === 0 ? 'zero' : atom.cmp}
            onChange={(e) => {
              const v = e.target.value
              if (v === 'zero') emit({ ...atom, cmp: '==', value: 0 })
              else emit({ ...atom, cmp: v as Cond<'stock'>['cmp'], value: atom.value === 0 ? 1 : atom.value })
            }}
          >
            <option value=">=">almeno</option>
            <option value="==">esattamente</option>
            <option value=">">più di</option>
            <option value="<">meno di</option>
            <option value="zero">nessuna (sono finite)</option>
          </select>
          {!(atom.cmp === '==' && atom.value === 0) && (
            <input
              type="number"
              min={0}
              aria-label="Il numero di copie"
              style={{ width: 64 }}
              value={atom.value}
              onChange={(e) => emit({ ...atom, value: Math.max(0, Number(e.target.value) || 0) })}
            />
          )}
          <select
            aria-label="Di che cosa"
            value={atom.id}
            onChange={(e) => {
              const c = contabili(menu).find((x) => x.id === e.target.value)
              if (c) emit({ ...atom, id: c.id, name: c.plural as string })
            }}
          >
            {!contabili(menu).some((c) => c.id === atom.id) && <option value={atom.id}>{atom.name}</option>}
            {contabili(menu).map((c) => (
              <option key={c.id} value={c.id}>
                {c.plural}
              </option>
            ))}
          </select>
        </>
      )}

      {atom.op === 'relation' && <RigaRelazione valore={atom} menu={menu} conQuantificatori onChange={(r) => emit(r)} />}

      {togli}
    </div>
  )
}

// Editor di una singola conseguenza (riga). I campi cambiano col tipo.
export function ConsRow({
  c,
  menu,
  onChange: onChangeGrezzo,
  onRemove
}: {
  c: RuleConsequence
  menu: LogicMenu
  onChange: (c: RuleConsequence) => void
  onRemove: () => void
}): JSX.Element {
  const onChange = (nuova: RuleConsequence): void => onChangeGrezzo(pulita(nuova))
  const conosciuta = c.op !== 'unknown' && c.op in CONS_LABEL
  return (
    <div className={'cons-row' + (conosciuta ? '' : ' cons-row-testo')}>
      {!conosciuta && (
        <span className="cons-testo" title="Questa conseguenza si cambia nel testo: qui resta com’è scritta">
          {conseqText(c)}
        </span>
      )}

      {c.op === 'prop' && (
        <>
          <SelectOggetto etichetta="Quale oggetto" valore={c.id} nomeAttuale={c.name} oggetti={menu.objects} onScegli={(o) => onChange({ op: 'prop', id: o.id, name: o.name, prop: c.prop })} />
          <span className="cons-arrow">diventa</span>
          <input
            type="text"
            aria-label="La proprietà"
            placeholder="proprietà (es. accesa)"
            value={c.prop}
            aria-invalid={c.prop.trim() === ''}
            onChange={(e) => onChange({ ...c, prop: e.target.value })}
          />
        </>
      )}

      {c.op === 'unprop' && (
        <>
          <SelectOggetto etichetta="Quale oggetto" valore={c.id} nomeAttuale={c.name} oggetti={menu.objects} onScegli={(o) => onChange({ op: 'unprop', id: o.id, name: o.name, prop: c.prop })} />
          <span className="cons-arrow">non è più</span>
          <input
            type="text"
            aria-label="La proprietà da togliere"
            placeholder="proprietà (es. bagnata)"
            value={c.prop}
            aria-invalid={c.prop.trim() === ''}
            onChange={(e) => onChange({ ...c, prop: e.target.value })}
          />
        </>
      )}

      {c.op === 'var' && (
        <>
          <SelectVariabile etichetta="Quale stato" valore={c.name} nomi={menu.states} menu={menu} onScegli={(n) => onChange({ ...c, name: n })} />
          <span className="cons-arrow">diventa</span>
          <ValoreStato nome={c.name} valore={c.value} menu={menu} onChange={(v) => onChange({ ...c, value: v })} />
        </>
      )}

      {c.op === 'count' && (
        <>
          <select aria-label="Che cosa fare al contatore" value={c.mode} onChange={(e) => onChange({ ...c, mode: e.target.value as CountMode })}>
            {!MODI_CONTATORE.some((m) => m.modo === c.mode) && <option value={c.mode}>{c.mode}</option>}
            {MODI_CONTATORE.map((m) => (
              <option key={m.modo} value={m.modo}>
                {m.etichetta}
              </option>
            ))}
          </select>
          <SelectVariabile etichetta="Quale contatore" valore={c.name} nomi={menu.counters} menu={menu} onScegli={(n) => onChange({ ...c, name: n })} />
          {(MODI_CONTATORE.find((m) => m.modo === c.mode)?.prima ?? '') !== '' && (
            <span className="cons-arrow">{MODI_CONTATORE.find((m) => m.modo === c.mode)?.prima}</span>
          )}
          <OperandoInput value={c.value} menu={menu} allowRand={true} onChange={(v) => onChange({ ...c, value: v })} />
        </>
      )}

      {c.op === 'limit' && (
        <>
          <SelectVariabile etichetta="Quale contatore" valore={c.name} nomi={menu.counters} menu={menu} onScegli={(n) => onChange({ ...c, name: n })} />
          <span className="cons-arrow">resta fra</span>
          <OperandoInput value={c.min} menu={menu} allowRand={false} etichetta="Il minimo" onChange={(v) => onChange({ ...c, min: v })} />
          <span className="cons-arrow">e</span>
          <OperandoInput value={c.max} menu={menu} allowRand={false} etichetta="Il massimo" onChange={(v) => onChange({ ...c, max: v })} />
        </>
      )}

      {c.op === 'varCopy' && (
        <>
          <SelectVariabile etichetta="Lo stato che cambia" valore={c.name} nomi={menu.states} menu={menu} onScegli={(n) => onChange({ ...c, name: n })} />
          <span className="cons-arrow">diventa come</span>
          <SelectVariabile etichetta="Lo stato da copiare" valore={c.from} nomi={statiLeggibili(menu)} menu={menu} onScegli={(n) => onChange({ ...c, from: n })} />
        </>
      )}

      {c.op === 'pick' && (
        <>
          <SelectVariabile etichetta="Quale stato" valore={c.name} nomi={menu.states} menu={menu} onScegli={(n) => onChange({ ...c, name: n })} />
          <span className="cons-arrow">diventa uno fra</span>
          <PickValuesInput values={c.values} onChange={(vals) => onChange({ ...c, values: vals })} />
        </>
      )}

      {c.op === 'dark' && (
        <>
          <SelectStanza etichetta="Quale stanza" valore={c.room} nomeAttuale={c.name} menu={menu} onScegli={(r) => onChange({ op: 'dark', room: r.id, name: r.name, dark: c.dark })} />
          <div className="objed-seg" role="radiogroup" aria-label="Buia o illuminata">
            <button role="radio" aria-checked={c.dark} className={c.dark ? 'on' : ''} onClick={() => onChange({ ...c, dark: true })}>
              diventa buia
            </button>
            <button role="radio" aria-checked={!c.dark} className={!c.dark ? 'on' : ''} onClick={() => onChange({ ...c, dark: false })}>
              si illumina
            </button>
          </div>
        </>
      )}

      {c.op === 'link' && (
        <>
          <SelectStanza etichetta="Da quale stanza" valore={c.room} nomeAttuale={c.name} menu={menu} onScegli={(r) => onChange({ ...c, room: r.id, name: r.name })} />
          <span className="cons-arrow">collega</span>
          <SelectDirezione valore={c.direction} menu={menu} onScegli={(d) => onChange({ ...c, direction: d })} />
          <span className="cons-arrow">a</span>
          <SelectStanza etichetta="Verso quale stanza" valore={c.dest} nomeAttuale={c.destName} menu={menu} onScegli={(r) => onChange({ ...c, dest: r.id, destName: r.name })} />
        </>
      )}

      {c.op === 'unlink' && (
        <>
          <SelectStanza etichetta="Quale stanza" valore={c.room} nomeAttuale={c.name} menu={menu} onScegli={(r) => onChange({ ...c, room: r.id, name: r.name })} />
          <span className="cons-arrow">non collega più</span>
          <SelectDirezione valore={c.direction} menu={menu} onScegli={(d) => onChange({ ...c, direction: d })} />
        </>
      )}

      {c.op === 'movePNG' && (
        <>
          <SelectOggetto etichetta="Quale personaggio" valore={c.png} nomeAttuale={c.name} oggetti={menu.objects} onScegli={(o) => onChange({ ...c, png: o.id, name: o.name })} />
          <div className="objed-seg" role="radiogroup" aria-label="Dove va">
            <button
              role="radio"
              aria-checked={!c.adjacent}
              className={!c.adjacent ? 'on' : ''}
              onClick={() => {
                const r = menu.rooms[0]
                // Già «va in…»: niente da cambiare (prima ripartiva dalla prima stanza).
                if (c.adjacent && r) onChange({ op: 'movePNG', png: c.png, name: c.name, adjacent: false, dest: r.id, destName: r.name })
              }}
            >
              va in…
            </button>
            <button
              role="radio"
              aria-checked={c.adjacent}
              className={c.adjacent ? 'on' : ''}
              onClick={() => onChange({ op: 'movePNG', png: c.png, name: c.name, adjacent: true, dest: null, destName: null })}
            >
              cambia stanza (a caso)
            </button>
          </div>
          {!c.adjacent && (
            <SelectStanza
              etichetta="In quale stanza"
              valore={c.dest ?? ''}
              nomeAttuale={c.destName ?? ''}
              menu={menu}
              // Senza preposizione: la sceglie il motore, nello stile dell'autore.
              onScegli={(r) => onChange({ op: 'movePNG', png: c.png, name: c.name, adjacent: false, dest: r.id, destName: r.name })}
            />
          )}
        </>
      )}

      {c.op === 'give' && (
        <>
          <SelectOggetto etichetta="Quale personaggio" valore={c.npc} nomeAttuale={c.npcName} oggetti={personaggi(menu)} onScegli={(o) => onChange({ ...c, npc: o.id, npcName: o.name })} />
          <span className="cons-arrow">riceve</span>
          <SelectOggetto
            etichetta="Quale oggetto"
            valore={c.id}
            nomeAttuale={c.name}
            oggetti={menu.objects.filter((o) => o.id !== c.npc)}
            onScegli={(o) => onChange({ ...c, id: o.id, name: o.name })}
          />
        </>
      )}

      {c.op === 'relation' && (
        <>
          <div className="objed-seg" role="radiogroup" aria-label="Crea o togli il legame">
            <button role="radio" aria-checked={!c.remove} className={!c.remove ? 'on' : ''} onClick={() => onChange(relazioneCon(menu, c, { remove: false }))}>
              da ora
            </button>
            <button role="radio" aria-checked={!!c.remove} className={c.remove ? 'on' : ''} onClick={() => onChange(relazioneCon(menu, c, { remove: true }))}>
              non più
            </button>
          </div>
          <RigaRelazione valore={c} menu={menu} conQuantificatori={false} onChange={onChange} />
        </>
      )}

      {c.op === 'move' && (
        <>
          <SelectOggetto
            etichetta="Quale oggetto"
            valore={c.id}
            nomeAttuale={c.name}
            oggetti={menu.objects}
            onScegli={(o) => {
              const m = buildMove(o.id, destSelOf(c, menu), menu)
              if (m) onChange(m)
            }}
          />
          <span className="cons-arrow">va</span>
          <select
            aria-label="Dove va l’oggetto"
            value={destSelOf(c, menu)}
            onChange={(e) => {
              const m = buildMove(c.id, e.target.value, menu)
              if (m) onChange(m)
            }}
          >
            {destSelOf(c, menu) === '' && <option value="">{c.destName}</option>}
            <optgroup label="Speciali">
              <option value="sp:nulla">nel nulla (sparisce)</option>
              <option value="sp:inventario">in inventario</option>
            </optgroup>
            {menu.rooms.length > 0 && (
              <optgroup label="Stanze">
                {menu.rooms.map((r) => (
                  <option key={r.id} value={'r:' + r.id}>
                    {r.name}
                  </option>
                ))}
              </optgroup>
            )}
            {menu.objects.filter((o) => o.kind === 'contenitore' && o.id !== c.id).length > 0 && (
              <optgroup label="Dentro un contenitore">
                {menu.objects
                  .filter((o) => o.kind === 'contenitore' && o.id !== c.id)
                  .map((o) => (
                    <option key={o.id} value={'o:' + o.id}>
                      {o.name}
                    </option>
                  ))}
              </optgroup>
            )}
            {menu.objects.filter((o) => o.kind === 'supporto' && o.id !== c.id).length > 0 && (
              <optgroup label="Sopra un supporto">
                {menu.objects
                  .filter((o) => o.kind === 'supporto' && o.id !== c.id)
                  .map((o) => (
                    <option key={o.id} value={'o:' + o.id}>
                      {o.name}
                    </option>
                  ))}
              </optgroup>
            )}
          </select>
        </>
      )}

      {c.op === 'teleport' && (
        <>
          <select
            aria-label="Come si sposta il giocatore"
            value={c.mode ?? ''}
            onChange={(e) => onChange({ ...c, mode: (e.target.value || null) as Cons<'teleport'>['mode'] })}
            title="«va in» mostra sempre la stanza d’arrivo; «si ritrova in» non la mostra mai"
          >
            <option value="">{TELETRASPORTO['']}</option>
            <option value="mostra">{TELETRASPORTO.mostra} (mostra la stanza)</option>
            <option value="tace">{TELETRASPORTO.tace} (senza mostrarla)</option>
          </select>
          <SelectStanza etichetta="Quale stanza" valore={c.room} nomeAttuale={c.name} menu={menu} onScegli={(r) => onChange({ ...c, room: r.id, name: r.name })} />
        </>
      )}

      {c.op === 'signal' && (
        <>
          <span className="cons-arrow" title="Un segnale per chi ospita la storia (un suono, un effetto): il giocatore non legge niente">
            segnala
          </span>
          <input
            type="text"
            aria-label="Il nome del segnale"
            placeholder="il nome del segnale (es. gemito)"
            value={c.name}
            aria-invalid={c.name.trim() === ''}
            onChange={(e) => onChange({ op: 'signal', name: e.target.value })}
          />
        </>
      )}

      {c.op === 'callProc' && (
        // [1.6.0 / C1] «esegui <procedura>»: scegli una procedura dichiarata. Se la
        // procedura corrente non è (più) nel menu, la mostro comunque per non perderla.
        <>
          <span className="cons-arrow">esegui</span>
          <select aria-label="Quale procedura" value={c.name} onChange={(e) => onChange({ op: 'callProc', name: e.target.value })}>
            {!(menu.procedures ?? []).includes(c.name) && <option value={c.name}>{c.name}</option>}
            {(menu.procedures ?? []).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </>
      )}

      {c.op === 'end' && (
        <>
          <select
            aria-label="Come finisce la partita"
            value={c.outcome}
            onChange={(e) => onChange({ op: 'end', outcome: e.target.value as Cons<'end'>['outcome'], message: c.message ?? null })}
          >
            <option value="vinci">vinci</option>
            <option value="perdi">perdi</option>
            <option value="termina">termina</option>
          </select>
          <input
            type="text"
            aria-label="Il testo dell’esito"
            placeholder="testo d’esito (se vuoi)"
            value={c.message ?? ''}
            onChange={(e) => onChange({ op: 'end', outcome: c.outcome, message: e.target.value || null })}
          />
        </>
      )}

      <button className="cons-del" title="Togli" aria-label="Togli questa conseguenza" onClick={onRemove}>
        <IconaChiudi size={14} />
      </button>
    </div>
  )
}

/** L'elenco delle conseguenze di un ramo, con «+ conseguenza». */
export function Conseguenze({
  cons,
  menu,
  onChange,
  vuoto,
  children
}: {
  cons: RuleConsequence[]
  menu: LogicMenu
  onChange: (c: RuleConsequence[]) => void
  /** Che cosa dire quando non ce ne sono. */
  vuoto?: string
  children?: React.ReactNode
}): JSX.Element {
  return (
    <>
      {cons.length === 0 && <span className="nota-riquadro">{vuoto ?? 'nessuna conseguenza'}</span>}
      {cons.map((c, i) => (
        <ConsRow key={i} c={c} menu={menu} onChange={(nc) => onChange(cons.map((x, j) => (j === i ? nc : x)))} onRemove={() => onChange(cons.filter((_, j) => j !== i))} />
      ))}
      <AggiungiConseguenza menu={menu} onAggiungi={(c) => onChange([...cons, c])}>
        {children}
      </AggiungiConseguenza>
    </>
  )
}

/** Il riquadro «Solo se…» di un modulo: nessuna condizione, oppure il costruttore. */
export function Condizione({
  condition,
  menu,
  onChange
}: {
  condition: RuleCondition | null
  menu: LogicMenu
  onChange: (c: RuleCondition | null) => void
}): JSX.Element {
  if (condition === null) {
    const a = defaultAtom(menu)
    return (
      <button className="btn btn-quieto btn-piccolo" onClick={() => a && onChange({ op: 'and', terms: [a] })} disabled={!a}>
        + aggiungi una condizione
      </button>
    )
  }
  return <CondGroup node={comeGruppo(condition)} menu={menu} onChange={onChange} onRemove={() => onChange(null)} isRoot />
}
