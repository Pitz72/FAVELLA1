import { useId, useState } from 'react'
import { useInVolo } from '../utils/invio'
import { useStudio } from '../store'
import type {
  Rule,
  GameEvent,
  Demon,
  DemonMode,
  Arrival,
  RuleCondition,
  RuleConsequence,
  RulePhase,
  RulesMenu,
  RuleTarget,
  SerializeRuleTarget,
  OutlineSpan
} from '../../../shared/protocol'
import { Condizione, Conseguenze, arricchisciCons, comeGruppo, semplifica, condizioneCompleta, conseguenzaCompleta, parolaSola } from './logicBuilder'
import Finestra from './Finestra'
import { IconaChiudi } from './Icone'

// Il modulo per scrivere una frase di logica: una REGOLA («Invece/Prima/Dopo di …»), un
// EVENTO a tempo («Al turno N», «Ogni N turni»), un DEMONE («Ogni turno se…», «Quando…»,
// «N turni dopo che…») o un ARRIVO («Quando il giocatore entra in…»).
//
// [Studio 1.5] Il modulo scrive ogni parte della frase. Fino a Studio 1.4 ne conservava
// alcune «com'erano nel testo» senza poterle cambiare (i verbi in più, «per la prima
// volta», «e poi dire», «e basta»), non sapeva scrivere una frase senza «dire», e ne
// riscriveva male due: un bersaglio «qualcosa … in qualcosa di aperto» perdeva la seconda
// metà, e un timer «3 turni dopo che…» diventava «0 turni dopo che…».

// Verbi con un EFFETTO di default che «Invece di» sopprime: prendi (→ inventario),
// lascia (→ stanza), metti (→ contenitore/supporto), apri. Una regola su questi verbi
// SOSTITUISCE l'azione normale → se l'autore vuole anche l'effetto, deve ricrearlo in
// una conseguenza. Mostriamo un avviso inline (tranello classico dell'IF). Forme
// canoniche + sinonimi da VERBI_VALIDI.
const VERBI_CON_EFFETTO = new Set([
  'prendi', 'prendere', 'afferra', 'afferrare', 'raccogli', 'raccogliere',
  'lascia', 'lasciare', 'molla', 'mollare', 'posa', 'posare', 'butta', 'buttare',
  'appoggia', 'appoggiare',
  'metti', 'mettere', 'poni', 'porre', 'infila', 'infilare', 'inserisci', 'inserire',
  'apri', 'aprire'
])

// Le preposizioni offerte per il secondo oggetto («usa la chiave SU la porta»). Una
// regola già scritta con un'altra (anche articolata: «sulla», «nel») la conserva.
const PREPOSIZIONI = ['con', 'su', 'in', 'a', 'contro', 'da', 'sopra', 'sotto', 'dentro', 'dietro', 'verso']

type Tipo = 'rule' | 'event' | 'demon' | 'arrival'

// --- Il bersaglio di una regola ---------------------------------------------------
// Niente (regola globale), un oggetto, una direzione, oppure una CATEGORIA: «qualcosa»
// (qualunque oggetto) o «qualcosa di pesante» (gli oggetti con quella proprietà). Dopo un
// oggetto o una categoria può venire una preposizione e un secondo bersaglio.
interface Bersaglio {
  tipo: 'nessuno' | 'oggetto' | 'direzione' | 'categoria'
  /** L'id dell'oggetto, o la direzione. */
  id: string
  /** Con 'categoria': la proprietà («pesante»), vuota per «qualcosa» e basta. */
  categoria: string
  prep: string
  secTipo: 'oggetto' | 'categoria'
  secId: string
  secCategoria: string
}

const NESSUN_BERSAGLIO: Bersaglio = { tipo: 'nessuno', id: '', categoria: '', prep: '', secTipo: 'oggetto', secId: '', secCategoria: '' }

