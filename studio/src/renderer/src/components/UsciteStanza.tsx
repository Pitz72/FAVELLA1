import { useState } from 'react'
import { useStudio } from '../store'
import type { OutlineExit, OutlineRoom } from '../../../shared/protocol'
import { IconaChiudi, IconaMatita } from './Icone'

// Le uscite di una stanza, modificabili: lo stesso pezzo sta nel pannello Stanze e nella
// scheda che compare sulla Mappa quando si clicca una stanza. Si cambia la direzione, si
// cambia la stanza dall'altra parte, si toglie, se ne aggiunge una. Ogni modifica riscrive
// la frase «collega» da cui l'uscita nasce (anche in un file incluso).

const NUOVA = '__nuova__'

/**
 * Un menu di direzioni. «➕ nuova direzione…» apre due campi (la direzione e la sua
 * opposta: nel linguaggio le direzioni inventate vanno sempre in coppia).
 */
export function DirezioneSelect({
  valore,
  direzioni,
  usate = [],
  vuota,
  onScegli,
  disabilitato
}: {
  valore?: string
  direzioni: string[]
  usate?: string[]
  /** Testo della voce vuota (per «aggiungi»); senza, la direzione è sempre una. */
  vuota?: string
  onScegli: (direzione: string, opposta?: string) => void
  disabilitato?: boolean
}): JSX.Element {
  const [nuova, setNuova] = useState(false)
  const [nome, setNome] = useState('')
  const [opp, setOpp] = useState('')
  const n = nome.trim().toLowerCase()
  const o = opp.trim().toLowerCase()
  const valida = !!n && !!o && !n.includes(' ') && !o.includes(' ') && n !== o

  if (nuova) {
    return (
      <span className="dir-nuova">
        <input
          type="text"
          autoFocus
          aria-label="La direzione nuova (una parola)"
          placeholder="direzione"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <span aria-hidden="true">↔</span>
        <input
          type="text"
          aria-label="La sua opposta (il ritorno)"
          placeholder="opposta"
          value={opp}
          onChange={(e) => setOpp(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && valida) {
              setNuova(false)
              onScegli(n, o)
            }
          }}
        />
        <button
          className="btn btn-primario btn-piccolo"
          disabled={!valida}
          title="Es. «botola» ↔ «scala»: una parola sola, e il ritorno è la sua opposta"
          onClick={() => {
            setNuova(false)
            onScegli(n, o)
          }}
        >
          Ok
        </button>
        <button className="btn btn-quieto btn-piccolo" onClick={() => setNuova(false)}>
          Annulla
        </button>
      </span>
    )
  }

  // Una direzione appena inventata non è ancora nel mondo: il menu la mostra lo stesso.
  const lista = !valore || direzioni.includes(valore) ? direzioni : [...direzioni, valore]
  return (
    <select
      aria-label="Direzione"
      disabled={disabilitato}
      value={valore ?? ''}
      onChange={(e) => {
        if (e.target.value === NUOVA) setNuova(true)
        else if (e.target.value) onScegli(e.target.value)
      }}
    >
      {vuota !== undefined && <option value="">{vuota}</option>}
      {lista.map((d) => {
        const occupata = usate.includes(d) && d !== valore
        return (
          <option key={d} value={d} disabled={occupata}>
            {d}
            {occupata ? ' (già usata)' : ''}
          </option>
        )
      })}
      <option value={NUOVA}>nuova direzione…</option>
    </select>
  )
}

