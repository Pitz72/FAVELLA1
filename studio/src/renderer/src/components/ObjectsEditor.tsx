import { useEffect, useState } from 'react'
import { parolaSola } from './logicBuilder'
import { stessaFrase } from '../utils/modifiche'
import { useInvioUnico } from '../utils/invio'
import { useStudio } from '../store'
import type { ObjectKind, OutlineObject, OutlineLocation, OutlineSpan, SerializeSpec } from '../../../shared/protocol'
import { specPosizione, nucleo, luogoDetto } from '../utils/posizione'
import { EliminaElemento, RinominaElemento, idDiNome } from './ElementoAzioni'
import Elenco, { NonPronto, Riquadro, Vuoto } from './Elenco'
import { IconaChiudi, IconaContenitore, IconaOggetto, IconaSupporto } from './Icone'
import DescrizioneCampo from './DescrizioneCampo'

const KIND_LABEL: Record<ObjectKind, string> = {
  oggetto: 'Oggetto',
  contenitore: 'Contenitore',
  supporto: 'Supporto',
  personaggio: 'Personaggio'
}
const KIND_AIUTO: Record<ObjectKind, string> = {
  oggetto: 'una cosa da guardare, prendere, usare',
  contenitore: 'ci si mette dentro qualcosa (una scatola, un cassetto)',
  supporto: 'ci si mette sopra qualcosa (un tavolo, una mensola)',
  personaggio: ''
}
function IconaTipo({ kind, size }: { kind: ObjectKind; size?: number }): JSX.Element {
  if (kind === 'contenitore') return <IconaContenitore size={size} />
  if (kind === 'supporto') return <IconaSupporto size={size} />
  return <IconaOggetto size={size} />
}
// I personaggi hanno il loro pannello (Personaggi): qui si lavora sulle cose.
const KINDS: ObjectKind[] = ['oggetto', 'contenitore', 'supporto']