function bersaglioDi(t: RuleTarget | null | undefined): Bersaglio {
  if (!t) return NESSUN_BERSAGLIO
  if (t.kind === 'direction') return { ...NESSUN_BERSAGLIO, tipo: 'direzione', id: t.name }
  const primoCategoria = t.kind === 'category' && t.category !== null && t.category !== undefined
  const secondoCategoria = t.kind === 'category' && t.secondaryCategory !== null && t.secondaryCategory !== undefined
  return {
    tipo: primoCategoria ? 'categoria' : 'oggetto',
    id: primoCategoria ? '' : (t.id ?? ''),
    categoria: primoCategoria ? (t.category ?? '') : '',
    prep: t.prep ?? '',
    secTipo: secondoCategoria ? 'categoria' : 'oggetto',
    secId: secondoCategoria ? '' : (t.secondaryId ?? ''),
    secCategoria: secondoCategoria ? (t.secondaryCategory ?? '') : ''
  }
}

const nomeCategoria = (parola: string): string => 'qualcosa' + (parola.trim() ? ' di ' + parola.trim() : '')

/** Il bersaglio da scrivere; `originale` dà i nomi quando un oggetto non è più nel menu. */
function bersaglioDaScrivere(b: Bersaglio, menu: RulesMenu, originale: RuleTarget | null | undefined): SerializeRuleTarget | null {
  if (b.tipo === 'nessuno') return null
  if (b.tipo === 'direzione') return b.id ? { kind: 'direction', name: b.id, prep: null, secondaryName: null } : null
  const primo =
    b.tipo === 'categoria'
      ? nomeCategoria(b.categoria)
      : (menu.objects.find((o) => o.id === b.id)?.name ?? (originale && originale.id === b.id ? originale.name : ''))
  if (!primo) return null
  let secondo: string | null = null
  if (b.prep) {
    secondo =
      b.secTipo === 'categoria'
        ? nomeCategoria(b.secCategoria)
        : (menu.objects.find((o) => o.id === b.secId)?.name ??
          (originale && originale.secondaryId === b.secId ? originale.secondaryName : null))
  }
  const conCategoria = b.tipo === 'categoria' || (!!secondo && b.secTipo === 'categoria')
  return { kind: conCategoria ? 'category' : 'object', name: primo, prep: secondo ? b.prep : null, secondaryName: secondo }
}

// --- Un ramo: che cosa dire, che cosa fare, e le due code ---------------------------
interface RamoStato {
  response: string
  cons: RuleConsequence[]
  thenSay: string
  stops: boolean
}

const ramoVuoto = (): RamoStato => ({ response: '', cons: [], thenSay: '', stops: false })

/** Un ramo si può scrivere se dice qualcosa o fa qualcosa, e non ha campi a metà. */
function ramoValido(r: RamoStato): boolean {
  return (r.response.trim().length > 0 || r.cons.length > 0) && r.cons.every(conseguenzaCompleta)
}

function Ramo({
  ramo,
  onChange,
  menu,
  conBasta,
  etichettaTesto,
  esempio
}: {
  ramo: RamoStato
  onChange: (r: RamoStato) => void
  menu: RulesMenu
  /** «e basta» vale solo nelle regole «Prima di». */
  conBasta: boolean
  etichettaTesto: string
  esempio: string
}): JSX.Element {
  const idTesto = useId()
  const idPoi = useId()
  const [conPoi, setConPoi] = useState(ramo.thenSay !== '')
  const silenzio = ramo.response.trim() === ''
  return (
    <>
      <div className="objed-field">
        <label htmlFor={idTesto}>{etichettaTesto}</label>
        <textarea id={idTesto} rows={2} placeholder={esempio} value={ramo.response} onChange={(e) => onChange({ ...ramo, response: e.target.value })} />
        {silenzio && (
          <p className="aiuto">
            Senza un testo succede in silenzio: allora serve almeno una conseguenza.
          </p>
        )}
      </div>

      <div className="objed-field">
        <span className="etichetta-gruppo" id={idTesto + '-cons'}>
          Fai questo… (conseguenze)
        </span>
        <div role="group" aria-labelledby={idTesto + '-cons'}>
          <Conseguenze cons={ramo.cons} menu={menu} onChange={(cons) => onChange({ ...ramo, cons })} />
        </div>
      </div>

      {conPoi ? (
        <div className="objed-field">
          <label htmlFor={idPoi}>E poi di’… (dopo le conseguenze: legge i valori nuovi)</label>
          <div className="campo-con-azione">
            <textarea id={idPoi} rows={2} placeholder="es. Ora hai [punti] punti." value={ramo.thenSay} onChange={(e) => onChange({ ...ramo, thenSay: e.target.value })} />
            <button
              className="btn-icona"
              title="Togli «e poi di’»"
              aria-label="Togli «e poi di’»"
              onClick={() => {
                setConPoi(false)
                onChange({ ...ramo, thenSay: '' })
              }}
            >
              <IconaChiudi size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="objed-field">
          <button className="btn btn-quieto btn-piccolo" onClick={() => setConPoi(true)} title="Un secondo testo, detto dopo le conseguenze">
            + aggiungi «e poi di’…»
          </button>
        </div>
      )}

      {conBasta && (
        <label className="spunta" title="«e basta»: la regola ferma l’azione, dopo di lei non succede altro">
          <input type="checkbox" checked={ramo.stops} onChange={(e) => onChange({ ...ramo, stops: e.target.checked })} />
          <span>E basta: ferma l’azione (non prosegue con ciò che il verbo farebbe)</span>
        </label>
      )}
    </>
  )
}

