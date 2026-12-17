import { useState } from 'react'
import { useInVolo } from '../utils/invio'
import { useStudio } from '../store'
import type { Rule, GameEvent, Demon, Arrival, RuleConsequence, ProcedureDef, RulesMenu, OutlineSpan } from '../../../shared/protocol'
import RuleForm from './RuleForm'
import Finestra from './Finestra'
import { condText, conseqText, condRepresentable, conseqRepresentable, Conseguenze, arricchisciCons, conseguenzaCompleta } from './logicBuilder'
import { NonPronto, Vuoto } from './Elenco'
import { IconaAggiorna, IconaChiudi, IconaMatita, IconaPiu } from './Icone'

// Il pannello «Regole ed eventi»: le regole («Invece di…»), gli arrivi («Quando il
// giocatore entra in…»), gli eventi a tempo, i demoni e le procedure nominate.
//
// [Studio 1.5] Ogni frase si riapre nel modulo: i costruttori conoscono tutte le forme
// del linguaggio, e una forma che questa versione non conoscesse si riscrive com'era. Il
// pulsante «Nel testo» resta per chi preferisce cambiarla lì.

/** Una frase si riapre nel modulo se condizione e conseguenze si possono riscrivere. */
function riapribile(cond: Rule['condition'], cons: RuleConsequence[][]): boolean {
  return condRepresentable(cond) && cons.every((lista) => lista.every(conseqRepresentable))
}

/** Le code di un ramo, come stanno nel testo: «e poi dire "…"» e «e basta». */
function CodaRamo({ thenSay, stops }: { thenSay?: string | null; stops?: boolean }): JSX.Element | null {
  if (!thenSay && !stops) return null
  return (
    <>
      {thenSay && <div className="rule-say">poi di’ “{thenSay}”</div>}
      {stops && (
        <div className="rule-then">
          <span className="rule-chip" title="La regola ferma l’azione: dopo di lei non succede altro">
            e basta
          </span>
        </div>
      )}
    </>
  )
}