export default function ObjectsEditor(): JSX.Element {
  const outline = useStudio((s) => s.outline)
  const loading = useStudio((s) => s.outlineLoading)
  const loadOutline = useStudio((s) => s.loadOutline)
  const applyStatement = useStudio((s) => s.applyStatement)
  const scriviFrasi = useStudio((s) => s.scriviFrasi)
  const appendStatements = useStudio((s) => s.appendStatements)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const togliNome = useStudio((s) => s.togliNome)
  const spostaInCoda = useStudio((s) => s.spostaInCoda)
  const nomeOccupato = useStudio((s) => s.nomeOccupato)
  const selezione = useStudio((s) => s.selezione)
  const isFav = useStudio((s) => !!s.activePath?.toLowerCase().endsWith('.fav'))

  const [selId, setSelId] = useState<string | null>(null)
  const [creando, setCreando] = useState(false)
  const [nuovoNome, setNuovoNome] = useState('')
  const [nuovoKind, setNuovoKind] = useState<ObjectKind>('oggetto')
  const [nuovaStanza, setNuovaStanza] = useState('')
  const [propNew, setPropNew] = useState('')
  const [aliasNew, setAliasNew] = useState('')
  const [oppA, setOppA] = useState('')
  const [oppB, setOppB] = useState('')
  const [dichiarando, setDichiarando] = useState(false)

  const sel = outline?.objects.find((o) => o.id === selId) ?? null

  // Cambiando oggetto, i campi «da aggiungere» ripartono vuoti.
  useEffect(() => {
    setPropNew('')
    setAliasNew('')
  }, [selId])

  useEffect(() => {
    if (selezione?.tipo === 'oggetto') setSelId(selezione.id)
  }, [selezione])

  if (!isFav) return <NonPronto cosa="gli oggetti" stato="nessun-file" />
  if (!outline) return <NonPronto cosa="gli oggetti" stato={loading ? 'carico' : 'vuoto'} onRiprova={() => void loadOutline()} />
  if (!outline.ok) return <NonPronto cosa="gli oggetti" stato="errori" onRiprova={() => void loadOutline()} />

  const objects = outline.objects.filter((o) => o.kind !== 'personaggio')
  const rooms = outline.rooms
  const stanzaIniziale = rooms.find((r) => r.isStart)?.id ?? rooms[0]?.id ?? ''
  const erroreNome = nuovoNome.trim() ? nomeOccupato(nuovoNome) : null

  const apriCreazione = (): void => {
    setCreando((v) => !v)
    setNuovaStanza(stanzaIniziale)
  }

  // Crea «<Nome> è una cosa.» e, se scelto, lo mette in una stanza (altrimenti non è da
  // nessuna parte: nessun giocatore lo troverà finché non gli si dà un posto).
  const crea = async (): Promise<void> => {
    const nome = nuovoNome.trim()
    if (!nome || erroreNome) return
    const stanza = rooms.find((r) => r.id === nuovaStanza)
    const kind = nuovoKind
    setCreando(false)
    setNuovoNome('')
    setNuovoKind('oggetto')
    await appendStatements([
      { op: 'object_def', name: nome, kind },
      ...(stanza ? [specPosizione(nome, { name: stanza.name, kind: 'stanza' as const })] : [])
    ])
    setSelId(idDiNome(nome))
  }

  // Coppie di proprietà opposte note nel mondo (aperta/chiusa di default + quelle
  // dichiarate). I loro membri non compaiono tra le proprietà libere: si scelgono qui.
  const opposites = outline.opposites ?? []
  const membriOpposti = new Set<string>()
  opposites.forEach((p) => {
    membriOpposti.add(p.a)
    membriOpposti.add(p.b)
  })
  const proprietaVisibili = sel ? sel.properties.filter((p) => p.name !== 'prendibile' && !membriOpposti.has(p.name)) : []
  const prendibileProp = sel?.properties.find((p) => p.name === 'prendibile') ?? null

  // [Studio 1.5] Niente giri: una cosa non va dentro ciò che contiene (anche a più
  // livelli). «La scatola è nel baule» + «Il baule è nella scatola» compilava, e tutte e
  // due sparivano dal gioco.
  const dentroA = (id: string, antenato: string): boolean => {
    let cur = objects.find((o) => o.id === id)?.location?.id
    for (let i = 0; cur && i < 50; i++) {
      if (cur === antenato) return true
      cur = objects.find((o) => o.id === cur)?.location?.id
    }
    return false
  }
  const contenitori = objects.filter((o) => o.kind === 'contenitore' && o.id !== selId && !(selId && dentroA(o.id, selId)))
  const supporti = objects.filter((o) => o.kind === 'supporto' && o.id !== selId && !(selId && dentroA(o.id, selId)))
  const contenuto = sel ? objects.filter((o) => o.location?.id === sel.id) : []
  const candidatiContenuto = sel
    ? objects.filter((o) => o.id !== sel.id && o.location?.id !== sel.id && !dentroA(sel.id, o.id) && o.kind !== 'personaggio')
    : []
  const èContenitore = sel?.kind === 'contenitore' || sel?.kind === 'supporto'

  const cambiaTipo = async (k: ObjectKind): Promise<void> => {
    if (!sel || k === sel.kind) return
    // [1.6.0 / B1] Un contabile è una cosa semplice: non lo si rende contenitore/
    // supporto (il motore lo rifiuta). Per cambiarne il tipo, prima togli «contabile».
    if (sel.countable && k !== 'oggetto') return
    await applyStatement({ op: 'object_def', name: sel.name, kind: k }, sel.defSpan)
  }

  // [1.6.0 / B1] Rende contabile l'oggetto (o ne cambia il plurale): riscrive la frase
  // «La X, plurale "…", è contabile.».
  // [Studio 1.5] Cambiando il plurale si riscrivono, nella stessa modifica, anche le
  // quantità («Il giocatore ha 3 pozioni.»): prima restavano col plurale vecchio e la
  // storia non compilava più.
  const setContabile = async (plural: string): Promise<void> => {
    if (!sel) return
    const p = plural.trim()
    if (!p) return
    const voci: { spec?: SerializeSpec; span?: OutlineSpan | null }[] = [
      { spec: { op: 'countable_decl', name: sel.name, plural: p }, span: sel.countableSpan ?? null }
    ]
    for (const q of sel.quantity ?? []) {
      if (!q.span) continue
      voci.push({
        spec:
          q.placeId === 'inventario'
            ? { op: 'stock_player', name: p, n: q.n }
            : { op: 'stock_place', name: p, n: q.n, place: q.placeName, prep: q.prep ?? 'in' },
        span: q.span
      })
    }
    await scriviFrasi(voci, sel.countable ? 'Plurale cambiato' : 'Reso contabile')
  }
  // Toglie «contabile». Se quella frase è anche l'UNICA definizione dell'oggetto, la si
  // rimpiazza con «è una cosa» (così l'oggetto non sparisce); le quantità restano nel
  // testo (diventano frasi inerti che i Problemi segnaleranno se serve).
  // [Studio 1.5] Con «contabile» se ne vanno anche le quantità: senza plurale quelle
  // frasi non compilano più.
  const togliContabile = async (): Promise<void> => {
    if (!sel || !sel.countableSpan) return
    const soloDef = !sel.defSpan || stessaFrase(sel.defSpan, sel.countableSpan)
    const voci: { spec?: SerializeSpec; span?: OutlineSpan | null; elimina?: boolean }[] = [
      soloDef
        ? { spec: { op: 'object_def', name: sel.name, kind: 'oggetto' }, span: sel.countableSpan }
        : { span: sel.countableSpan, elimina: true }
    ]
    for (const q of sel.quantity ?? []) if (q.span) voci.push({ span: q.span, elimina: true })
    await scriviFrasi(voci, `«${sel.name}» non è più contabile`)
  }
  // Imposta/cambia/toglie una quantità iniziale (inventario o luogo). n<=0 → toglie.
  const setQuantita = async (
    place: { id: string; name: string; prep?: string | null },
    n: number,
    span?: OutlineSpan | null
  ): Promise<void> => {
    if (!sel || !sel.plural) return
    if (n <= 0) {
      if (span) await deleteStatement(span)
      return
    }
    const spec: SerializeSpec =
      place.id === 'inventario'
        ? { op: 'stock_player', name: sel.plural, n }
        : { op: 'stock_place', name: sel.plural, n, place: place.name, prep: place.prep ?? 'in' }
    await applyStatement(spec, span ?? undefined)
  }
  // [Studio 1.5] Le frasi «sì o no» di un oggetto: «illumina», «è di scena».
  const cambiaFrase = async (op: 'light_source' | 'scenery', attiva: boolean, span: OutlineSpan | null | undefined, cosa: string): Promise<void> => {
    if (!sel) return
    if (attiva) await applyStatement({ op, name: sel.name })
    else if (span) await deleteStatement(span, `«${sel.name}»: ${cosa} tolto`)
  }
  // [Studio 1.5] «X è anche in Y.»: la stessa cosa in più stanze.
  const aggiungiAncheIn = async (stanzaId: string): Promise<void> => {
    if (!sel) return
    const r = rooms.find((x) => x.id === stanzaId)
    if (r) await applyStatement({ op: 'also_in', name: sel.name, prep: 'in', place: nucleo(r.name) })
  }
  const togglePrendibile = async (): Promise<void> => {
    if (!sel) return
    if (sel.prendibile) {
      if (prendibileProp?.span) await deleteStatement(prendibileProp.span)
    } else {
      await applyStatement({ op: 'prendibile', name: sel.name })
    }
  }
  // Capacità di trasporto BASE del giocatore. 0/vuoto → illimitata (toglie la frase).
  const setCarryBase = async (val: number | null): Promise<void> => {
    if (val === null || val <= 0) {
      if (outline.carryBaseSpan) await deleteStatement(outline.carryBaseSpan)
      return
    }
    await applyStatement({ op: 'carry_base', value: val }, outline.carryBaseSpan ?? undefined)
  }
  // Bonus di capacità dell'oggetto selezionato («dà N spazi»). 0 → toglie.
  const setCarryBonus = async (val: number): Promise<void> => {
    if (!sel) return
    if (val <= 0) {
      if (sel.carryBonusSpan) await deleteStatement(sel.carryBonusSpan)
      return
    }
    await applyStatement({ op: 'carry_bonus', name: sel.name, value: val }, sel.carryBonusSpan ?? undefined)
  }
  // Colloca un oggetto. Il compilatore legge le posizioni NELL'ORDINE del testo: una frase
  // «X è in Y» prima della definizione di Y non vale. Quindi, se la destinazione è definita
  // dopo, la vecchia frase si toglie e la nuova va in coda — in un passo solo (prima della
  // 1.2 erano due modifiche separate, e se la seconda falliva l'oggetto restava senza posto).
  const colloca = async (
    oldLoc: OutlineLocation | null,
    spec: { op: 'position'; name: string; prep: string; place: string },
    inCoda: boolean
  ): Promise<void> => {
    if (inCoda) await spostaInCoda(oldLoc?.span ?? null, spec)
    else await applyStatement(spec, oldLoc?.span ?? undefined)
  }
  const definitaPrima = (destDefSpan: OutlineSpan | null, oldSpan: OutlineSpan | null): boolean =>
    !!destDefSpan && !!oldSpan && destDefSpan.file === oldSpan.file && destDefSpan.line < oldSpan.line

  const cambiaPosizione = async (targetId: string): Promise<void> => {
    if (!sel) return
    if (targetId === '') {
      if (sel.location?.span) await deleteStatement(sel.location.span)
      return
    }
    // [Studio 1.5] Il giocatore comincia con la cosa: «Il giocatore ha la torcia.» (l'ordine
    // delle frasi qui non conta: la si scrive al posto della frase di prima).
    if (targetId === 'inventario') {
      await applyStatement({ op: 'inventory_start', name: sel.name }, sel.location?.span ?? undefined)
      return
    }
    const room = rooms.find((r) => r.id === targetId)
    if (room) {
      const inCoda = !definitaPrima(room.defSpan, sel.location?.span ?? null)
      await colloca(sel.location, specPosizione(sel.name, { name: room.name, kind: 'stanza' }), inCoda)
      return
    }
    const cont = objects.find((o) => o.id === targetId)
    if (!cont) return
    await colloca(sel.location, specPosizione(sel.name, { name: cont.name, kind: cont.kind }), true)
  }

  const mettiContenuto = async (childId: string): Promise<void> => {
    if (!sel || !childId) return
    const child = objects.find((o) => o.id === childId)
    if (!child) return
    await colloca(child.location, specPosizione(child.name, { name: sel.name, kind: sel.kind }), true)
  }
  const togliContenuto = async (child: OutlineObject): Promise<void> => {
    if (child.location?.span) await deleteStatement(child.location.span)
  }
  const aggiungiProprieta = async (): Promise<void> => {
    if (!sel) return
    const p = propNew.trim()
    if (!p) return
    if (!parolaSola(p)) {
      useStudio.setState({ editError: 'Una proprietà è una parola sola (es. «accesa», «pesante»).' })
      return
    }
    setPropNew('')
    await applyStatement({ op: 'property', name: sel.name, property: p })
  }
  const aggiungiAlias = async (): Promise<void> => {
    if (!sel) return
    const a = aliasNew.trim()
    if (!a) return
    setAliasNew('')
    await applyStatement({ op: 'alias', name: sel.name, alias: a })
  }

  // Il lato attivo di una coppia opposta (o nessuno). Le opposte si escludono: se l'altro
  // lato era attivo, se ne SOSTITUISCE la frase.
  const impostaStato = async (pair: { a: string; b: string }, lato: string | null): Promise<void> => {
    if (!sel) return
    const propA = sel.properties.find((p) => p.name === pair.a) ?? null
    const propB = sel.properties.find((p) => p.name === pair.b) ?? null
    const attiva = propA ?? propB
    if (lato === null) {
      if (attiva?.span) await deleteStatement(attiva.span)
      return
    }
    if (sel.properties.some((p) => p.name === lato)) return
    const altro = lato === pair.a ? propB : propA
    await applyStatement({ op: 'property', name: sel.name, property: lato }, altro?.span ?? undefined)
  }

  // Una nuova coppia di proprietà opposte (vale per TUTTI gli oggetti): «X e Y sono opposte.»
  const dichiaraCoppia = async (): Promise<void> => {
    const a = oppA.trim().toLowerCase()
    const b = oppB.trim().toLowerCase()
    if (!a || !b || a === b) return
    if (!parolaSola(a) || !parolaSola(b)) {
      useStudio.setState({ editError: 'Le due proprietà opposte sono una parola ciascuna (es. «accesa» e «spenta»).' })
      return
    }
    if (opposites.some((p) => (p.a === a && p.b === b) || (p.a === b && p.b === a))) return
    setOppA('')
    setOppB('')
    setDichiarando(false)
    await applyStatement({ op: 'opposite_decl', a, b })
  }

  const posizioneDi = (o: OutlineObject): string | undefined =>
    o.location ? luogoDetto(o.location) : 'da nessuna parte'

  return (
    <div className="editor-schede">
      <div className="colonna-elenco">
        <Elenco
          titolo="Oggetti"
          voci={objects.map((o) => ({
            id: o.id,
            nome: o.name,
            icona: <IconaTipo kind={o.kind} />,
            nota: o.location ? undefined : 'senza posto',
            titolo: `${KIND_LABEL[o.kind]} — ${posizioneDi(o)}`
          }))}
          selezionato={selId}
          onScegli={setSelId}
          nuovo={{ etichetta: 'Nuovo oggetto', onClick: apriCreazione, aperto: creando }}
          vuoto="Nessun oggetto. Creane uno con «Nuovo oggetto»."
        />
        <CarryBaseField value={outline.carryBase} onSet={setCarryBase} />
      </div>

      <div className="dettaglio">
        {creando && (
          <Riquadro titolo="Nuovo oggetto">
            <div className="riga-campi">
              <label className="campo campo-largo">
                <span className="campo-etichetta">Nome, con l’articolo</span>
                <input
                  type="text"
                  autoFocus
                  placeholder="La torcia"
                  value={nuovoNome}
                  aria-invalid={!!erroreNome}
                  onChange={(e) => setNuovoNome(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void crea()
                    if (e.key === 'Escape') setCreando(false)
                  }}
                />
              </label>
              <label className="campo">
                <span className="campo-etichetta">Che cos’è</span>
                <select value={nuovoKind} onChange={(e) => setNuovoKind(e.target.value as ObjectKind)}>
                  {KINDS.map((k) => (
                    <option key={k} value={k}>
                      {KIND_LABEL[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="campo">
                <span className="campo-etichetta">Dove sta</span>
                <select value={nuovaStanza} onChange={(e) => setNuovaStanza(e.target.value)}>
                  <option value="">da nessuna parte</option>
                  {rooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {erroreNome && <p className="errore-campo">{erroreNome}</p>}
            <div className="riga-azioni">
              <button className="btn btn-quieto" onClick={() => setCreando(false)}>
                Annulla
              </button>
              <button className="btn btn-primario" disabled={!nuovoNome.trim() || !!erroreNome} onClick={() => void crea()}>
                Crea l’oggetto
              </button>
            </div>
          </Riquadro>
        )}

        {!sel && !creando && (
          <Vuoto titolo="Scegli un oggetto">
            Dall’elenco a sinistra. Qui decidi che cos’è, dove sta, com’è fatto e se il giocatore lo può prendere.
          </Vuoto>
        )}

        {sel && (
          <div className="scheda" aria-label={`L’oggetto ${sel.name}`}>
            <div className="scheda-testa">
              <span className="scheda-icona" aria-hidden="true">
                <IconaTipo kind={sel.kind} size={22} />
              </span>
              <h2 className="scheda-nome">{sel.name}</h2>
              <span className="distintivo">{KIND_LABEL[sel.kind].toLowerCase()}</span>
              {sel.prendibile && <span className="distintivo">si prende</span>}
            </div>

            <Riquadro titolo="Nome">
              <RinominaElemento nome={sel.name} onRinominato={(n) => setSelId(idDiNome(n))} />
            </Riquadro>

            <Riquadro titolo="Che cos’è e dove sta">
              <div className="riga-campi">
                <label className="campo">
                  <span className="campo-etichetta">Tipo</span>
                  <select value={sel.kind} onChange={(e) => void cambiaTipo(e.target.value as ObjectKind)}>
                    {KINDS.map((k) => (
                      <option key={k} value={k} disabled={sel.countable && k !== 'oggetto'}>
                        {KIND_LABEL[k]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="campo campo-largo">
                  <span className="campo-etichetta">Posizione</span>
                  <select value={sel.location?.id ?? ''} onChange={(e) => void cambiaPosizione(e.target.value)}>
                    <option value="">da nessuna parte</option>
                    <option value="inventario">con il giocatore, dall’inizio</option>
                    {sel.location?.held && <option value={sel.location.id}>la tiene {sel.location.name}</option>}
                    <optgroup label="In una stanza">
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </optgroup>
                    {contenitori.length > 0 && (
                      <optgroup label="Dentro un contenitore">
                        {contenitori.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {supporti.length > 0 && (
                      <optgroup label="Sopra un supporto">
                        {supporti.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>
              </div>
              <p className="aiuto">
                {KIND_AIUTO[sel.kind]}
                {!sel.location && ' · Senza un posto, il giocatore non lo troverà mai.'}
                {sel.location?.held && ` · Lo tiene ${sel.location.name}: si cambia nel pannello del personaggio o nel testo.`}
              </p>
              <label className="spunta">
                <input type="checkbox" checked={sel.prendibile} onChange={() => void togglePrendibile()} />
                <span>Il giocatore lo può prendere</span>
              </label>
              <CarryBonusField key={sel.id} value={sel.carryBonus} onSet={setCarryBonus} />
              <label className="spunta" title="Una torcia, una lanterna: dove c'è, le stanze buie si vedono (se è accesa, quando ha una coppia accesa/spenta)">
                <input type="checkbox" checked={!!sel.lightSource} onChange={(e) => void cambiaFrase('light_source', e.target.checked, sel.lightSpan, 'la luce')} />
                <span>Fa luce («illumina»)</span>
              </label>
              <label className="spunta" title="Fa parte dell'arredo: non compare nell'elenco di ciò che si vede, ma si può esaminare">
                <input type="checkbox" checked={!!sel.scenery} onChange={(e) => void cambiaFrase('scenery', e.target.checked, sel.scenerySpan, '«di scena»')} />
                <span>È di scena (non compare fra le cose che si vedono)</span>
              </label>
              <AncheIn key={'anche' + sel.id} sel={sel} stanze={rooms} onAggiungi={aggiungiAncheIn} />
            </Riquadro>

            <Contabile
              key={'cont' + sel.id}
              sel={sel}
              luoghi={[
                { id: 'inventario', name: 'Inventario' },
                ...rooms.map((r) => ({ id: r.id, name: r.name })),
                ...objects
                  .filter((o) => (o.kind === 'contenitore' || o.kind === 'supporto') && o.id !== sel.id)
                  .map((o) => ({ id: o.id, name: o.name }))
              ]}
              onSetContabile={setContabile}
              onTogliContabile={togliContabile}
              onSetQuantita={setQuantita}
            />

            {èContenitore && (
              <Riquadro titolo={sel.kind === 'supporto' ? 'Che cosa c’è sopra' : 'Che cosa c’è dentro'}>
                <ul className="gettoni">
                  {contenuto.length === 0 && <li className="gettoni-vuoto">niente</li>}
                  {contenuto.map((c) => (
                    <li key={c.id} className="gettone">
                      {c.name}
                      {c.location?.span && (
                        <button aria-label={`Togli ${c.name} da qui`} title="Togli da qui" onClick={() => void togliContenuto(c)}>
                          <IconaChiudi size={13} />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                {candidatiContenuto.length > 0 && (
                  <MettiDentro
                    key={'metti' + sel.id}
                    etichetta={sel.kind === 'supporto' ? 'Metti sopra' : 'Metti dentro'}
                    candidati={candidatiContenuto}
                    onMetti={(id) => void mettiContenuto(id)}
                  />
                )}
              </Riquadro>
            )}

            <DescrizioneCampo
              nome={sel.name}
              testo={sel.description}
              span={sel.descSpan}
              varianti={sel.descVariants}
              altre={sel.descExtra}
              aiuto="Quello che il giocatore legge quando lo esamina."
              esempio="Che cosa vede il giocatore guardandolo…"
            />

            <PostoIniziale key={'posto' + sel.id} sel={sel} />

            <Riquadro titolo="Stati a due valori" aiuto="Aperta o chiusa, accesa o spenta: una coppia vale per tutti gli oggetti.">
              {opposites.length === 0 && <p className="nota-riquadro">Nessuna coppia ancora.</p>}
              {opposites.map((pair) => {
                const attivoA = sel.properties.some((p) => p.name === pair.a)
                const attivoB = sel.properties.some((p) => p.name === pair.b)
                return (
                  <div key={pair.a + '|' + pair.b} className="scelta-segmenti" role="radiogroup" aria-label={`${pair.a} o ${pair.b}`}>
                    <button role="radio" aria-checked={attivoA} className={attivoA ? 'attivo' : ''} onClick={() => void impostaStato(pair, pair.a)}>
                      {pair.a}
                    </button>
                    <button role="radio" aria-checked={attivoB} className={attivoB ? 'attivo' : ''} onClick={() => void impostaStato(pair, pair.b)}>
                      {pair.b}
                    </button>
                    <button
                      role="radio"
                      aria-checked={!attivoA && !attivoB}
                      className={!attivoA && !attivoB ? 'attivo' : ''}
                      onClick={() => void impostaStato(pair, null)}
                    >
                      nessuno dei due
                    </button>
                  </div>
                )
              })}
              {dichiarando ? (
                <div className="riga-campi">
                  <label className="campo">
                    <span className="campo-etichetta">Un valore</span>
                    <input type="text" autoFocus placeholder="accesa" value={oppA} onChange={(e) => setOppA(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void dichiaraCoppia()} />
                  </label>
                  <label className="campo">
                    <span className="campo-etichetta">Il suo opposto</span>
                    <input type="text" placeholder="spenta" value={oppB} onChange={(e) => setOppB(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void dichiaraCoppia()} />
                  </label>
                  <button
                    className="btn btn-primario campo-pulsante"
                    disabled={!oppA.trim() || !oppB.trim() || oppA.trim() === oppB.trim()}
                    onClick={() => void dichiaraCoppia()}
                  >
                    Aggiungi la coppia
                  </button>
                  <button className="btn btn-quieto campo-pulsante" onClick={() => setDichiarando(false)}>
                    Annulla
                  </button>
                </div>
              ) : (
                <button className="btn btn-quieto btn-piccolo" onClick={() => setDichiarando(true)}>
                  Nuova coppia di opposti…
                </button>
              )}
            </Riquadro>

            <Riquadro titolo="Altre proprietà" aiuto="Parole libere che le regole possono controllare: «rotta», «bagnata»…">
              <ul className="gettoni">
                {proprietaVisibili.length === 0 && <li className="gettoni-vuoto">nessuna</li>}
                {proprietaVisibili.map((p) => (
                  <li key={p.name} className="gettone">
                    {p.name}
                    {p.span && (
                      <button aria-label={`Togli la proprietà ${p.name}`} title="Togli" onClick={() => void deleteStatement(p.span!, `Proprietà «${p.name}» tolta`)}>
                        <IconaChiudi size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="riga-campi">
                <label className="campo campo-largo">
                  <span className="visivamente-nascosto">Nuova proprietà</span>
                  <input type="text" placeholder="una proprietà, es. rotta" value={propNew} onChange={(e) => setPropNew(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void aggiungiProprieta()} />
                </label>
                <button className="btn btn-quieto campo-pulsante" disabled={!propNew.trim()} onClick={() => void aggiungiProprieta()}>
                  Aggiungi
                </button>
              </div>
            </Riquadro>

            <Riquadro titolo="Altri nomi" aiuto="Le parole con cui il giocatore può chiamarlo: «lanterna» per «la torcia».">
              <ul className="gettoni">
                {sel.aliases.length === 0 && <li className="gettoni-vuoto">nessuno</li>}
                {sel.aliases.map((a) => (
                  <li key={a.name} className="gettone">
                    {a.name}
                    {a.span && (
                      <button aria-label={`Togli il nome ${a.name}`} title="Togli" onClick={() => void togliNome(sel.name, a, sel.aliases)}>
                        <IconaChiudi size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <div className="riga-campi">
                <label className="campo campo-largo">
                  <span className="visivamente-nascosto">Nuovo nome</span>
                  <input type="text" placeholder="un altro nome, es. lanterna" value={aliasNew} onChange={(e) => setAliasNew(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void aggiungiAlias()} />
                </label>
                <button className="btn btn-quieto campo-pulsante" disabled={!aliasNew.trim()} onClick={() => void aggiungiAlias()}>
                  Aggiungi
                </button>
              </div>
            </Riquadro>

            <EliminaElemento nome={sel.name} tipo="oggetto" onEliminato={() => setSelId(null)} />
          </div>
        )}
      </div>
    </div>
  )
}

// [1.6.0 / B1] Pannello dei contabili: «contabile» (con plurale) + le quantità
// iniziali per luogo. Round-trip via countable_decl / stock_player / stock_place.
function Contabile({
  sel,
  luoghi,
  onSetContabile,
  onTogliContabile,
  onSetQuantita
}: {
  sel: OutlineObject
  luoghi: { id: string; name: string }[]
  onSetContabile: (plural: string) => void
  onTogliContabile: () => void
  onSetQuantita: (place: { id: string; name: string; prep?: string | null }, n: number, span?: OutlineSpan | null) => void
}): JSX.Element {
  const contabile = !!sel.countable
  const [plurale, setPlurale] = useState(sel.plural ?? '')
  const [errore, setErrore] = useState<string | null>(null)
  const [addLuogo, setAddLuogo] = useState('')
  const [addN, setAddN] = useState('1')
  useEffect(() => {
    setPlurale(sel.plural ?? '')
    setErrore(null)
    setAddLuogo('')
    setAddN('1')
  }, [sel.id, sel.plural])

  const quantita = sel.quantity ?? []
  const usati = new Set(quantita.map((q) => q.placeId))
  const liberi = luoghi.filter((l) => !usati.has(l.id))

  const toggle = (on: boolean): void => {
    if (!on) {
      onTogliContabile()
      return
    }
    const p = plurale.trim()
    if (!p) {
      setErrore('Scrivi prima il plurale (es. «pozioni»).')
      return
    }
    setErrore(null)
    onSetContabile(p)
  }
  const salvaPlurale = (): void => {
    const p = plurale.trim()
    if (contabile && p && p !== (sel.plural ?? '')) onSetContabile(p)
  }
  const aggiungi = (): void => {
    const l = luoghi.find((x) => x.id === addLuogo)
    const n = parseInt(addN, 10)
    if (!l || Number.isNaN(n) || n <= 0) return
    setAddLuogo('')
    setAddN('1')
    onSetQuantita({ id: l.id, name: l.name }, n)
  }

  return (
    <Riquadro titolo="Quante copie" aiuto="Un oggetto contabile si conta a copie: pozioni, frecce, monete.">
      <label className="spunta">
        <input
          type="checkbox"
          checked={contabile}
          disabled={!contabile && sel.kind !== 'oggetto'}
          aria-describedby={!contabile && sel.kind !== 'oggetto' ? 'contabile-no-' + sel.id : undefined}
          onChange={(e) => toggle(e.target.checked)}
        />
        <span>Se ne contano le copie (contabile)</span>
      </label>
      {!contabile && sel.kind !== 'oggetto' && (
        <p className="aiuto" id={'contabile-no-' + sel.id}>
          Un contenitore o un supporto non si conta a copie: per renderlo contabile, prima fallo tornare una cosa semplice.
        </p>
      )}
      <div className="riga-campi">
        <label className="campo">
          <span className="campo-etichetta">Plurale</span>
          <input
            type="text"
            placeholder="es. pozioni"
            value={plurale}
            aria-invalid={!!errore}
            onChange={(e) => setPlurale(e.target.value)}
            onBlur={salvaPlurale}
            onKeyDown={(e) => e.key === 'Enter' && (contabile ? salvaPlurale() : toggle(true))}
          />
        </label>
        {!contabile && plurale.trim() && (
          <button className="btn btn-quieto campo-pulsante" onClick={() => toggle(true)}>
            Rendi contabile
          </button>
        )}
      </div>
      {errore && <p className="errore-campo">{errore}</p>}

      {contabile && (
        <>
          <p className="campo-etichetta" style={{ marginTop: 'var(--s-3)' }}>
            Quantità iniziali
          </p>
          <ul className="gettoni">
            {quantita.length === 0 && <li className="gettoni-vuoto">nessuna copia posata</li>}
            {quantita.map((q) => (
              <li key={q.placeId} className="gettone gettone-qta">
                <QuantitaRiga q={q} onSet={(n) => onSetQuantita({ id: q.placeId, name: q.placeName, prep: q.prep }, n, q.span)} />
              </li>
            ))}
          </ul>
          {liberi.length > 0 && (
            <div className="riga-campi">
              <label className="campo">
                <span className="campo-etichetta">Dove</span>
                <select value={addLuogo} onChange={(e) => setAddLuogo(e.target.value)}>
                  <option value="">scegli un luogo…</option>
                  {liberi.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="campo campo-stretto">
                <span className="campo-etichetta">Quante</span>
                <input type="number" min={1} value={addN} onChange={(e) => setAddN(e.target.value)} />
              </label>
              <button className="btn btn-quieto campo-pulsante" disabled={!addLuogo} onClick={aggiungi}>
                Aggiungi
              </button>
            </div>
          )}
        </>
      )}
    </Riquadro>
  )
}

// Una riga «N in <luogo>» con il numero editabile e la × per toglierla.
function QuantitaRiga({
  q,
  onSet
}: {
  q: { placeId: string; placeName: string; n: number }
  onSet: (n: number) => void
}): JSX.Element {
  const [v, setV] = useState(String(q.n))
  useEffect(() => setV(String(q.n)), [q.n])
  const salva = (): void => {
    const n = parseInt(v, 10)
    if (!Number.isNaN(n) && n !== q.n) onSet(n)
    else if (Number.isNaN(n)) setV(String(q.n))
  }
  return (
    <>
      <input
        type="number"
        min={0}
        className="qta-input"
        aria-label={`Quante copie in ${q.placeName}`}
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={salva}
        onKeyDown={(e) => e.key === 'Enter' && salva()}
      />
      <span>in {q.placeName}</span>
      <button aria-label={`Togli le copie in ${q.placeName}`} title="Togli" onClick={() => onSet(0)}>
        <IconaChiudi size={13} />
      </button>
    </>
  )
}

// Capacità di trasporto BASE del giocatore: «Il giocatore può portare N oggetti.»
// (vuoto = illimitata). Vale per tutta la storia: sta sotto l'elenco degli oggetti.
function CarryBaseField({ value, onSet }: { value: number | null; onSet: (v: number | null) => void }): JSX.Element {
  const [v, setV] = useState(value === null ? '' : String(value))
  useEffect(() => setV(value === null ? '' : String(value)), [value])
  const invia = useInvioUnico(String(value))
  const salva = (): void => {
    const t = v.trim()
    if (t === '') {
      if (value !== null) invia('', async () => onSet(null))
      return
    }
    const n = parseInt(t, 10)
    if (!Number.isNaN(n) && n >= 1 && n !== value) invia(String(n), async () => onSet(n))
    else if (Number.isNaN(n) || n < 1) setV(value === null ? '' : String(value))
  }
  return (
    <label className="capienza" title="Quanti oggetti può tenere il giocatore (vuoto = quanti ne vuole)">
      <span>Il giocatore ne porta al massimo</span>
      <input type="number" min={1} placeholder="∞" value={v} onChange={(e) => setV(e.target.value)} onBlur={salva} onKeyDown={(e) => e.key === 'Enter' && salva()} />
    </label>
  )
}

// Bonus di capacità dell'oggetto: «X dà N spazi.» (0 = nessuno).
function CarryBonusField({ value, onSet }: { value: number; onSet: (v: number) => void }): JSX.Element {
  const [v, setV] = useState(String(value))
  useEffect(() => setV(String(value)), [value])
  const invia = useInvioUnico(String(value))
  const salva = (): void => {
    const n = parseInt(v, 10)
    if (!Number.isNaN(n) && n >= 0 && n !== value) invia(String(n), async () => onSet(n))
    else if (Number.isNaN(n) || n < 0) setV(String(value))
  }
  return (
    <label className="campo campo-stretto" title="Spazi in più mentre l'oggetto è nell'inventario (0 = nessuno)">
      <span className="campo-etichetta">Dà spazi in più (come uno zaino)</span>
      <input type="number" min={0} value={v} onChange={(e) => setV(e.target.value)} onBlur={salva} onKeyDown={(e) => e.key === 'Enter' && salva()} />
    </label>
  )
}

// [Studio 1.5 / motore 1.1] «Il posto della lampada è "…".»: come la si vede nella stanza
// finché nessuno la sposta («Una lampada pende da un chiodo.»). Vuoto = la frase di sempre.
function PostoIniziale({ sel }: { sel: OutlineObject }): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const valore = sel.initialAppearance ?? ''
  const [bozza, setBozza] = useState(valore)
  useEffect(() => setBozza(valore), [valore])
  const invia = useInvioUnico(valore)
  const scrivi = (): void => {
    const v = bozza.trim()
    if (v === valore) return
    if (!v) {
      const span = sel.initialAppearanceSpan
      if (span) invia('', () => deleteStatement(span, 'Posto iniziale tolto'))
      return
    }
    invia(v, () => applyStatement({ op: 'initial_appearance', name: sel.name, text: v }, sel.initialAppearanceSpan ?? undefined))
  }
  return (
    <Riquadro titolo="Come si vede al suo posto" aiuto="Una frase sola, mostrata nella stanza finché nessuno lo sposta. Vuoto: compare nell’elenco delle cose che si vedono.">
      <label className="visivamente-nascosto" htmlFor={'posto-' + sel.id}>
        Come si vede {sel.name} al suo posto
      </label>
      <input
        id={'posto-' + sel.id}
        type="text"
        placeholder="es. Una lampada pende da un chiodo."
        value={bozza}
        onChange={(e) => setBozza(e.target.value)}
        onBlur={scrivi}
        onKeyDown={(e) => {
          if (e.key === 'Enter') scrivi()
          if (e.key === 'Escape') setBozza(valore)
        }}
      />
    </Riquadro>
  )
}

// [Studio 1.5 / motore 1.3] «Il muro è anche in cantina.»: la stessa cosa in più stanze.
function AncheIn({
  sel,
  stanze,
  onAggiungi
}: {
  sel: OutlineObject
  stanze: { id: string; name: string }[]
  onAggiungi: (stanzaId: string) => void
}): JSX.Element | null {
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const presenze = sel.alsoIn ?? []
  const libere = stanze.filter((r) => r.id !== sel.location?.id && !presenze.some((p) => p.id === r.id))
  const [scelta, setScelta] = useState('')
  if (!sel.location || sel.location.id === 'inventario' || sel.location.held || !stanze.some((r) => r.id === sel.location!.id)) {
    return null
  }
  return (
    <div className="anche-in">
      <span className="campo-etichetta">Si trova anche in</span>
      <ul className="gettoni">
        {presenze.length === 0 && <li className="gettoni-vuoto">nessun’altra stanza</li>}
        {presenze.map((p) => (
          <li key={p.id} className="gettone">
            {p.name}
            {p.span && (
              <button aria-label={`Non è più anche in ${p.name}`} title="Togli" onClick={() => void deleteStatement(p.span!, `Non è più anche in ${p.name}`)}>
                <IconaChiudi size={13} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {libere.length > 0 && (
        <div className="riga-campi">
          <label className="campo">
            <span className="visivamente-nascosto">Un'altra stanza dove si trova</span>
            <select value={scelta} onChange={(e) => setScelta(e.target.value)}>
              <option value="">un’altra stanza…</option>
              {libere.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <button
            className="btn btn-quieto campo-pulsante"
            disabled={!scelta}
            onClick={() => {
              onAggiungi(scelta)
              setScelta('')
            }}
          >
            Aggiungi
          </button>
        </div>
      )}
    </div>
  )
}

// Il menu sceglie, il pulsante fa: con un menu che agisce da solo, ogni freccia premuta per
// scorrere le voci spostava un oggetto.
function MettiDentro({
  etichetta,
  candidati,
  onMetti
}: {
  etichetta: string
  candidati: { id: string; name: string }[]
  onMetti: (id: string) => void
}): JSX.Element {
  const [scelta, setScelta] = useState('')
  return (
    <div className="riga-campi">
      <label className="campo">
        <span className="campo-etichetta">{etichetta}</span>
        <select value={scelta} onChange={(e) => setScelta(e.target.value)}>
          <option value="">scegli un oggetto…</option>
          {candidati.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
      <button
        className="btn btn-quieto campo-pulsante"
        disabled={!scelta}
        onClick={() => {
          onMetti(scelta)
          setScelta('')
        }}
      >
        {etichetta}
      </button>
    </div>
  )
}
