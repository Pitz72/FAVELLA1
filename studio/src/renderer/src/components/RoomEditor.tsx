import { useEffect, useState } from 'react'
import { useStudio } from '../store'
import type { OutlineRoom } from '../../../shared/protocol'
import { nucleo, accordaAggettivo } from '../utils/posizione'
import { DirezioneSelect } from './UsciteStanza'
import UsciteStanza from './UsciteStanza'
import { EliminaElemento, RinominaElemento, idDiNome } from './ElementoAzioni'
import Elenco, { NonPronto, Riquadro, Vuoto } from './Elenco'
import { IconaPartenza, IconaStanza } from './Icone'
import DescrizioneCampo from './DescrizioneCampo'

// Editor delle STANZE: elenco + scheda. Qui si fa tutto quello che si fa su una stanza: la
// si crea (anche già collegata a un'altra), la si rinomina, se ne cambia la descrizione, le
// uscite e il fatto di essere il punto di partenza, e la si elimina. Ogni gesto riscrive la
// frase giusta del testo, in qualunque file della storia stia.
export default function RoomEditor(): JSX.Element {
  const outline = useStudio((s) => s.outline)
  const loading = useStudio((s) => s.outlineLoading)
  const loadOutline = useStudio((s) => s.loadOutline)
  const applyStatement = useStudio((s) => s.applyStatement)
  const addRoom = useStudio((s) => s.mapAddRoom)
  const addConnection = useStudio((s) => s.mapAddConnection)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const nomeOccupato = useStudio((s) => s.nomeOccupato)
  const selezione = useStudio((s) => s.selezione)
  const isFav = useStudio((s) => !!s.activePath?.toLowerCase().endsWith('.fav'))

  const [selId, setSelId] = useState<string | null>(null)
  // Creazione: il nome (con l'articolo) e, se si vuole, il collegamento a un'altra stanza.
  const [creando, setCreando] = useState(false)
  const [nuovoNome, setNuovoNome] = useState('')
  const [collegaA, setCollegaA] = useState('')
  const [direzione, setDirezione] = useState('')
  const [opposta, setOpposta] = useState<string | undefined>(undefined)

  const sel = outline?.rooms.find((r) => r.id === selId) ?? null

  // Dalla Mappa («Apri la scheda della stanza»): si apre già sulla stanza giusta.
  useEffect(() => {
    if (selezione?.tipo === 'stanza') {
      setSelId(selezione.id)
      // Usata: tornando qui un'altra volta non si riseleziona da sola.
      useStudio.setState({ selezione: null })
    }
  }, [selezione])

  if (!isFav) return <NonPronto cosa="le stanze" stato="nessun-file" />
  if (!outline) return <NonPronto cosa="le stanze" stato={loading ? 'carico' : 'vuoto'} onRiprova={() => void loadOutline()} />
  if (!outline.ok) return <NonPronto cosa="le stanze" stato="errori" onRiprova={() => void loadOutline()} />

  const rooms = outline.rooms
  const erroreNome = nuovoNome.trim() ? nomeOccupato(nuovoNome) : null

  // [Studio 1.5] «La cantina è buia.»: la si aggiunge o la si toglie.
  const cambiaBuio = async (buia: boolean): Promise<void> => {
    if (!sel) return
    // «Il corridoio è buio», «La cantina è buia», «I sotterranei sono bui»: il motore le
    // accetta tutte, e l'autore scrive così.
    const agg = accordaAggettivo(sel.name, 'buio')
    if (buia) await applyStatement({ op: 'property', name: sel.name, property: agg })
    else if (sel.darkSpan) await deleteStatement(sel.darkSpan, `«${sel.name}»: non più ${agg}`)
  }

  // La partenza: «Il giocatore comincia in <nucleo>.» (sostituisce quella di prima).
  const impostaIniziale = async (r: OutlineRoom): Promise<void> => {
    await applyStatement({ op: 'start', name: nucleo(r.name) }, outline.startSpan ?? undefined)
  }

  const chiudiCreazione = (): void => {
    setCreando(false)
    setNuovoNome('')
    setCollegaA('')
    setDirezione('')
    setOpposta(undefined)
  }

  // Crea «<Nome> è una stanza.» e, se richiesto, la collega a un'altra stanza.
  const creaStanza = async (): Promise<void> => {
    const nome = nuovoNome.trim()
    if (!nome || erroreNome) return
    const da = collegaA
    const dir = direzione
    const opp = opposta
    chiudiCreazione()
    await addRoom(nome)
    const nuovoId = idDiNome(nome)
    if (da && dir) await addConnection(da, dir, nuovoId, opp)
    setSelId(nuovoId)
  }

  return (
    <div className="editor-schede">
      <Elenco
        titolo="Stanze"
        voci={rooms.map((r) => ({
          id: r.id,
          nome: r.name,
          icona: r.isStart ? <IconaPartenza /> : <IconaStanza />,
          nota: r.isStart ? 'partenza' : undefined,
          titolo: r.isStart ? 'Il giocatore comincia qui' : undefined
        }))}
        selezionato={selId}
        onScegli={setSelId}
        nuovo={{ etichetta: 'Nuova stanza', onClick: () => (creando ? chiudiCreazione() : setCreando(true)), aperto: creando }}
        vuoto="Nessuna stanza. Creane una con «Nuova stanza», o dalla Mappa."
      />

      <div className="dettaglio">
        {creando && (
          <Riquadro titolo="Nuova stanza">
            <div className="riga-campi">
              <label className="campo campo-largo">
                <span className="campo-etichetta">Nome, con l’articolo</span>
                <input
                  type="text"
                  autoFocus
                  placeholder="La cantina"
                  value={nuovoNome}
                  aria-invalid={!!erroreNome}
                  onChange={(e) => setNuovoNome(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void creaStanza()
                    if (e.key === 'Escape') chiudiCreazione()
                  }}
                />
              </label>
            </div>
            {erroreNome && <p className="errore-campo">{erroreNome}</p>}
            {rooms.length > 0 && (
              <div className="riga-campi">
                <label className="campo">
                  <span className="campo-etichetta">Collegala a</span>
                  <select value={collegaA} onChange={(e) => setCollegaA(e.target.value)}>
                    <option value="">nessuna, per ora</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
                {collegaA && (
                  <label className="campo">
                    <span className="campo-etichetta">Da lì, verso</span>
                    <DirezioneSelect
                      valore={direzione}
                      direzioni={outline.directions}
                      usate={rooms.find((r) => r.id === collegaA)?.exits.map((e) => e.direction) ?? []}
                      vuota="scegli la direzione"
                      onScegli={(d, o) => {
                        setDirezione(d)
                        setOpposta(o)
                      }}
                    />
                  </label>
                )}
              </div>
            )}
            <div className="riga-azioni">
              <button className="btn btn-quieto" onClick={chiudiCreazione}>
                Annulla
              </button>
              <button className="btn btn-primario" disabled={!nuovoNome.trim() || !!erroreNome} onClick={() => void creaStanza()}>
                Crea la stanza
              </button>
            </div>
          </Riquadro>
        )}

        {!sel && !creando && (
          <Vuoto titolo="Scegli una stanza">
            Dall’elenco a sinistra. Qui ne cambi il nome, la descrizione, le uscite e il punto di partenza.
          </Vuoto>
        )}

        {sel && (
          <div className="scheda" aria-label={`La stanza ${sel.name}`}>
            <div className="scheda-testa">
              <span className="scheda-icona" aria-hidden="true">
                {sel.isStart ? <IconaPartenza size={22} /> : <IconaStanza size={22} />}
              </span>
              <h2 className="scheda-nome">{sel.name}</h2>
              {sel.isStart && <span className="distintivo distintivo-accento">partenza</span>}
            </div>

            <Riquadro titolo="Nome">
              <RinominaElemento nome={sel.name} onRinominato={(n) => setSelId(idDiNome(n))} />
            </Riquadro>

            <Riquadro
              titolo="Punto di partenza"
              aiuto={sel.isStart ? 'Il giocatore comincia qui. Per spostare la partenza, scegli un’altra stanza e spunta la casella.' : undefined}
            >
              <label className="spunta">
                <input type="checkbox" checked={sel.isStart} disabled={sel.isStart} onChange={() => void impostaIniziale(sel)} />
                <span>Il giocatore comincia in questa stanza</span>
              </label>
            </Riquadro>

            <Riquadro titolo="Al buio" aiuto="Una stanza buia non si vede finché il giocatore non ha con sé una luce accesa (una cosa che «illumina»). Le uscite si possono usare lo stesso.">
              <label className="spunta">
                <input type="checkbox" checked={!!sel.dark} onChange={(e) => void cambiaBuio(e.target.checked)} />
                <span>La stanza è buia</span>
              </label>
            </Riquadro>

            <DescrizioneCampo
              nome={sel.name}
              testo={sel.description}
              span={sel.descSpan}
              varianti={sel.descVariants}
              altre={sel.descExtra}
              aiuto="Quello che il giocatore legge quando entra."
              righe={5}
              esempio="Cosa vede il giocatore entrando qui…"
            />

            <Riquadro titolo="Uscite">
              <UsciteStanza key={sel.id} stanzaId={sel.id} />
            </Riquadro>

            <EliminaElemento nome={sel.name} tipo="stanza" onEliminato={() => setSelId(null)} />
          </div>
        )}
      </div>
    </div>
  )
}
