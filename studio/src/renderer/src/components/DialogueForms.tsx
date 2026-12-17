import { useId, useState } from 'react'
import { useInVolo } from '../utils/invio'
import { useStudio } from '../store'
import type {
  DialoguesMenu,
  DialogueNode,
  DialogueLine,
  DialogueOptionView,
  DialogueTopic,
  RuleCondition,
  RuleConsequence,
  SerializeSpec,
  OutlineSpan
} from '../../../shared/protocol'
import { Condizione, Conseguenze, arricchisciCons, comeGruppo, semplifica, condizioneCompleta, conseguenzaCompleta } from './logicBuilder'
import Finestra from './Finestra'
import { IconaChiudi } from './Icone'

// === Modale: crea un NODO di dialogo (battuta) o ne modifica la battuta =========
// In creazione genera, in un solo blocco: l'eventuale «X è un personaggio.», la
// battuta «X al nodo "n" dice "…".» e, se spuntato, «Il dialogo di X comincia con
// "n".». In modifica sostituisce solo la frase della battuta (lineSpan).

export function DialogueNodeForm({ menu, node, onDone }: { menu: DialoguesMenu; node?: DialogueNode | null; onDone: () => void }): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const appendStatements = useStudio((s) => s.appendStatements)
  const inModifica = !!node
  const id = useId()

  const npcIds = new Set(menu.npcs.map((n) => n.id))
  const defaultSpeaker = node?.speaker?.id ?? menu.npcs[0]?.id ?? menu.objects[0]?.id ?? ''
  const [speakerId, setSpeakerId] = useState(defaultSpeaker)
  const [label, setLabel] = useState(node?.label ?? '')
  const [line, setLine] = useState(node?.line ?? '')
  const [entry, setEntry] = useState(false)

  const speakerObj = menu.objects.find((o) => o.id === speakerId)
  const speakerName = node?.speaker?.name ?? speakerObj?.name ?? ''
  const isNpc = inModifica ? true : npcIds.has(speakerId)
  const etichettaUsata = !inModifica && menu.nodeLabels.includes(label.trim())

  const valido = speakerName.trim().length > 0 && label.trim().length > 0 && line.trim().length > 0 && !etichettaUsata

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido) return
    if (inModifica && node?.lineSpan) {
      if (await applyStatement({ op: 'node_line', speaker: speakerName, node: node.label, line: line.trim() }, node.lineSpan)) onDone()
      return
    }
    const specs: SerializeSpec[] = []
    if (!isNpc) specs.push({ op: 'npc_decl', name: speakerName })
    specs.push({ op: 'node_line', speaker: speakerName, node: label.trim(), line: line.trim() })
    if (entry) specs.push({ op: 'dialogue_start', name: speakerName, node: label.trim() })
    if (await appendStatements(specs)) onDone()
  }

  return (
    <Finestra
      titolo={inModifica ? 'Modifica la battuta' : 'Un nodo di dialogo nuovo'}
      sottotitolo="Un nodo è un momento della conversazione: chi parla, che cosa dice, e poi le risposte del giocatore."
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {inModifica ? 'Scrivi la battuta' : 'Crea il nodo'}
          </button>
        </>
      }
    >
      <div className="modulo">
        <div className="objed-field">
          <label htmlFor={id + '-chi'}>Chi parla (personaggio)</label>
          {menu.objects.length === 0 ? (
            <span className="nota-riquadro">crea prima un personaggio (sezione «Personaggi»)</span>
          ) : inModifica ? (
            <input id={id + '-chi'} type="text" value={speakerName} disabled />
          ) : (
            <>
              <select id={id + '-chi'} value={speakerId} onChange={(e) => setSpeakerId(e.target.value)}>
                {menu.npcs.length > 0 && (
                  <optgroup label="Personaggi">
                    {menu.npcs.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Altri oggetti (li rende personaggi)">
                  {menu.objects
                    .filter((o) => !npcIds.has(o.id))
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name}
                      </option>
                    ))}
                </optgroup>
              </select>
              {!isNpc && speakerName && <p className="aiuto">«{speakerName}» diventerà un personaggio (verrà aggiunto «è un personaggio»).</p>}
            </>
          )}
        </div>

        <div className="objed-field">
          <label htmlFor={id + '-etichetta'}>Etichetta del nodo (un nome breve, lo scegli tu)</label>
          {inModifica ? (
            <input id={id + '-etichetta'} type="text" value={label} disabled />
          ) : (
            <input
              id={id + '-etichetta'}
              type="text"
              placeholder="es. accoglienza"
              value={label}
              aria-invalid={etichettaUsata}
              aria-describedby={id + '-etichetta-nota'}
              onChange={(e) => setLabel(e.target.value)}
            />
          )}
          <p className="errore-campo" id={id + '-etichetta-nota'} role={etichettaUsata ? 'alert' : undefined}>
            {etichettaUsata ? 'C’è già un nodo con questa etichetta: per aggiungergli una battuta usa il nodo stesso.' : ''}
          </p>
        </div>

        <div className="objed-field">
          <label htmlFor={id + '-battuta'}>Battuta (cosa dice il personaggio a questo nodo)</label>
          <textarea id={id + '-battuta'} rows={3} placeholder="es. Cosa diavolo vuoi?" value={line} onChange={(e) => setLine(e.target.value)} />
        </div>

        {!inModifica && (
          <label className="spunta" title="Il nodo da cui comincia la conversazione">
            <input type="checkbox" checked={entry} onChange={(e) => setEntry(e.target.checked)} />
            <span>Il dialogo comincia qui (quando il giocatore scrive «parla con {speakerName || '…'}»)</span>
          </label>
        )}
      </div>
    </Finestra>
  )
}