export default function RuleForm({
  menu,
  rule,
  event,
  demon,
  arrival,
  span,
  tipoIniziale,
  onDone
}: {
  menu: RulesMenu
  rule?: Rule | null
  event?: GameEvent | null
  demon?: Demon | null
  arrival?: Arrival | null
  span?: OutlineSpan | null
  /** In creazione: da che tipo partire. */
  tipoIniziale?: Tipo
  onDone: () => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const inModifica = !!rule || !!event || !!demon || !!arrival
  // In modifica il tipo è fisso: è quello della frase.
  const [kind, setKind] = useState<Tipo>(demon ? 'demon' : event ? 'event' : arrival ? 'arrival' : rule ? 'rule' : (tipoIniziale ?? 'rule'))
  const origine = rule ?? event ?? demon ?? arrival ?? null

  // --- Regola: verbi, bersaglio, fase ---
  const tuoi = menu.authorVerbs ?? []
  // [1.2.1] Nel menu solo i verbi veri: «?» (che vuol dire «aiuto») finiva primo e una
  // regola nuova partiva da lì.
  const delMotore = menu.verbs.filter((v) => /^\p{L}/u.test(v) && !tuoi.includes(v))
  const [verb, setVerb] = useState(rule?.verb ?? (delMotore.includes('esamina') ? 'esamina' : (delMotore[0] ?? tuoi[0] ?? '')))
  const [altri, setAltri] = useState<string[]>((rule?.verbs ?? []).filter((v) => v !== rule?.verb))
  const [bersaglio, setBersaglio] = useState<Bersaglio>(bersaglioDi(rule?.target))
  const [phase, setPhase] = useState<RulePhase>(rule?.phase ?? 'invece')

  // --- Evento ---
  // 'al' = al turno N (una volta), 'ogni' = ogni N turni (ripetuto).
  const [evMode, setEvMode] = useState<'al' | 'ogni'>(event?.mode ?? 'ogni')
  const [evN, setEvN] = useState<number>(event?.n ?? 1)

  // --- Demone ---
  const [demonMode, setDemonMode] = useState<DemonMode>(demon?.mode ?? 'quando')
  const [ritardo, setRitardo] = useState<number>(demon?.n ?? 3)

  // --- Arrivo ---
  const [stanza, setStanza] = useState<string>(arrival?.room ?? menu.rooms[0]?.id ?? '')

  // --- Comuni ---
  const [primaVolta, setPrimaVolta] = useState<boolean>(!!(rule?.firstTime ?? demon?.firstTime ?? arrival?.firstTime))
  const condIniziale = rule?.condition ?? demon?.condition ?? arrival?.condition ?? null
  const [condition, setCondition] = useState<RuleCondition | null>(condIniziale ? comeGruppo(condIniziale) : null)
  const [ramo, setRamo] = useState<RamoStato>({
    response: origine?.response ?? '',
    cons: arricchisciCons(origine?.consequences ?? [], menu),
    thenSay: origine?.thenSay ?? '',
    stops: !!rule?.stops
  })
  // [motore 1.3] Il ramo «altrimenti» di una regola con una condizione (o «per la prima volta»).
  const [altr, setAltr] = useState<RamoStato | null>(
    rule?.otherwise
      ? {
          response: rule.otherwise.response,
          cons: arricchisciCons(rule.otherwise.consequences, menu),
          thenSay: rule.otherwise.thenSay ?? '',
          stops: !!rule.otherwise.stops
        }
      : null
  )

  // Il ramo si mostra anche quando c'è già (una regola può avere «altrimenti» anche senza
  // condizione: compila, e prima il modulo lo nascondeva e al salvataggio lo perdeva).
  const conAltrimenti = kind === 'rule' && (condition !== null || primaVolta || !!rule?.otherwise)
  const altrAttivo = conAltrimenti ? altr : null
  // Un evento non ha condizione: quella lasciata a metà prima di cambiare tipo non conta.
  const condOk = kind === 'event' || condizioneCompleta(condition)

  // La categoria («qualcosa di pesante») è una parola sola, o niente.
  const catOk = (c: string): boolean => !c.trim() || parolaSola(c)
  const categoriaOk =
    (bersaglio.tipo !== 'categoria' || catOk(bersaglio.categoria)) &&
    (bersaglio.secTipo !== 'categoria' || !bersaglio.prep || catOk(bersaglio.secCategoria))
  const valido =
    ramoValido(ramo) &&
    condOk &&
    categoriaOk &&
    (kind === 'event'
      ? Number.isInteger(evN) && evN >= 1
      : kind === 'demon'
        ? condition !== null && (demonMode !== 'dopo' || (Number.isInteger(ritardo) && ritardo >= 0))
        : kind === 'arrival'
          ? stanza !== ''
          : verb.trim().length > 0 && (!altrAttivo || ramoValido(altrAttivo)) && (bersaglio.tipo !== 'direzione' || bersaglio.id !== ''))

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido) return
    const coda = (r: RamoStato, basta: boolean): { response: string; consequences: RuleConsequence[]; thenSay: string | null; stops: boolean } => ({
      response: r.response.trim(),
      consequences: r.cons,
      thenSay: r.thenSay.trim() ? r.thenSay.trim() : null,
      stops: basta && r.stops
    })
    // «adesso» davanti alla prima conseguenza, se l'autore l'aveva scritto (facoltativo).
    let ok = false
    const principale = { ...coda(ramo, kind === 'rule' && phase === 'prima'), lead: origine?.lead ?? null }
    if (kind === 'event') {
      ok = await applyStatement(
        { op: 'event', mode: evMode, n: evN, response: principale.response, consequences: principale.consequences, thenSay: principale.thenSay, lead: principale.lead },
        span ?? undefined
      )
    } else if (kind === 'demon') {
      ok = await applyStatement(
        {
          op: 'demon',
          mode: demonMode,
          n: demonMode === 'dopo' ? ritardo : undefined,
          condition: semplifica(condition),
          response: principale.response,
          consequences: principale.consequences,
          // «per la prima volta» vale solo con «quando …».
          firstTime: demonMode === 'quando' && primaVolta,
          thenSay: principale.thenSay,
          // «Quando X:» scritto senza «diventa vera» resta così.
          plain: demonMode === 'quando' && !!demon?.plain,
          lead: principale.lead
        },
        span ?? undefined
      )
    } else if (kind === 'arrival') {
      const r = menu.rooms.find((x) => x.id === stanza)
      ok = await applyStatement(
        {
          op: 'arrival',
          name: r?.name ?? arrival?.name ?? stanza,
          firstTime: primaVolta,
          condition: semplifica(condition),
          response: principale.response,
          consequences: principale.consequences,
          thenSay: principale.thenSay,
          lead: principale.lead
        },
        span ?? undefined
      )
    } else {
      const v = verb.trim()
      const tutti = [v, ...altri.filter((x) => x !== v)]
      ok = await applyStatement(
        {
          op: 'rule',
          phase,
          verb: v,
          verbs: tutti.length > 1 ? tutti : undefined,
          firstTime: primaVolta,
          target: bersaglioDaScrivere(bersaglio, menu, rule?.target),
          condition: semplifica(condition),
          ...principale,
          otherwise: altrAttivo ? { ...coda(altrAttivo, phase === 'prima'), lead: rule?.otherwise?.lead ?? null } : null
        },
        span ?? undefined
      )
    }
    // Il modulo si chiude solo se la frase è stata scritta: altrimenti resta aperto, con
    // l'errore dentro la finestra.
    if (ok) onDone()
  }

  const NOMI: Record<Tipo, { art: string; nome: string }> = {
    rule: { art: 'la', nome: 'regola' },
    event: { art: 'l’', nome: 'evento' },
    demon: { art: 'il', nome: 'demone' },
    arrival: { art: 'l’', nome: 'arrivo' }
  }
  const nomeTipo = NOMI[kind].art + (NOMI[kind].art.endsWith('’') ? '' : ' ') + NOMI[kind].nome
  const verboAttuale = verb.trim()
  const aggiungibili = [...tuoi, ...delMotore].filter((v) => v !== verboAttuale && !altri.includes(v))
  const prepOfferte = bersaglio.prep && !PREPOSIZIONI.includes(bersaglio.prep) ? [bersaglio.prep, ...PREPOSIZIONI] : PREPOSIZIONI

  return (
    <Finestra
      titolo={inModifica ? `Modifica ${nomeTipo}` : 'Una regola nuova'}
      sottotitolo={
        kind === 'event'
          ? 'Un evento succede col passare del tempo: a un certo turno, o ogni tanti turni.'
          : kind === 'demon'
            ? 'Un demone sorveglia una condizione e scatta da solo, senza che il giocatore faccia niente.'
            : kind === 'arrival'
              ? 'Un arrivo scatta quando il giocatore entra in una stanza, prima che la veda descritta.'
              : 'Una regola risponde a ciò che fa il giocatore.'
      }
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {(inModifica ? 'Scrivi ' : 'Crea ') + nomeTipo}
          </button>
        </>
      }
    >
      <div className="modulo">
        {!inModifica && (
          <div className="objed-field">
            <span className="etichetta-gruppo" id="rf-tipo">
              Che cosa scrivi
            </span>
            <div className="objed-seg" role="radiogroup" aria-labelledby="rf-tipo">
              <button role="radio" aria-checked={kind === 'rule'} className={kind === 'rule' ? 'on' : ''} onClick={() => setKind('rule')}>
                Regola (il giocatore fa qualcosa)
              </button>
              <button role="radio" aria-checked={kind === 'arrival'} className={kind === 'arrival' ? 'on' : ''} onClick={() => setKind('arrival')}>
                Arrivo (entra in una stanza)
              </button>
              <button role="radio" aria-checked={kind === 'event'} className={kind === 'event' ? 'on' : ''} onClick={() => setKind('event')}>
                Evento (a tempo)
              </button>
              <button role="radio" aria-checked={kind === 'demon'} className={kind === 'demon' ? 'on' : ''} onClick={() => setKind('demon')}>
                Demone (sorveglia una condizione)
              </button>
            </div>
          </div>
        )}

        {kind === 'demon' && (
          <div className="objed-field">
            <span className="etichetta-gruppo" id="rf-demone">
              Quando scatta
            </span>
            <div className="objed-seg" role="radiogroup" aria-labelledby="rf-demone">
              <button role="radio" aria-checked={demonMode === 'quando'} className={demonMode === 'quando' ? 'on' : ''} onClick={() => setDemonMode('quando')}>
                appena la condizione diventa vera
              </button>
              <button role="radio" aria-checked={demonMode === 'ogni'} className={demonMode === 'ogni' ? 'on' : ''} onClick={() => setDemonMode('ogni')}>
                a ogni turno in cui è vera
              </button>
              <button role="radio" aria-checked={demonMode === 'dopo'} className={demonMode === 'dopo' ? 'on' : ''} onClick={() => setDemonMode('dopo')}>
                qualche turno dopo che è diventata vera
              </button>
            </div>
            {demonMode === 'quando' && <p className="aiuto">Scatta a ogni passaggio da falsa a vera: se torna falsa e poi di nuovo vera, scatta ancora.</p>}
            {demonMode === 'dopo' && (
              <div className="ruleform-when">
                <input
                  type="number"
                  min={0}
                  aria-label="Quanti turni dopo"
                  value={ritardo}
                  onChange={(e) => setRitardo(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  style={{ width: 80 }}
                />
                <span className="cons-arrow">{ritardo === 1 ? 'turno dopo' : 'turni dopo'} (un timer che parte da quel momento)</span>
              </div>
            )}
          </div>
        )}

        {kind === 'event' && (
          <div className="objed-field">
            <span className="etichetta-gruppo" id="rf-evento">
              Quando succede
            </span>
            <div className="ruleform-when" role="group" aria-labelledby="rf-evento">
              <select aria-label="Una volta o ripetuto" value={evMode} onChange={(e) => setEvMode(e.target.value as 'al' | 'ogni')}>
                <option value="al">al turno (una volta sola)</option>
                <option value="ogni">ogni N turni (ripetuto)</option>
              </select>
              <input type="number" min={1} aria-label={evMode === 'al' ? 'A quale turno' : 'Ogni quanti turni'} value={evN} onChange={(e) => setEvN(parseInt(e.target.value, 10) || 1)} style={{ width: 80 }} />
              <span className="cons-arrow">{evMode === 'al' ? 'º turno' : evN === 1 ? 'turno' : 'turni'}</span>
            </div>
          </div>
        )}

        {kind === 'arrival' && (
          <div className="objed-field">
            <label htmlFor="rf-stanza">Quando il giocatore entra in…</label>
            <select id="rf-stanza" value={stanza} onChange={(e) => setStanza(e.target.value)}>
              {!menu.rooms.some((r) => r.id === stanza) && stanza !== '' && <option value={stanza}>{arrival?.name ?? stanza}</option>}
              {menu.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {kind === 'rule' && (
          <>
            <div className="objed-field">
              <span className="etichetta-gruppo" id="rf-quando">
                Quando il giocatore…
              </span>
              <div className="ruleform-when" role="group" aria-labelledby="rf-quando">
                <select aria-label="Il comando" value={verb} onChange={(e) => setVerb(e.target.value)}>
                  {!tuoi.includes(verb) && !delMotore.includes(verb) && verb !== '' && <option value={verb}>{verb}</option>}
                  {tuoi.length > 0 && (
                    <optgroup label="I tuoi comandi">
                      {tuoi.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </optgroup>
                  )}
                  <optgroup label="I comandi del motore">
                    {delMotore.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <select
                  aria-label="Su che cosa"
                  value={bersaglio.tipo === 'nessuno' ? '' : bersaglio.tipo === 'categoria' ? 'c:' : bersaglio.tipo === 'direzione' ? 'd:' + bersaglio.id : 'o:' + bersaglio.id}
                  onChange={(e) => {
                    const v = e.target.value
                    if (v === '') setBersaglio(NESSUN_BERSAGLIO)
                    else if (v === 'c:') setBersaglio({ ...bersaglio, tipo: 'categoria', id: '' })
                    else if (v.startsWith('d:')) setBersaglio({ ...NESSUN_BERSAGLIO, tipo: 'direzione', id: v.slice(2) })
                    else setBersaglio({ ...bersaglio, tipo: 'oggetto', id: v.slice(2), categoria: '' })
                  }}
                >
                  <option value="">— da solo, senza un oggetto —</option>
                  <option value="c:">qualcosa (qualunque oggetto, o quelli con una proprietà)</option>
                  {bersaglio.tipo === 'oggetto' && !menu.objects.some((o) => o.id === bersaglio.id) && (
                    <option value={'o:' + bersaglio.id}>{rule?.target?.name ?? bersaglio.id}</option>
                  )}
                  <optgroup label="su un oggetto o un personaggio">
                    {menu.objects.map((o) => (
                      <option key={o.id} value={'o:' + o.id}>
                        {o.name}
                      </option>
                    ))}
                  </optgroup>
                  {(menu.directions.length > 0 || bersaglio.tipo === 'direzione') && (
                    <optgroup label="in una direzione (con «vai»)">
                      {bersaglio.tipo === 'direzione' && !menu.directions.includes(bersaglio.id) && <option value={'d:' + bersaglio.id}>{bersaglio.id}</option>}
                      {menu.directions.map((d) => (
                        <option key={d} value={'d:' + d}>
                          {d}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
                {bersaglio.tipo === 'categoria' && (
                  <input
                    type="text"
                    aria-label="Solo gli oggetti con questa proprietà (vuoto: tutti)"
                    aria-invalid={!catOk(bersaglio.categoria)}
                    placeholder="di… (es. pesante; vuoto = tutti)"
                    value={bersaglio.categoria}
                    onChange={(e) => setBersaglio({ ...bersaglio, categoria: e.target.value })}
                  />
                )}
              </div>

              {(bersaglio.tipo === 'oggetto' || bersaglio.tipo === 'categoria') && (
                <div className="ruleform-when" role="group" aria-label="Il secondo oggetto">
                  <select aria-label="La preposizione del secondo oggetto" value={bersaglio.prep} onChange={(e) => setBersaglio({ ...bersaglio, prep: e.target.value })}>
                    <option value="">— (un oggetto solo) —</option>
                    {prepOfferte.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                  {bersaglio.prep && (
                    <>
                      <select
                        aria-label="Il secondo oggetto"
                        value={bersaglio.secTipo === 'categoria' ? 'c:' : 'o:' + bersaglio.secId}
                        onChange={(e) => {
                          const v = e.target.value
                          if (v === 'c:') setBersaglio({ ...bersaglio, secTipo: 'categoria', secId: '' })
                          else setBersaglio({ ...bersaglio, secTipo: 'oggetto', secId: v.slice(2), secCategoria: '' })
                        }}
                      >
                        <option value="o:">— scegli —</option>
                        <option value="c:">qualcosa (qualunque oggetto, o quelli con una proprietà)</option>
                        {bersaglio.secTipo === 'oggetto' && bersaglio.secId !== '' && !menu.objects.some((o) => o.id === bersaglio.secId) && (
                          <option value={'o:' + bersaglio.secId}>{rule?.target?.secondaryName ?? bersaglio.secId}</option>
                        )}
                        {menu.objects.map((o) => (
                          <option key={o.id} value={'o:' + o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                      {bersaglio.secTipo === 'categoria' && (
                        <input
                          type="text"
                          aria-label="Il secondo: solo gli oggetti con questa proprietà (vuoto: tutti)"
                          aria-invalid={!catOk(bersaglio.secCategoria)}
                          placeholder="di… (es. aperto; vuoto = tutti)"
                          value={bersaglio.secCategoria}
                          onChange={(e) => setBersaglio({ ...bersaglio, secCategoria: e.target.value })}
                        />
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="ruleform-when" role="group" aria-label="Altri comandi per la stessa regola">
                <span className="cons-arrow">Vale anche per</span>
                {altri.length === 0 && <span className="nota-riquadro">nessun altro comando</span>}
                <ul className="gettoni">
                  {altri.map((v) => (
                    <li key={v} className="gettone">
                      {v}
                      <button aria-label={`Togli il comando ${v}`} title="Togli" onClick={() => setAltri(altri.filter((x) => x !== v))}>
                        <IconaChiudi size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
                <select
                  aria-label="Aggiungi un altro comando per la stessa regola"
                  value=""
                  onChange={(e) => e.target.value && setAltri([...altri, e.target.value])}
                  title="«Invece di usa oppure accendi …»: una regola sola per più comandi"
                >
                  <option value="">+ un altro comando…</option>
                  {aggiungibili.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="objed-field">
              <span className="etichetta-gruppo" id="rf-fase">
                Al posto, prima o dopo l’azione
              </span>
              <div className="objed-seg" role="radiogroup" aria-labelledby="rf-fase">
                <button role="radio" aria-checked={phase === 'invece'} className={phase === 'invece' ? 'on' : ''} onClick={() => setPhase('invece')} title="La regola prende il posto dell'azione normale">
                  Invece di (al posto)
                </button>
                <button role="radio" aria-checked={phase === 'prima'} className={phase === 'prima' ? 'on' : ''} onClick={() => setPhase('prima')} title="Scatta, poi l'azione prosegue">
                  Prima di (poi prosegue)
                </button>
                <button role="radio" aria-checked={phase === 'dopo'} className={phase === 'dopo' ? 'on' : ''} onClick={() => setPhase('dopo')} title="Scatta a cose fatte">
                  Dopo di (a cose fatte)
                </button>
              </div>
              {phase === 'invece' && VERBI_CON_EFFETTO.has(verb) && (
                <p className="ruleform-warn" role="note">
                  «Invece di {verb}» <b>sostituisce</b> l'azione normale: la regola viene eseguita <i>al posto</i> di «{verb}». Se vuoi che
                  l'effetto avvenga comunque (es. l'oggetto finisca in inventario), aggiungilo come conseguenza qui sotto (es.{' '}
                  <b>sposta un oggetto → in inventario</b>).
                </p>
              )}
            </div>
          </>
        )}

        {kind !== 'event' && (
          <div className="objed-field">
            <span className="etichetta-gruppo" id="rf-cond">
              {kind === 'demon' ? 'La condizione che sorveglia (serve sempre)' : 'Solo se… (una condizione, se vuoi)'}
            </span>
            <div role="group" aria-labelledby="rf-cond">
              <Condizione condition={condition} menu={menu} onChange={setCondition} />
            </div>
            {!condOk && <p className="errore-campo">Nella condizione c’è un campo ancora vuoto.</p>}
            {kind === 'demon' && condition === null && <p className="aiuto">Un demone senza condizione non ha niente da sorvegliare.</p>}
          </div>
        )}

        {(kind === 'rule' || kind === 'arrival' || (kind === 'demon' && demonMode === 'quando')) && (
          <label
            className="spunta"
            title={kind === 'rule' ? 'La regola vale finché non è scattata una volta; poi vale «altrimenti», se c’è' : 'Scatta una volta sola in tutta la partita'}
          >
            <input type="checkbox" checked={primaVolta} onChange={(e) => setPrimaVolta(e.target.checked)} />
            <span>{kind === 'rule' ? 'Solo la prima volta («per la prima volta»)' : 'Una volta sola in tutta la partita («per la prima volta»)'}</span>
          </label>
        )}

        <Ramo
          ramo={ramo}
          onChange={setRamo}
          menu={menu}
          conBasta={kind === 'rule' && phase === 'prima'}
          etichettaTesto="Di’ al giocatore"
          esempio="es. Click! Si accende la luce."
        />
        {ramo.cons.some((c) => !conseguenzaCompleta(c)) && <p className="errore-campo">In una conseguenza c’è un campo ancora vuoto.</p>}

        {conAltrimenti && (
          <fieldset className="ramo-altrimenti">
            <legend>{condition !== null ? 'Altrimenti (quando la condizione non è vera)' : 'Altrimenti (dalla seconda volta)'}</legend>
            {altr === null ? (
              <button className="btn btn-quieto btn-piccolo" onClick={() => setAltr(ramoVuoto())}>
                + aggiungi un «altrimenti»
              </button>
            ) : (
              <>
                <Ramo ramo={altr} onChange={setAltr} menu={menu} conBasta={phase === 'prima'} etichettaTesto="Altrimenti di’" esempio="es. La porta non si muove." />
                {!ramoValido(altr) && <p className="errore-campo">L’«altrimenti» deve dire o fare qualcosa.</p>}
                <button className="btn btn-quieto btn-piccolo" onClick={() => setAltr(null)}>
                  Togli l’«altrimenti»
                </button>
              </>
            )}
          </fieldset>
        )}
      </div>
    </Finestra>
  )
}
