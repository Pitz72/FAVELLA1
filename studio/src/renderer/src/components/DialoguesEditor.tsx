import { useEffect, useState } from 'react'
import { useStudio } from '../store'
import type { DialoguesMenu, DialogueNode, DialogueLine, DialogueOptionView, DialogueTopic, SerializeSpec, OutlineSpan } from '../../../shared/protocol'
import { DialogueNodeForm, DialogueOptionForm, DialogueLineForm, DialogueTopicForm } from './DialogueForms'
import { condText, conseqText, condRepresentable, conseqRepresentable } from './logicBuilder'
import { NonPronto, Vuoto } from './Elenco'
import { IconaAggiorna, IconaCestino, IconaChiudi, IconaIngranaggio, IconaMatita, IconaPersona, IconaPiu, IconaStella } from './Icone'

// Un'opzione si modifica sul posto se l'editor sa riscriverla (dal sidecar 0.16 sempre,
// salvo forme che questa versione di Studio non conosce e che non portano il loro testo).
function optionRepresentable(o: DialogueOptionView): boolean {
  return condRepresentable(o.condition) && o.consequences.every(conseqRepresentable)
}

// Costruisce la frase-opzione completa, sovrascrivendo solo i campi indicati
// (così l'editing inline di testo/esito NON perde condizione e conseguenze).
function optionSpec(
  o: DialogueOptionView,
  nodeLabel: string,
  ov: { text?: string; outcome?: 'conduce' | 'chiude'; dest?: string }
): SerializeSpec {
  const outcome = ov.outcome ?? o.outcome
  return {
    op: 'dialogue_option',
    node: nodeLabel,
    text: (ov.text ?? o.text).trim(),
    condition: o.condition,
    outcome,
    dest: outcome === 'conduce' ? (ov.dest ?? o.dest ?? '').trim() : undefined,
    consequences: o.consequences
  }
}

// === Riga di una RISPOSTA (opzione), editabile in-place ========================