// === Modale: una BATTUTA CON UNA CONDIZIONE ======================================
// «X al nodo "n" dice "…" se COND.»: la prima battuta con la condizione vera vince, la
// battuta senza condizione fa da ripiego. Si crea, si riscrive (span) o si toglie.

export function DialogueLineForm({
  menu,
  node,
  line,
  onDone
}: {
  menu: DialoguesMenu
  node: DialogueNode
  /** null = una battuta nuova per questo nodo. */
  line: DialogueLine | null
  onDone: () => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const id = useId()
  const chi = line?.speaker ?? node.speaker
  const [testo, setTesto] = useState(line?.text ?? '')
  const [condition, setCondition] = useState<RuleCondition | null>(line?.condition ? comeGruppo(line.condition) : null)
  const valido = !!chi && testo.trim().length > 0 && condition !== null && condizioneCompleta(condition)

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido || !chi) return
    if (await applyStatement(
      { op: 'node_line', speaker: chi.name, node: node.label, line: testo.trim(), condition: semplifica(condition) },
      line?.span ?? undefined
    )) onDone()
  }

  return (
    <Finestra
      titolo={line ? 'Modifica la battuta con una condizione' : 'Una battuta con una condizione'}
      sottotitolo={`Al nodo «${node.label}» ${chi?.name ?? ''} dice questa battuta solo quando la condizione è vera; altrimenti dice quella di sempre.`}
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {line ? 'Scrivi la battuta' : 'Aggiungi la battuta'}
          </button>
        </>
      }
    >
      <div className="modulo">
        <div className="objed-field">
          <label htmlFor={id + '-testo'}>La battuta</label>
          <textarea id={id + '-testo'} rows={3} placeholder="es. Ancora tu?" value={testo} onChange={(e) => setTesto(e.target.value)} />
        </div>
        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-cond'}>
            Quando la dice (serve una condizione)
          </span>
          <div role="group" aria-labelledby={id + '-cond'}>
            <Condizione condition={condition} menu={menu} onChange={setCondition} />
          </div>
        </div>
      </div>
    </Finestra>
  )
}

// === Modale: crea o modifica una OPZIONE del giocatore =========================
// Genera «Al nodo "n" l'opzione "t" [se …] conduce al nodo "d" | chiude il dialogo
// [e adesso …].». Condizione e conseguenze riusano i costruttori condivisi.

