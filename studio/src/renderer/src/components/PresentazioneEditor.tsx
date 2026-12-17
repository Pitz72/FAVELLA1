import { useEffect, useId, useState } from 'react'
import { useInvioUnico } from '../utils/invio'
import { useStudio } from '../store'
import type { StoryField, StorySwitch, OutlineSpan, SerializeSpec } from '../../../shared/protocol'
import { NonPronto, Riquadro } from './Elenco'
import { IconaChiudi, IconaPiu } from './Icone'

// [Studio 1.5] «Presentazione»: come la storia si presenta e parla. Il titolo, l'autore,
// il prologo, l'IFID (l'identificatore per gli archivi di narrativa interattiva), la riga
// di stato, i messaggi del motore che la storia ridefinisce, i testi con un nome e due
// frasi che cambiano il comportamento di tutta la storia. Fino a Studio 1.4 si scrivevano
// solo nel testo. Ogni campo è UNA frase: si scrive quando si lascia il campo (o con
// Invio), si toglie svuotandolo.

type OpTesto = 'title' | 'author' | 'prologue' | 'ifid' | 'status_line'

/** Un campo di testo legato a una frase: la riscrive all'uscita, la toglie se vuoto. */
function CampoFrase({
  etichetta,
  aiuto,
  campo,
  op,
  righe,
  esempio,
  trasforma,
  children
}: {
  etichetta: string
  aiuto: string
  campo: StoryField | null
  op: OpTesto
  righe?: number
  esempio: string
  trasforma?: (v: string) => string
  children?: React.ReactNode
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const id = useId()
  const valore = campo?.value ?? ''
  const [bozza, setBozza] = useState(valore)
  useEffect(() => setBozza(valore), [valore])
  const invia = useInvioUnico(valore)

  const scrivi = (): void => {
    const v = trasforma ? trasforma(bozza.trim()) : bozza.trim()
    if (v === valore) return
    if (v === '') {
      const span = campo?.span
      if (span) invia(v, () => deleteStatement(span, `${etichetta}: tolto`))
      return
    }
    invia(v, () => applyStatement({ op, text: v } as SerializeSpec, campo?.span ?? undefined))
  }

  const comune = {
    id,
    value: bozza,
    placeholder: esempio,
    'aria-describedby': id + '-aiuto',
    onBlur: scrivi
  }
  return (
    <div className="objed-field">
      <label htmlFor={id}>{etichetta}</label>
      {righe && righe > 1 ? (
        <textarea {...comune} className="campo-prosa" rows={righe} onChange={(e) => setBozza(e.target.value)} />
      ) : (
        <input
          {...comune}
          type="text"
          onChange={(e) => setBozza(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') scrivi()
            if (e.key === 'Escape') setBozza(valore)
          }}
        />
      )}
      <p className="aiuto" id={id + '-aiuto'}>
        {aiuto}
      </p>
      {children}
    </div>
  )
}

/** Un interruttore legato a una frase senza parametri: c'è o non c'è. */
function InterruttoreFrase({
  etichetta,
  aiuto,
  stato,
  op
}: {
  etichetta: string
  aiuto: string
  stato: StorySwitch
  op: 'anonymous_exits' | 'demons_end_turn'
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const id = useId()
  const cambia = (acceso: boolean): void => {
    if (acceso) void applyStatement({ op })
    else if (stato.span) void deleteStatement(stato.span, `${etichetta}: tolto`)
  }
  return (
    <div className="objed-field">
      <label className="interruttore">
        <input type="checkbox" role="switch" checked={stato.on} aria-describedby={id} onChange={(e) => cambia(e.target.checked)} />
        <span className="interruttore-binario" aria-hidden="true" />
        <span>{etichetta}</span>
      </label>
      <p className="aiuto" id={id}>
        {aiuto}
      </p>
    </div>
  )
}

/** Un IFID nuovo: un UUID, in maiuscolo come lo vuole il Treaty of Babel. */
function nuovoIfid(): string {
  return crypto.randomUUID().toUpperCase()
}

export default function PresentazioneEditor(): JSX.Element {
  const story = useStudio((s) => s.story)
  const loading = useStudio((s) => s.storyLoading)
  const loadStory = useStudio((s) => s.loadStory)
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const isFav = useStudio((s) => !!s.activePath?.toLowerCase().endsWith('.fav'))

  if (!isFav) return <NonPronto cosa="la presentazione" stato="nessun-file" />
  if (!story) return <NonPronto cosa="la presentazione" stato={loading ? 'carico' : 'vuoto'} onRiprova={() => void loadStory()} />
  if (!story.ok) return <NonPronto cosa="la presentazione" stato="errori" onRiprova={() => void loadStory()} />

  const ridefiniti = new Map(story.messages.map((m) => [m.key, m]))

  return (
    <div className="ruled presentazione">
      <div className="ruled-body">
        <Riquadro titolo="Come si presenta">
          <CampoFrase etichetta="Titolo" aiuto="Compare all’inizio della partita e nella pagina esportata." campo={story.title} op="title" esempio="es. La casa di via Stradivari" />
          <CampoFrase etichetta="Autore" aiuto="Chi ha scritto la storia." campo={story.author} op="author" esempio="es. Simone Pizzi" />
          <CampoFrase
            etichetta="Prologo"
            aiuto="Il testo che si legge prima della prima stanza."
            campo={story.prologue}
            op="prologue"
            righe={4}
            esempio="es. È notte. La pioggia batte sui vetri…"
          />
        </Riquadro>

        <Riquadro titolo="Mentre si gioca">
          <CampoFrase
            etichetta="Riga di stato"
            aiuto="Una riga sempre in vista sopra il racconto. Si può usare [nome] per mostrare uno stato o un contatore, e [luogo] per la stanza."
            campo={story.statusLine}
            op="status_line"
            esempio="es. [luogo] · Punti: [punti]"
          />
          <InterruttoreFrase
            etichetta="Le uscite nominano solo le stanze già visitate"
            aiuto="«Uscite: nord, est (la cucina)»: le stanze dove il giocatore non è ancora stato restano senza nome."
            stato={story.anonymousExits}
            op="anonymous_exits"
          />
          <InterruttoreFrase
            etichetta="I demoni guardano la fine del turno"
            aiuto="Un demone «Quando …» che diventa vero durante il turno scatta anche se nello stesso turno qualcos’altro lo cambia di nuovo. Senza questa frase i demoni fanno come sempre."
            stato={story.demonsEndOfTurn}
            op="demons_end_turn"
          />
        </Riquadro>

        <Riquadro titolo="L’identificatore (IFID)">
          <CampoFrase
            etichetta="IFID"
            aiuto="Il codice che identifica la storia negli archivi di narrativa interattiva (come IFDB). Da 8 a 63 lettere maiuscole, cifre e trattini."
            campo={story.ifid}
            op="ifid"
            esempio="es. 0F3C2A1B-1111-4222-8333-944455556666"
            trasforma={(v) => v.toUpperCase()}
          >
            {!story.ifid && (
              <button className="btn btn-quieto btn-piccolo" onClick={() => void applyStatement({ op: 'ifid', text: nuovoIfid() })}>
                Creane uno nuovo
              </button>
            )}
          </CampoFrase>
        </Riquadro>

        <Riquadro
          titolo="I messaggi del motore"
          aiuto="Quello che il motore dice da sé («Non capisco questo verbo.», «Preso: …»). Ridefinirli dà alla storia la sua voce. [oggetto] e [cosa] si sostituiscono con il nome giusto."
        >
          <ul className="messaggi">
            {story.messageKeys.map((m) => (
              <Messaggio key={m.key} chiave={m.key} predefinito={m.default} ridefinito={ridefiniti.get(m.key) ?? null} />
            ))}
          </ul>
        </Riquadro>

        <TestiConNome
          testi={story.texts}
          onScrivi={(nome, testo, span) => void applyStatement({ op: 'text_def', name: nome, text: testo }, span ?? undefined)}
          onTogli={(span, nome) => void deleteStatement(span, `Testo «${nome}» tolto`)}
        />
      </div>
    </div>
  )
}

function Messaggio({
  chiave,
  predefinito,
  ridefinito
}: {
  chiave: string
  predefinito: string
  ridefinito: { text: string; span: OutlineSpan | null } | null
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const id = useId()
  const valore = ridefinito?.text ?? ''
  const [bozza, setBozza] = useState(valore)
  useEffect(() => setBozza(valore), [valore])
  const invia = useInvioUnico(valore)
  const scrivi = (): void => {
    const v = bozza.trim()
    if (v === valore) return
    if (v === '') {
      const span = ridefinito?.span
      if (span) invia(v, () => deleteStatement(span, `Messaggio «${chiave}» tornato com’era`))
      return
    }
    invia(v, () => applyStatement({ op: 'message', key: chiave, text: v }, ridefinito?.span ?? undefined))
  }
  return (
    <li className="messaggio">
      <label htmlFor={id} className="messaggio-chiave">
        {chiave}
      </label>
      <input
        id={id}
        type="text"
        value={bozza}
        placeholder={predefinito}
        aria-describedby={id + '-pred'}
        onChange={(e) => setBozza(e.target.value)}
        onBlur={scrivi}
        onKeyDown={(e) => {
          if (e.key === 'Enter') scrivi()
          if (e.key === 'Escape') setBozza(valore)
        }}
      />
      <span id={id + '-pred'} className="visivamente-nascosto">
        {ridefinito ? 'Ridefinito. Se lo svuoti, torna: ' : 'Com’è adesso: '}
        {predefinito}
      </span>
    </li>
  )
}

function TestiConNome({
  testi,
  onScrivi,
  onTogli
}: {
  testi: { name: string; text: string; span: OutlineSpan | null }[]
  onScrivi: (nome: string, testo: string, span?: OutlineSpan | null) => void
  onTogli: (span: OutlineSpan, nome: string) => void
}): JSX.Element {
  const id = useId()
  const [nome, setNome] = useState('')
  const [testo, setTesto] = useState('')
  const usato = testi.some((t) => t.name.toLowerCase() === nome.trim().toLowerCase())
  const nomeValido = /^[\p{L}\p{N}' ]+$/u.test(nome.trim())
  const aggiungi = (): void => {
    if (!nome.trim() || !testo.trim() || usato || !nomeValido) return
    onScrivi(nome.trim(), testo.trim())
    setNome('')
    setTesto('')
  }
  return (
    <Riquadro
      titolo="Testi con un nome"
      aiuto="Un testo che si scrive una volta e si richiama ovunque con [nome]: in una descrizione, in una risposta, nella riga di stato."
    >
      {testi.length === 0 && <p className="nota-riquadro">Nessun testo con un nome.</p>}
      <ul className="messaggi">
        {testi.map((t) => (
          <TestoConNome key={t.name} t={t} onScrivi={onScrivi} onTogli={onTogli} />
        ))}
      </ul>
      <div className="riga-campi">
        <label className="campo">
          <span className="campo-etichetta">Nome</span>
          <input
            type="text"
            placeholder="es. saluto"
            value={nome}
            aria-invalid={usato || (nome.trim() !== '' && !nomeValido)}
            aria-describedby={id}
            onChange={(e) => setNome(e.target.value)}
          />
        </label>
        <label className="campo campo-largo">
          <span className="campo-etichetta">Testo</span>
          <input type="text" placeholder="es. Buongiorno, viandante." value={testo} onChange={(e) => setTesto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && aggiungi()} />
        </label>
        <button className="btn btn-quieto campo-pulsante" disabled={!nome.trim() || !testo.trim() || usato || !nomeValido} onClick={aggiungi}>
          <IconaPiu size={14} />
          Aggiungi
        </button>
      </div>
      <p className="errore-campo" id={id} role={usato || (nome.trim() !== '' && !nomeValido) ? 'alert' : undefined}>
        {usato ? 'C’è già un testo con questo nome.' : nome.trim() !== '' && !nomeValido ? 'Il nome può avere solo lettere, cifre, spazi e l’apostrofo.' : ''}
      </p>
    </Riquadro>
  )
}

function TestoConNome({
  t,
  onScrivi,
  onTogli
}: {
  t: { name: string; text: string; span: OutlineSpan | null }
  onScrivi: (nome: string, testo: string, span?: OutlineSpan | null) => void
  onTogli: (span: OutlineSpan, nome: string) => void
}): JSX.Element {
  const id = useId()
  const [bozza, setBozza] = useState(t.text)
  useEffect(() => setBozza(t.text), [t.text])
  const invia = useInvioUnico(t.text)
  const scrivi = (): void => {
    const v = bozza.trim()
    if (v === t.text || v === '') {
      setBozza(t.text)
      return
    }
    invia(v, async () => onScrivi(t.name, v, t.span))
  }
  return (
    <li className="messaggio">
      <label htmlFor={id} className="messaggio-chiave">
        [{t.name}]
      </label>
      <input id={id} type="text" value={bozza} onChange={(e) => setBozza(e.target.value)} onBlur={scrivi} onKeyDown={(e) => e.key === 'Enter' && scrivi()} />
      {t.span && (
        <button className="btn-icona" aria-label={`Togli il testo ${t.name}`} title="Togli questo testo" onClick={() => onTogli(t.span!, t.name)}>
          <IconaChiudi />
        </button>
      )}
    </li>
  )
}