/** Il testo e le conseguenze di un ramo. Un ramo senza «dire» scatta in silenzio. */
function Esito({ response, consequences }: { response: string; consequences: RuleConsequence[] }): JSX.Element {
  return (
    <>
      {response ? <div className="rule-say">di’ “{response}”</div> : <div className="rule-when">(in silenzio)</div>}
      {consequences.length > 0 && (
        <ul className="rule-then" aria-label="Conseguenze">
          {consequences.map((c, j) => (
            <li key={j} className="rule-chip">
              {conseqText(c)}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/** I due pulsanti di una scheda: «Modifica» (o «Nel testo») ed «Elimina». */
function Azioni({
  span,
  modificabile,
  nome,
  onModifica,
  onElimina
}: {
  span: OutlineSpan | null
  modificabile: boolean
  /** «questa regola», «questo evento»… per i nomi dei pulsanti. */
  nome: string
  onModifica: () => void
  onElimina: () => void
}): JSX.Element | null {
  const requestReveal = useStudio((s) => s.requestReveal)
  if (!span) {
    return (
      <span className="rule-global" title="Non trovo la frase nel testo: si cambia lì">
        (solo nel testo)
      </span>
    )
  }
  return (
    <>
      {modificabile ? (
        <button className="btn btn-quieto btn-piccolo" onClick={onModifica} aria-label={`Modifica ${nome}`}>
          <IconaMatita />
          Modifica
        </button>
      ) : (
        <button className="btn btn-quieto btn-piccolo" aria-label={`Apri ${nome} nel testo`} onClick={() => requestReveal(span.file, span.line, 1)}>
          <IconaMatita />
          Nel testo
        </button>
      )}
      <button className="btn-icona" aria-label={`Elimina ${nome}`} title={`Elimina ${nome}`} onClick={onElimina}>
        <IconaChiudi />
      </button>
    </>
  )
}

type InModifica =
  | { tipo: 'nuova'; iniziale?: 'rule' | 'event' | 'demon' | 'arrival' }
  | { tipo: 'regola'; rule: Rule; span: OutlineSpan | null }
  | { tipo: 'evento'; event: GameEvent; span: OutlineSpan | null }
  | { tipo: 'demone'; demon: Demon; span: OutlineSpan | null }
  | { tipo: 'arrivo'; arrival: Arrival; span: OutlineSpan | null }

export default function RulesEditor(): JSX.Element {
  const rules = useStudio((s) => s.rules)
  const loading = useStudio((s) => s.rulesLoading)
  const loadRules = useStudio((s) => s.loadRules)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const isFav = useStudio((s) => !!s.activePath?.toLowerCase().endsWith('.fav'))
  const [editing, setEditing] = useState<InModifica | null>(null)
  // [1.6.0 / C1] La modale delle procedure (null = chiusa; proc=null = creazione).
  const [editingProc, setEditingProc] = useState<{ proc: ProcedureDef | null; span: OutlineSpan | null } | null>(null)

  if (!isFav) return <NonPronto cosa="le regole" stato="nessun-file" />
  if (!rules) return <NonPronto cosa="le regole" stato={loading ? 'carico' : 'vuoto'} onRiprova={() => void loadRules()} />
  if (!rules.ok) return <NonPronto cosa="le regole" stato="errori" onRiprova={() => void loadRules()} />

  const { rules: regole, events, demons } = rules
  const arrivi = rules.arrivals ?? []
  const procedures = rules.procedures ?? []
  const nulla = regole.length + events.length + demons.length + arrivi.length + procedures.length === 0

  return (
    <div className="ruled">
      <div className="pannello-testa">
        <h2 className="pannello-titolo">
          Regole <span className="elenco-conto">{regole.length}</span>
          <span className="pannello-sep" aria-hidden="true">
            ·
          </span>
          Arrivi <span className="elenco-conto">{arrivi.length}</span>
          <span className="pannello-sep" aria-hidden="true">
            ·
          </span>
          Eventi <span className="elenco-conto">{events.length}</span>
          <span className="pannello-sep" aria-hidden="true">
            ·
          </span>
          Demoni <span className="elenco-conto">{demons.length}</span>
          <span className="pannello-sep" aria-hidden="true">
            ·
          </span>
          Procedure <span className="elenco-conto">{procedures.length}</span>
        </h2>
        <button className="btn-icona" aria-label="Rileggi le regole" title="Rileggi" onClick={() => void loadRules()}>
          <IconaAggiorna />
        </button>
        <button
          className="btn btn-quieto btn-piccolo"
          title="Una procedura raccoglie più conseguenze sotto un nome, da richiamare con «esegui»"
          onClick={() => setEditingProc({ proc: null, span: null })}
        >
          <IconaPiu size={15} />
          Nuova procedura
        </button>
        <button className="btn btn-accento btn-piccolo" onClick={() => setEditing({ tipo: 'nuova' })}>
          <IconaPiu size={15} />
          Nuova regola
        </button>
      </div>

      {editing && (
        <RuleForm
          menu={rules.menu}
          rule={editing.tipo === 'regola' ? editing.rule : null}
          event={editing.tipo === 'evento' ? editing.event : null}
          demon={editing.tipo === 'demone' ? editing.demon : null}
          arrival={editing.tipo === 'arrivo' ? editing.arrival : null}
          span={editing.tipo === 'nuova' ? null : editing.span}
          tipoIniziale={editing.tipo === 'nuova' ? editing.iniziale : undefined}
          onDone={() => setEditing(null)}
        />
      )}

      {editingProc && (
        <ProcedureForm
          menu={rules.menu}
          proc={editingProc.proc}
          span={editingProc.span}
          nomiUsati={procedures.map((p) => p.name)}
          onDone={() => setEditingProc(null)}
        />
      )}

      <div className="ruled-body">
        {nulla && (
          <Vuoto titolo="Ancora nessuna regola">
            Una regola dice che cosa succede quando il giocatore fa qualcosa: «Invece di apri la porta: …». Creane una con «Nuova regola».
          </Vuoto>
        )}

        {regole.length > 0 && <h3 className="ruled-gruppo">Regole</h3>}
        <ul className="ruled-lista" aria-label="Regole">
          {regole.map((r, i) => (
            <li key={'r' + i} className="rule-card">
              <div className="rule-head">
                <span className={'rule-phase fase-' + (r.phase ?? 'invece')}>
                  {r.phase === 'prima' ? 'prima di' : r.phase === 'dopo' ? 'dopo di' : 'invece di'}
                </span>
                <span className="rule-verb">{(r.verbs && r.verbs.length > 1 ? r.verbs : [r.verb]).join(' oppure ')}</span>
                {r.target ? (
                  <span className="rule-target">
                    {r.target.name}
                    {r.target.prep && r.target.secondaryName ? ` ${r.target.prep} ${r.target.secondaryName}` : ''}
                  </span>
                ) : (
                  <span className="rule-global">(da solo)</span>
                )}
                <Azioni
                  span={r.span}
                  nome={`la regola «${r.verb}»`}
                  modificabile={riapribile(r.condition, [r.consequences, r.otherwise?.consequences ?? []])}
                  onModifica={() => setEditing({ tipo: 'regola', rule: r, span: r.span })}
                  onElimina={() => r.span && void deleteStatement(r.span, 'Regola tolta')}
                />
              </div>
              {r.firstTime && <div className="rule-when">per la prima volta</div>}
              {r.condition && <div className="rule-when">se {condText(r.condition)}</div>}
              <Esito response={r.response} consequences={r.consequences} />
              <CodaRamo thenSay={r.thenSay} stops={r.stops} />
              {r.otherwise && (
                <div className="rule-else">
                  <div className="rule-when">altrimenti</div>
                  <Esito response={r.otherwise.response} consequences={r.otherwise.consequences} />
                  <CodaRamo thenSay={r.otherwise.thenSay} stops={r.otherwise.stops} />
                </div>
              )}
            </li>
          ))}
        </ul>

        {arrivi.length > 0 && <h3 className="ruled-gruppo">Arrivi</h3>}
        <ul className="ruled-lista" aria-label="Arrivi">
          {arrivi.map((a, i) => (
            <li key={'a' + i} className="rule-card event">
              <div className="rule-head">
                <span className="rule-verb">quando entra in</span>
                <span className="rule-target">{a.name}</span>
                {a.firstTime && <span className="rule-global">per la prima volta</span>}
                <Azioni
                  span={a.span}
                  nome={`l’arrivo in ${a.name}`}
                  modificabile={riapribile(a.condition, [a.consequences])}
                  onModifica={() => setEditing({ tipo: 'arrivo', arrival: a, span: a.span })}
                  onElimina={() => a.span && void deleteStatement(a.span, 'Arrivo tolto')}
                />
              </div>
              {a.condition && <div className="rule-when">se {condText(a.condition)}</div>}
              <Esito response={a.response} consequences={a.consequences} />
              <CodaRamo thenSay={a.thenSay} />
            </li>
          ))}
        </ul>

        {events.length > 0 && <h3 className="ruled-gruppo">Eventi a tempo</h3>}
        <ul className="ruled-lista" aria-label="Eventi a tempo">
          {events.map((e, i) => (
            <li key={'e' + i} className="rule-card event">
              <div className="rule-head">
                <span className="rule-verb">{e.mode === 'al' ? `al turno ${e.n}` : e.n === 1 ? 'a ogni turno' : `ogni ${e.n} turni`}</span>
                <Azioni
                  span={e.span}
                  nome="questo evento"
                  modificabile={riapribile(null, [e.consequences])}
                  onModifica={() => setEditing({ tipo: 'evento', event: e, span: e.span })}
                  onElimina={() => e.span && void deleteStatement(e.span, 'Evento tolto')}
                />
              </div>
              <Esito response={e.response} consequences={e.consequences} />
              <CodaRamo thenSay={e.thenSay} />
            </li>
          ))}
        </ul>

        {demons.length > 0 && <h3 className="ruled-gruppo">Demoni</h3>}
        <ul className="ruled-lista" aria-label="Demoni">
          {demons.map((d, i) => (
            <li key={'d' + i} className="rule-card demon">
              <div className="rule-head">
                <span className="rule-verb">
                  {d.mode === 'ogni' ? 'ogni turno se' : d.mode === 'dopo' ? `${d.n ?? 0} ${d.n === 1 ? 'turno' : 'turni'} dopo che` : 'quando diventa vero'}
                </span>
                {d.condition && <span className="rule-target">{condText(d.condition)}</span>}
                {d.firstTime && <span className="rule-global">per la prima volta</span>}
                <Azioni
                  span={d.span}
                  nome="questo demone"
                  modificabile={riapribile(d.condition, [d.consequences])}
                  onModifica={() => setEditing({ tipo: 'demone', demon: d, span: d.span })}
                  onElimina={() => d.span && void deleteStatement(d.span, 'Demone tolto')}
                />
              </div>
              <Esito response={d.response} consequences={d.consequences} />
              <CodaRamo thenSay={d.thenSay} />
            </li>
          ))}
        </ul>

        {procedures.length > 0 && <h3 className="ruled-gruppo">Procedure</h3>}
        <ul className="ruled-lista" aria-label="Procedure">
          {procedures.map((p, i) => (
            <li key={'p' + i} className="rule-card procedura">
              <div className="rule-head">
                <span className="rule-verb">procedura</span>
                <span className="rule-target">{p.name}</span>
                <Azioni
                  span={p.span}
                  nome={`la procedura «${p.name}»`}
                  modificabile={p.consequences.every(conseqRepresentable)}
                  onModifica={() => setEditingProc({ proc: p, span: p.span })}
                  onElimina={() => p.span && void deleteStatement(p.span, `Procedura «${p.name}» tolta`)}
                />
              </div>
              <ul className="rule-then" aria-label="Che cosa fa">
                {p.consequences.map((c, j) => (
                  <li key={j} className="rule-chip">
                    {conseqText(c)}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// [1.6.0 / C1] La modale per creare/riscrivere una procedura nominata: un nome e una
// catena di conseguenze (lo stesso builder delle regole). «esegui <procedura>» può
// richiamarne un'altra. Round-trip via l'op procedure_def (sostituisce lo span).
function ProcedureForm({
  menu,
  proc,
  span,
  nomiUsati,
  onDone
}: {
  menu: RulesMenu
  proc: ProcedureDef | null
  span: OutlineSpan | null
  nomiUsati: string[]
  onDone: () => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const inModifica = !!proc
  const [nome, setNome] = useState(proc?.name ?? '')
  const [toccato, setToccato] = useState(false)
  const [cons, setCons] = useState<RuleConsequence[]>(arricchisciCons(proc?.consequences ?? [], menu))

  const nomeNorm = nome.trim().toLowerCase()
  // In creazione il nome dev'essere libero; in modifica è fisso (così gli «esegui» non si rompono).
  const nomeLibero = inModifica || (!!nomeNorm && !nomiUsati.map((n) => n.toLowerCase()).includes(nomeNorm))
  const valido = nome.trim().length > 0 && cons.length > 0 && nomeLibero && cons.every(conseguenzaCompleta)

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido) return
    if (await applyStatement({ op: 'procedure_def', name: nome.trim(), consequences: cons }, span ?? undefined)) onDone()
  }

  return (
    <Finestra
      titolo={inModifica ? 'Modifica la procedura' : 'Una procedura nuova'}
      sottotitolo="Una procedura raccoglie più conseguenze sotto un nome; le regole la richiamano con «esegui»."
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {inModifica ? 'Scrivi la procedura' : 'Crea la procedura'}
          </button>
        </>
      }
    >
      <div className="modulo">
        <div className="objed-field">
          <label htmlFor="proc-nome">Nome</label>
          <input
            id="proc-nome"
            autoFocus={!inModifica}
            value={nome}
            disabled={inModifica}
            aria-invalid={toccato && !nomeLibero}
            aria-describedby="proc-nome-nota"
            placeholder="es. riposa un poco"
            onChange={(e) => {
              setNome(e.target.value)
              setToccato(true)
            }}
          />
          {inModifica ? (
            <p className="aiuto" id="proc-nome-nota">
              Il nome non si cambia qui: rinominarlo scollegherebbe gli «esegui» che lo citano.
            </p>
          ) : (
            <p className="errore-campo" id="proc-nome-nota" role={!nomeLibero && nomeNorm ? 'alert' : undefined}>
              {!nomeLibero && nomeNorm ? 'Esiste già una procedura con questo nome.' : ''}
            </p>
          )}
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id="proc-cons">
            Fai questo… (almeno una conseguenza)
          </span>
          <div role="group" aria-labelledby="proc-cons">
            <Conseguenze cons={cons} menu={menu} onChange={setCons} />
          </div>
        </div>
      </div>
    </Finestra>
  )
}