export function DialogueOptionForm({
  menu,
  nodeLabel,
  option,
  span,
  onDone
}: {
  menu: DialoguesMenu
  nodeLabel: string
  option?: DialogueOptionView | null
  span?: OutlineSpan | null
  onDone: () => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const id = useId()
  const inModifica = !!option
  const [text, setText] = useState(option?.text ?? '')
  const [outcome, setOutcome] = useState<'conduce' | 'chiude'>(option?.outcome ?? 'chiude')
  const [dest, setDest] = useState(option?.dest ?? menu.nodeLabels[0] ?? '')
  const [condition, setCondition] = useState<RuleCondition | null>(option?.condition ? comeGruppo(option.condition) : null)
  const [cons, setCons] = useState<RuleConsequence[]>(option ? arricchisciCons(option.consequences, menu) : [])

  const valido =
    text.trim().length > 0 &&
    (outcome === 'chiude' || dest.trim().length > 0) &&
    condizioneCompleta(condition) &&
    cons.every(conseguenzaCompleta)

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido) return
    const spec: SerializeSpec = {
      op: 'dialogue_option',
      node: nodeLabel,
      text: text.trim(),
      condition: semplifica(condition),
      outcome,
      dest: outcome === 'conduce' ? dest.trim() : undefined,
      consequences: cons
    }
    if (await applyStatement(spec, span ?? undefined)) onDone()
  }

  return (
    <Finestra
      titolo={inModifica ? 'Modifica la risposta' : 'Una risposta nuova'}
      sottotitolo={`Al nodo «${nodeLabel}»: che cosa può dire il giocatore, e che cosa succede dopo.`}
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {inModifica ? 'Scrivi la risposta' : 'Crea la risposta'}
          </button>
        </>
      }
    >
      <div className="modulo">
        <div className="objed-field">
          <label htmlFor={id + '-testo'}>Testo dell’opzione (cosa può scegliere il giocatore)</label>
          <input id={id + '-testo'} type="text" placeholder="es. Vorrei un aumento." value={text} onChange={(e) => setText(e.target.value)} />
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-esito'}>
            Cosa fa questa scelta
          </span>
          <div className="objed-seg" role="radiogroup" aria-labelledby={id + '-esito'}>
            <button role="radio" aria-checked={outcome === 'chiude'} className={outcome === 'chiude' ? 'on' : ''} onClick={() => setOutcome('chiude')}>
              chiude il dialogo
            </button>
            <button role="radio" aria-checked={outcome === 'conduce'} className={outcome === 'conduce' ? 'on' : ''} onClick={() => setOutcome('conduce')}>
              porta a un altro nodo
            </button>
          </div>
          {outcome === 'conduce' && (
            <div className="ruleform-when">
              <label className="cons-arrow" htmlFor={id + '-dest'}>
                → nodo
              </label>
              <input id={id + '-dest'} type="text" list="dlg-node-labels" placeholder="etichetta del nodo (anche nuova)" value={dest} onChange={(e) => setDest(e.target.value)} />
            </div>
          )}
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-cond'}>
            Solo se… (una condizione, se vuoi)
          </span>
          <div role="group" aria-labelledby={id + '-cond'}>
            <Condizione condition={condition} menu={menu} onChange={setCondition} />
          </div>
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-cons'}>
            Fai questo… (conseguenze, se vuoi)
          </span>
          <div role="group" aria-labelledby={id + '-cons'}>
            <Conseguenze cons={cons} menu={menu} onChange={setCons} />
          </div>
        </div>
      </div>
    </Finestra>
  )
}

// === Modale: un ARGOMENTO di conversazione ======================================
// «Se chiedi a X di "chiave" [oppure "…"] [se COND]: dire "…" [e adesso …].». Il
// giocatore scrive «chiedi a X della chiave»; vince il primo argomento la cui
// condizione è vera.