function OptionRow({
  option,
  nodeLabel,
  menu,
  onAdvanced
}: {
  option: DialogueOptionView
  nodeLabel: string
  menu: DialoguesMenu
  onAdvanced: (o: DialogueOptionView) => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const requestReveal = useStudio((s) => s.requestReveal)
  const [text, setText] = useState(option.text)
  useEffect(() => setText(option.text), [option.text])
  // [Studio 1.2] La destinazione si scrive nel testo quando si lascia il campo (o con
  // Invio), non a ogni tasto: prima «accoglienza» erano undici riscritture del file, e a
  // metà parola la frase poteva essere sbagliata.
  const [dest, setDest] = useState(option.dest ?? '')
  useEffect(() => setDest(option.dest ?? ''), [option.dest])
  const salvaDest = (): void => {
    const d = dest.trim()
    if (d && d !== (option.dest ?? '')) salva({ outcome: 'conduce', dest: d })
    else setDest(option.dest ?? '')
  }

  const editable = optionRepresentable(option)
  const span = option.span ?? undefined

  // [Studio 1.5] La frase si costruisce dalle BOZZE (il testo e il nodo che si stanno
  // scrivendo), non dalla risposta com'era: prima un clic su «chiude» subito dopo aver
  // cambiato il testo riscriveva il testo vecchio sopra quello nuovo.
  const bozzaTesto = text.trim() || option.text
  const salva = (ov: { text?: string; outcome?: 'conduce' | 'chiude'; dest?: string }): void => {
    void applyStatement(optionSpec(option, nodeLabel, { text: bozzaTesto, ...ov }), span)
  }
  // Il clic sui pulsanti non toglie il fuoco al campo del testo: niente scrittura «al
  // lasciare il campo» in corsa con quella del pulsante (che porta già le bozze).
  const tieniFuoco = (e: React.MouseEvent): void => e.preventDefault()

  if (!editable) {
    return (
      <div className="dlg-opt-row">
        <span className="dlg-opt-text">› “{option.text}”</span>
        {option.condition && <span className="dlg-opt-if">se {condText(option.condition)}</span>}
        <span className="dlg-opt-outcome">
          {option.outcome === 'chiude' ? 'chiude' : `→ ${option.dest ?? '?'}`}
        </span>
        {option.consequences.map((c, k) => (
          <span key={k} className="rule-chip">
            {conseqText(c)}
          </span>
        ))}
        {span && (
          <button
            className="btn btn-quieto btn-piccolo"
            title="Troppo complessa per l’editor: modificala nel testo"
            onClick={() => requestReveal(span.file, span.line, 1)}
          >
            <IconaMatita />
            Nel testo
          </button>
        )}
        {span && (
          <button className="btn-icona" aria-label="Togli la risposta" title="Togli la risposta" onClick={() => void deleteStatement(span, 'Risposta tolta')}>
            <IconaChiudi />
          </button>
        )}
      </div>
    )
  }

  return (
    <div className="dlg-opt-row">
      <span className="dlg-bullet">›</span>
      <input
        className="dlg-opt-input"
        type="text"
        aria-label="Il testo della risposta"
        value={text}
        placeholder="testo della risposta"
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text.trim() && text.trim() !== option.text) salva({ text: text.trim() })
          else setText(option.text)
        }}
      />
      <div className="objed-seg dlg-opt-esito" role="radiogroup" aria-label="Che cosa fa la risposta">
        <button
          role="radio"
          aria-checked={option.outcome === 'chiude'}
          className={option.outcome === 'chiude' ? 'on' : ''}
          onMouseDown={tieniFuoco}
          onClick={() => option.outcome !== 'chiude' && salva({ outcome: 'chiude' })}
        >
          chiude
        </button>
        <button
          role="radio"
          aria-checked={option.outcome === 'conduce'}
          className={option.outcome === 'conduce' ? 'on' : ''}
          onMouseDown={tieniFuoco}
          onClick={() =>
            option.outcome !== 'conduce' &&
            salva({ outcome: 'conduce', dest: option.dest ?? menu.nodeLabels[0] ?? '' })
          }
        >
          → nodo
        </button>
      </div>
      {option.outcome === 'conduce' && (
        <>
          <input
            className="dlg-opt-dest"
            type="text"
            list="dlg-node-labels"
            aria-label="Il nodo dove porta la risposta"
            value={dest}
            placeholder="nodo (anche nuovo)"
            onChange={(e) => setDest(e.target.value)}
            onBlur={salvaDest}
            onKeyDown={(e) => {
              if (e.key === 'Enter') salvaDest()
              if (e.key === 'Escape') setDest(option.dest ?? '')
            }}
          />
        </>
      )}
      {(option.condition || option.consequences.length > 0) && (
        <span className="dlg-opt-adv-summary">
          {option.condition && <span className="dlg-opt-if">se {condText(option.condition)}</span>}
          {option.consequences.map((c, k) => (
            <span key={k} className="rule-chip">
              {conseqText(c)}
            </span>
          ))}
        </span>
      )}
      <button
        className="btn-icona"
        aria-label="Condizione e conseguenze"
        title="Condizione e conseguenze"
        onMouseDown={tieniFuoco}
        onClick={() => onAdvanced({ ...option, text: bozzaTesto, dest: option.outcome === 'conduce' ? dest.trim() || option.dest : option.dest })}
      >
        <IconaIngranaggio />
      </button>
      {span && (
        <button className="btn-icona" aria-label="Togli la risposta" title="Togli la risposta" onClick={() => void deleteStatement(span, 'Risposta tolta')}>
          <IconaChiudi />
        </button>
      )}
    </div>
  )
}

// === Scheda di un NODO, editabile in-place =====================================