function UscitaRiga({ stanza, uscita, rooms, direzioni }: {
  stanza: OutlineRoom
  uscita: OutlineExit
  rooms: OutlineRoom[]
  direzioni: string[]
}): JSX.Element {
  const cambiaUscita = useStudio((s) => s.cambiaUscita)
  const eliminaUscita = useStudio((s) => s.eliminaUscita)
  const requestReveal = useStudio((s) => s.requestReveal)
  const usate = stanza.exits.map((e) => e.direction)
  // [1.2.3 / motore 1.5] Un'uscita con una condizione («… se la botola è aperta»): i menu
  // la riscriverebbero senza la condizione, quindi si cambia nel testo.
  const condizionata = !!uscita.conditional
  return (
    <div className="uscita-riga">
      <div className="uscita-coppia">
        <DirezioneSelect
          valore={uscita.direction}
          direzioni={direzioni}
          usate={usate}
          disabilitato={condizionata}
          onScegli={(direzione, opposta) => void cambiaUscita({ daId: stanza.id, uscita, direzione, opposta })}
        />
        <span className="uscita-freccia" aria-hidden="true">
          →
        </span>
        <select
          disabled={condizionata}
          value={uscita.to}
          onChange={(e) => void cambiaUscita({ daId: stanza.id, uscita, versoId: e.target.value })}
          aria-label="Stanza dall'altra parte"
        >
          {rooms
            .filter((r) => r.id !== stanza.id || uscita.to === stanza.id)
            .map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
        </select>
      </div>
      {uscita.implicit && (
        <span
          className="distintivo"
          title="È il ritorno di una connessione scritta dall'altra stanza: cambiarla riscrive quella frase."
        >
          ritorno
        </span>
      )}
      {condizionata && (
        <span className="distintivo" title="Quest’uscita c’è solo mentre una condizione è vera: la cambi nel testo.">
          con una condizione
        </span>
      )}
      {/* [1.6.0 / Q2] Senza ritorno: nessun auto-ritorno. Modificabile solo su un'uscita
          esplicita e senza condizione; altrimenti è un distintivo in sola lettura. */}
      {!uscita.implicit && !condizionata ? (
        <label className="spunta spunta-inline" title="A senso unico: dall’altra stanza non si torna qui da sola">
          <input
            type="checkbox"
            checked={!!uscita.oneWay}
            onChange={() => void cambiaUscita({ daId: stanza.id, uscita, oneWay: !uscita.oneWay })}
          />
          <span>senza ritorno</span>
        </label>
      ) : (
        uscita.oneWay && (
          <span className="distintivo" title="A senso unico: nessun ritorno automatico">
            senza ritorno
          </span>
        )
      )}
      {condizionata && uscita.span && (
        <button
          className="btn btn-quieto btn-piccolo"
          title="Apre la frase nel testo"
          onClick={() => requestReveal(uscita.span!.file, uscita.span!.line, 1)}
        >
          <IconaMatita />
          Nel testo
        </button>
      )}
      <button
        className="btn-icona"
        aria-label={`Togli l’uscita verso ${rooms.find((r) => r.id === uscita.to)?.name ?? uscita.to}`}
        title={uscita.implicit ? 'Toglie la connessione (anche l’andata)' : 'Toglie la connessione (anche il ritorno)'}
        onClick={() => void eliminaUscita(uscita)}
        disabled={!uscita.span}
      >
        <IconaChiudi />
      </button>
    </div>
  )
}

export default function UsciteStanza({ stanzaId }: { stanzaId: string }): JSX.Element | null {
  const outline = useStudio((s) => s.outline)
  const mapAddConnection = useStudio((s) => s.mapAddConnection)
  const [dir, setDir] = useState('')
  const [opposta, setOpposta] = useState<string | undefined>(undefined)
  const [verso, setVerso] = useState('')
  const [senzaRitorno, setSenzaRitorno] = useState(false)

  const stanza = outline?.rooms.find((r) => r.id === stanzaId)
  if (!outline || !stanza) return null
  const rooms = outline.rooms
  const direzioni = outline.directions
  const altre = rooms.filter((r) => r.id !== stanza.id)
  const usate = stanza.exits.map((e) => e.direction)
  const pronta = !!dir && !!verso

  return (
    <div className="uscite">
      {stanza.exits.length === 0 && <p className="nota-riquadro">Nessuna uscita: aggiungine una qui sotto.</p>}
      {stanza.exits.map((e, i) => (
        // Chiave per posizione: cambiando direzione o stanza la riga resta la stessa, e il
        // fuoco resta sul menu appena usato.
        <UscitaRiga key={i} stanza={stanza} uscita={e} rooms={rooms} direzioni={direzioni} />
      ))}
      {altre.length > 0 ? (
        <div className="uscita-riga uscita-nuova">
          <div className="uscita-coppia">
            <DirezioneSelect
              valore={dir}
              direzioni={direzioni}
              usate={usate}
              vuota="direzione…"
              onScegli={(d, o) => {
                setDir(d)
                setOpposta(o)
              }}
            />
            <span className="uscita-freccia" aria-hidden="true">
              →
            </span>
            <select value={verso} onChange={(e) => setVerso(e.target.value)} aria-label="Stanza dall'altra parte">
              <option value="">stanza…</option>
              {altre.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <label className="spunta spunta-inline" title="A senso unico: dall’altra stanza non si torna qui da sola">
            <input type="checkbox" checked={senzaRitorno} onChange={(e) => setSenzaRitorno(e.target.checked)} />
            <span>senza ritorno</span>
          </label>
          <button
            className="btn btn-accento"
            disabled={!pronta}
            title={senzaRitorno ? 'Aggiunge un’uscita a senso unico' : "Aggiunge l'uscita e il ritorno dall'altra stanza"}
            onClick={() => {
              const d = dir
              const v = verso
              const o = opposta
              const ow = senzaRitorno
              setDir('')
              setVerso('')
              setOpposta(undefined)
              setSenzaRitorno(false)
              void mapAddConnection(stanza.id, d, v, o, ow)
            }}
          >
            Aggiungi l’uscita
          </button>
        </div>
      ) : (
        <p className="nota-riquadro">Servono almeno due stanze per collegarle.</p>
      )}
      <p className="aiuto">
        Il ritorno dall’altra stanza si scrive da solo: «nord» da qui è «sud» da lì — a meno che non scelga «senza
        ritorno».
      </p>
    </div>
  )
}