export function DialogueTopicForm({
  menu,
  topic,
  onDone
}: {
  menu: DialoguesMenu
  /** null = un argomento nuovo. */
  topic: DialogueTopic | null
  onDone: () => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const id = useId()
  const personaggi = menu.objects.filter((o) => o.kind === 'personaggio')
  const [npc, setNpc] = useState(topic?.npc ?? personaggi[0]?.id ?? '')
  const [chiavi, setChiavi] = useState<string[]>(topic?.keys ?? [])
  const [nuovaChiave, setNuovaChiave] = useState('')
  const [condition, setCondition] = useState<RuleCondition | null>(topic?.condition ? comeGruppo(topic.condition) : null)
  const [risposta, setRisposta] = useState(topic?.response ?? '')
  const [cons, setCons] = useState<RuleConsequence[]>(arricchisciCons(topic?.consequences ?? [], menu))
  const [poi, setPoi] = useState(topic?.thenSay ?? '')

  const aggiungiChiave = (): void => {
    const k = nuovaChiave.trim().toLowerCase()
    if (k && !chiavi.includes(k)) setChiavi([...chiavi, k])
    setNuovaChiave('')
  }
  const nomeNpc = personaggi.find((p) => p.id === npc)?.name ?? topic?.npcName ?? ''
  const valido =
    !!nomeNpc &&
    chiavi.length > 0 &&
    (risposta.trim().length > 0 || cons.length > 0) &&
    condizioneCompleta(condition) &&
    cons.every(conseguenzaCompleta)

  const [inVolo, esegui] = useInVolo()
  const salva = async (): Promise<void> => {
    if (!valido) return
    if (await applyStatement(
      {
        op: 'topic',
        npcName: nomeNpc,
        keys: chiavi,
        condition: semplifica(condition),
        response: risposta.trim(),
        consequences: cons,
        thenSay: poi.trim() ? poi.trim() : null,
        lead: topic?.lead ?? null
      },
      topic?.span ?? undefined
    )) onDone()
  }

  return (
    <Finestra
      titolo={topic ? 'Modifica l’argomento' : 'Un argomento di conversazione'}
      sottotitolo="Il giocatore scrive «chiedi a … di …»: se usa una di queste parole, il personaggio risponde così."
      onChiudi={onDone}
      larga
      azioni={
        <>
          <button className="btn btn-quieto" onClick={onDone}>
            Annulla
          </button>
          <button className="btn btn-primario" disabled={!valido || inVolo} aria-busy={inVolo} onClick={() => esegui(salva)}>
            {topic ? 'Scrivi l’argomento' : 'Crea l’argomento'}
          </button>
        </>
      }
    >
      <div className="modulo">
        <div className="objed-field">
          <label htmlFor={id + '-npc'}>A chi si chiede</label>
          {personaggi.length === 0 ? (
            <span className="nota-riquadro">crea prima un personaggio (sezione «Personaggi»)</span>
          ) : (
            <select id={id + '-npc'} value={npc} onChange={(e) => setNpc(e.target.value)}>
              {!personaggi.some((p) => p.id === npc) && npc && <option value={npc}>{nomeNpc}</option>}
              {personaggi.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-chiavi'}>
            Le parole su cui si chiede (almeno una)
          </span>
          <ul className="gettoni" aria-labelledby={id + '-chiavi'}>
            {chiavi.length === 0 && <li className="gettoni-vuoto">nessuna</li>}
            {chiavi.map((k) => (
              <li key={k} className="gettone">
                {k}
                <button aria-label={`Togli la parola ${k}`} title="Togli" onClick={() => setChiavi(chiavi.filter((x) => x !== k))}>
                  <IconaChiudi size={13} />
                </button>
              </li>
            ))}
          </ul>
          <div className="objed-add">
            <input
              type="text"
              aria-label="Una parola nuova"
              placeholder="es. chiave"
              value={nuovaChiave}
              onChange={(e) => setNuovaChiave(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && aggiungiChiave()}
            />
            <button className="btn btn-quieto btn-piccolo" disabled={!nuovaChiave.trim()} onClick={aggiungiChiave}>
              + parola
            </button>
          </div>
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-cond'}>
            Solo se… (una condizione, se vuoi)
          </span>
          <div role="group" aria-labelledby={id + '-cond'}>
            <Condizione condition={condition} menu={menu} onChange={setCondition} />
          </div>
        </div>

        <div className="objed-field">
          <label htmlFor={id + '-risposta'}>Che cosa risponde</label>
          <textarea id={id + '-risposta'} rows={3} placeholder="es. La chiave? L’ha presa il custode." value={risposta} onChange={(e) => setRisposta(e.target.value)} />
        </div>

        <div className="objed-field">
          <span className="etichetta-gruppo" id={id + '-cons'}>
            Fai questo… (conseguenze, se vuoi)
          </span>
          <div role="group" aria-labelledby={id + '-cons'}>
            <Conseguenze cons={cons} menu={menu} onChange={setCons} />
          </div>
        </div>

        <div className="objed-field">
          <label htmlFor={id + '-poi'}>E poi di’… (se vuoi: dopo le conseguenze)</label>
          <textarea id={id + '-poi'} rows={2} value={poi} onChange={(e) => setPoi(e.target.value)} />
        </div>
      </div>
    </Finestra>
  )
}