function NodeCard({
  node,
  menu,
  isEntry,
  npcName,
  npcStartSpan,
  onOption,
  onLine
}: {
  node: DialogueNode
  menu: DialoguesMenu
  isEntry: boolean
  npcName: string | null
  npcStartSpan: OutlineSpan | null
  onOption: (option: DialogueOptionView | null) => void
  /** Apre il modulo di una battuta con una condizione (null = una nuova). */
  onLine: (line: DialogueLine | null) => void
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const appendStatements = useStudio((s) => s.appendStatements)
  const renameDialogueNode = useStudio((s) => s.renameDialogueNode)
  const deleteDialogueNode = useStudio((s) => s.deleteDialogueNode)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const requestReveal = useStudio((s) => s.requestReveal)
  const condizionali = (node.lines ?? []).filter((l) => l.condition !== null || l.conditionText)

  const [line, setLine] = useState(node.line)
  useEffect(() => setLine(node.line), [node.line])
  const [editLabel, setEditLabel] = useState(false)
  const [labelDraft, setLabelDraft] = useState(node.label)
  // Bozza per «aggiungi battuta» quando il nodo esiste solo come destinazione.
  const [newSpeaker, setNewSpeaker] = useState(menu.npcs[0]?.id ?? menu.objects[0]?.id ?? '')
  const [newLine, setNewLine] = useState('')

  const speakerName = node.speaker?.name ?? ''

  const salvaBattuta = (): void => {
    if (node.lineSpan && node.speaker && line.trim() && line !== node.line) {
      void applyStatement(
        { op: 'node_line', speaker: node.speaker.name, node: node.label, line: line.trim() },
        node.lineSpan
      )
    } else if (line !== node.line) {
      setLine(node.line)
    }
  }

  const cambiaSpeaker = async (id: string): Promise<void> => {
    const o = menu.objects.find((x) => x.id === id)
    if (!o || !node.lineSpan) return
    // Se il nuovo speaker non è ancora un personaggio, prima lo promuove (append in
    // fondo → non sposta lo span della battuta), poi riscrive la battuta.
    if (!menu.npcs.some((n) => n.id === id)) await appendStatements([{ op: 'npc_decl', name: o.name }])
    await applyStatement(
      { op: 'node_line', speaker: o.name, node: node.label, line: node.line },
      node.lineSpan
    )
  }

  const confermaRename = (): void => {
    setEditLabel(false)
    if (labelDraft.trim() && labelDraft.trim() !== node.label) {
      void renameDialogueNode(node.label, labelDraft.trim())
    } else {
      setLabelDraft(node.label)
    }
  }

  const toggleEntry = (): void => {
    if (!npcName) return
    void applyStatement(
      { op: 'dialogue_start', name: npcName, node: node.label },
      npcStartSpan ?? undefined
    )
  }

  const aggiungiBattuta = (): void => {
    const o = menu.objects.find((x) => x.id === newSpeaker)
    if (!o || !newLine.trim()) return
    const specs: SerializeSpec[] = []
    if (!menu.npcs.some((n) => n.id === newSpeaker)) specs.push({ op: 'npc_decl', name: o.name })
    specs.push({ op: 'node_line', speaker: o.name, node: node.label, line: newLine.trim() })
    void appendStatements(specs)
    setNewLine('')
  }

  return (
    <div className="dlg-node">
      <div className="dlg-node-head">
        <span className="dlg-node-mark" aria-hidden="true">
          <IconaFumettoPiccolo />
        </span>
        {editLabel ? (
          <input
            className="dlg-label-input"
            type="text"
            aria-label="Il nuovo nome del nodo"
            value={labelDraft}
            autoFocus
            onChange={(e) => setLabelDraft(e.target.value)}
            onBlur={confermaRename}
            onKeyDown={(e) => {
              if (e.key === 'Enter') confermaRename()
              if (e.key === 'Escape') {
                setEditLabel(false)
                setLabelDraft(node.label)
              }
            }}
          />
        ) : (
          <button
            className="dlg-label"
            title="Rinomina il nodo (aggiorna tutti i riferimenti)"
            onClick={() => {
              setLabelDraft(node.label)
              setEditLabel(true)
            }}
          >
            {node.label} <IconaMatita size={14} />
          </button>
        )}

        {node.speaker ? (
          <select
            className="dlg-speaker"
            aria-label="Chi parla"
            value={node.speaker.id}
            title="Chi parla a questo nodo"
            onChange={(e) => void cambiaSpeaker(e.target.value)}
          >
            {menu.objects.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        ) : (
          <span className="rule-global">(senza battuta)</span>
        )}

        {npcName && (
          <button
            className={'btn-icona dlg-star' + (isEntry ? ' attivo' : '')}
            aria-pressed={isEntry}
            aria-label={isEntry ? `Il dialogo di ${npcName} comincia qui` : `Fai cominciare qui il dialogo di ${npcName}`}
            title={isEntry ? `Il dialogo di ${npcName} comincia qui` : `Fai cominciare qui il dialogo di ${npcName}`}
            onClick={toggleEntry}
          >
            <IconaStella piena={isEntry} />
          </button>
        )}

        <button
          className="btn-icona"
          aria-label={`Elimina il nodo ${node.label}`}
          title="Elimina il nodo (la battuta e le risposte)"
          onClick={() => void deleteDialogueNode(node.label)}
        >
          <IconaCestino />
        </button>
      </div>

      {node.lineSpan ? (
        <textarea
          className="dlg-battuta campo-prosa"
          aria-label={`La battuta di ${speakerName || 'chi parla'}`}
          rows={2}
          value={line}
          placeholder="battuta del personaggio"
          onChange={(e) => setLine(e.target.value)}
          onBlur={salvaBattuta}
        />
      ) : (
        <div className="dlg-addline">
          <span className="nota-riquadro">
            {condizionali.length > 0
              ? 'Qui ci sono solo battute con una condizione: aggiungi quella di sempre (detta quando nessuna condizione è vera).'
              : 'Questo nodo è citato ma non ha battuta.'}
          </span>
          <div className="ruleform-when">
            <select aria-label="Chi parla" value={newSpeaker} onChange={(e) => setNewSpeaker(e.target.value)}>
              {menu.objects.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              aria-label="La battuta"
              placeholder="scrivi la battuta…"
              value={newLine}
              onChange={(e) => setNewLine(e.target.value)}
            />
            <button className="btn btn-quieto btn-piccolo" disabled={!newLine.trim()} onClick={aggiungiBattuta}>
              Aggiungi la battuta
            </button>
          </div>
        </div>
      )}

      {(condizionali.length > 0 || node.lineSpan) && (
        <div className="dlg-condizionali">
          {condizionali.map((l, k) => (
            <div key={k} className="dlg-opt-row">
              <span className="dlg-opt-if">se {l.conditionText || '…'}</span>
              <span className="dlg-opt-text">“{l.text}”</span>
              {l.span && condRepresentable(l.condition) ? (
                <button className="btn btn-quieto btn-piccolo" aria-label={`Modifica la battuta «${l.text}»`} onClick={() => onLine(l)}>
                  <IconaMatita />
                  Modifica
                </button>
              ) : (
                l.span && (
                  <button className="btn btn-quieto btn-piccolo" onClick={() => requestReveal(l.span!.file, l.span!.line, 1)}>
                    <IconaMatita />
                    Nel testo
                  </button>
                )
              )}
              {l.span && (
                <button className="btn-icona" aria-label={`Togli la battuta «${l.text}»`} title="Togli questa battuta" onClick={() => void deleteStatement(l.span!, 'Battuta tolta')}>
                  <IconaChiudi />
                </button>
              )}
            </div>
          ))}
          {node.speaker && (
            <button className="btn btn-quieto btn-piccolo" title="Una battuta che il personaggio dice solo quando una condizione è vera" onClick={() => onLine(null)}>
              <IconaPiu size={14} />
              Battuta con una condizione
            </button>
          )}
        </div>
      )}

      <div className="dlg-options">
        {node.options.map((o, j) => (
          <OptionRow
            key={j}
            option={o}
            nodeLabel={node.label}
            menu={menu}
            onAdvanced={(oo) => onOption(oo)}
          />
        ))}
        <button
          className="btn btn-quieto btn-piccolo dlg-add-opt"
          title="Aggiungi una risposta del giocatore"
          onClick={() =>
            void applyStatement({
              op: 'dialogue_option',
              node: node.label,
              text: 'Nuova risposta',
              outcome: 'chiude',
              consequences: []
            })
          }
        >
          <IconaPiu size={14} />
          Risposta
        </button>
      </div>
    </div>
  )
}

function IconaFumettoPiccolo(): JSX.Element {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9A1.5 1.5 0 0 1 19 16.5h-8.5L6 20v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5z" />
    </svg>
  )
}

// === Pannello principale =======================================================

export default function DialoguesEditor(): JSX.Element {
  const dialogues = useStudio((s) => s.dialogues)
  const loading = useStudio((s) => s.dialoguesLoading)
  const loadDialogues = useStudio((s) => s.loadDialogues)
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const isFav = useStudio((s) => !!s.activePath?.toLowerCase().endsWith('.fav'))

  const [nodeModal, setNodeModal] = useState(false)
  const [optionModal, setOptionModal] = useState<{
    nodeLabel: string
    option: DialogueOptionView | null
    span: OutlineSpan | null
  } | null>(null)
  const [promote, setPromote] = useState('')
  const [lineModal, setLineModal] = useState<{ node: DialogueNode; line: DialogueLine | null } | null>(null)
  const [topicModal, setTopicModal] = useState<{ topic: DialogueTopic | null } | null>(null)

  if (!isFav) return <NonPronto cosa="i dialoghi" stato="nessun-file" />
  if (!dialogues) return <NonPronto cosa="i dialoghi" stato={loading ? 'carico' : 'vuoto'} onRiprova={() => void loadDialogues()} />
  if (!dialogues.ok) return <NonPronto cosa="i dialoghi" stato="errori" onRiprova={() => void loadDialogues()} />

  const { npcs, nodes, menu } = dialogues
  const topics = dialogues.topics ?? []
  const npcById = new Map(npcs.map((n) => [n.id, n]))
  const nonNpc = menu.objects.filter((o) => !npcById.has(o.id))

  return (
    <div className="ruled">
      <div className="pannello-testa">
        <h2 className="pannello-titolo">
          Dialoghi <span className="elenco-conto">{nodes.length} nodi</span>
        </h2>
        <button className="btn-icona" aria-label="Rileggi i dialoghi" title="Rileggi" onClick={() => void loadDialogues()}>
          <IconaAggiorna />
        </button>
        <button className="btn btn-accento btn-piccolo" onClick={() => setNodeModal(true)}>
          <IconaPiu size={15} />
          Nuovo nodo
        </button>
      </div>

      <datalist id="dlg-node-labels">
        {menu.nodeLabels.map((l) => (
          <option key={l} value={l} />
        ))}
      </datalist>

      {nodeModal && <DialogueNodeForm menu={menu} onDone={() => setNodeModal(false)} />}
      {optionModal && (
        <DialogueOptionForm
          menu={menu}
          nodeLabel={optionModal.nodeLabel}
          option={optionModal.option}
          span={optionModal.span}
          onDone={() => setOptionModal(null)}
        />
      )}
      {lineModal && <DialogueLineForm menu={menu} node={lineModal.node} line={lineModal.line} onDone={() => setLineModal(null)} />}
      {topicModal && <DialogueTopicForm menu={menu} topic={topicModal.topic} onDone={() => setTopicModal(null)} />}

      <div className="ruled-body">
        {/* ① PERSONAGGI */}
        <h3 className="dlg-section-title">Chi parla</h3>
        {npcs.length === 0 && <p className="nota-riquadro">Nessun personaggio ancora: crealo nella linguetta «Personaggi».</p>}
        {npcs.map((n, i) => (
          <div key={'npc' + i} className="dlg-npc">
            <span className="dlg-npc-name">
              <IconaPersona /> {n.name}
            </span>
            <span className="dlg-opt-outcome">comincia da</span>
            <select
              aria-label={`Il nodo da cui comincia il dialogo di ${n.name}`}
              value={n.startNode ?? ''}
              onChange={(e) =>
                e.target.value &&
                void applyStatement(
                  { op: 'dialogue_start', name: n.name, node: e.target.value },
                  n.startSpan ?? undefined
                )
              }
            >
              <option value="">scegli un nodo…</option>
              {menu.nodeLabels.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            {n.defSpan && (
              <button
                className="btn-icona"
                aria-label={`${n.name} non è più un personaggio`}
                title="Non è più un personaggio (l’oggetto resta)"
                // La frase che lo fa personaggio può essere la SOLA che lo definisce: si
                // riscrive come cosa (prima la si toglieva, e tutte le frasi che lo
                // citavano diventavano errori).
                onClick={() => void applyStatement({ op: 'object_def', name: n.name, kind: 'oggetto' }, n.defSpan)}
              >
                <IconaChiudi />
              </button>
            )}
          </div>
        ))}
        {nonNpc.length > 0 && (
          <div className="ruleform-when dlg-promote">
            <select aria-label="Un oggetto che diventa personaggio" value={promote} onChange={(e) => setPromote(e.target.value)}>
              <option value="">fai parlare un oggetto…</option>
              {nonNpc.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
            <button
              className="btn btn-quieto btn-piccolo"
              disabled={!promote}
              onClick={() => {
                const o = nonNpc.find((x) => x.id === promote)
                if (o) void applyStatement({ op: 'npc_decl', name: o.name })
                setPromote('')
              }}
            >
              Fallo parlare
            </button>
          </div>
        )}

        {/* ② NODI / COPIONE */}
        <h3 className="dlg-section-title">Il copione</h3>
        {nodes.length === 0 && (
          <Vuoto titolo="Nessun nodo di dialogo">Crea il primo con «Nuovo nodo»: chi parla, un nome per il nodo e la prima battuta.</Vuoto>
        )}
        {nodes.map((nd) => {
          const npc = nd.speaker ? npcById.get(nd.speaker.id) : undefined
          return (
            <NodeCard
              key={nd.label}
              node={nd}
              menu={menu}
              isEntry={!!npc && npc.startNode === nd.label}
              npcName={npc?.name ?? null}
              npcStartSpan={npc?.startSpan ?? null}
              onOption={(o) => setOptionModal({ nodeLabel: nd.label, option: o, span: o?.span ?? null })}
              onLine={(l) => setLineModal({ node: nd, line: l })}
            />
          )
        })}

        {/* ③ ARGOMENTI DI CONVERSAZIONE */}
        <div className="dlg-section-testa">
          <h3 className="dlg-section-title">Argomenti («chiedi a … di …»)</h3>
          <button className="btn btn-quieto btn-piccolo" disabled={npcs.length === 0} onClick={() => setTopicModal({ topic: null })}>
            <IconaPiu size={14} />
            Nuovo argomento
          </button>
        </div>
        {topics.length === 0 && (
          <p className="nota-riquadro">
            Nessun argomento. Un argomento risponde a «chiedi a {npcs[0]?.name ?? 'qualcuno'} di …»: accanto ai dialoghi a scelta, non al loro posto.
          </p>
        )}
        <ul className="ruled-lista" aria-label="Argomenti di conversazione">
          {topics.map((t, i) => (
            <li key={'t' + i} className="rule-card">
              <div className="rule-head">
                <span className="rule-verb">chiedi a {t.npcName} di</span>
                <span className="rule-target">{t.keys.map((k) => `«${k}»`).join(' oppure ')}</span>
                {t.span && (
                  <>
                    <button className="btn btn-quieto btn-piccolo" aria-label={`Modifica l’argomento ${t.keys[0] ?? ''}`} onClick={() => setTopicModal({ topic: t })}>
                      <IconaMatita />
                      Modifica
                    </button>
                    <button className="btn-icona" aria-label={`Elimina l’argomento ${t.keys[0] ?? ''}`} title="Elimina questo argomento" onClick={() => void deleteStatement(t.span!, 'Argomento tolto')}>
                      <IconaChiudi />
                    </button>
                  </>
                )}
              </div>
              {t.condition && <div className="rule-when">se {condText(t.condition)}</div>}
              {t.response ? <div className="rule-say">di’ “{t.response}”</div> : <div className="rule-when">(in silenzio)</div>}
              {t.consequences.length > 0 && (
                <ul className="rule-then" aria-label="Conseguenze">
                  {t.consequences.map((c, j) => (
                    <li key={j} className="rule-chip">
                      {conseqText(c)}
                    </li>
                  ))}
                </ul>
              )}
              {t.thenSay && <div className="rule-say">poi di’ “{t.thenSay}”</div>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
