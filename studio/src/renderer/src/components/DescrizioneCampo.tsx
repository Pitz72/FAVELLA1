import { useEffect, useId, useState } from 'react'
import { useStudio } from '../store'
import type { OutlineDescExtra, OutlineSpan } from '../../../shared/protocol'
import { Riquadro } from './Elenco'
import { IconaMatita } from './Icone'

// [Studio 1.5] La descrizione di una stanza, di un oggetto o di un personaggio.
//
// Una cosa può avere più frasi di descrizione: quella di BASE e quelle con una condizione
// («La descrizione del solaio se la lampada è accesa è "…".»); la base può avere più
// varianti («una di:», «in sequenza:»). Fino a Studio 1.4 bastava una descrizione con una
// condizione per nascondere il campo: la base non si poteva più cambiare dal pannello.
// Ora la base si scrive qui (se è un testo solo), e le altre si elencano con la loro
// condizione e un collegamento alla frase.

export default function DescrizioneCampo({
  nome,
  testo,
  span,
  varianti,
  altre,
  aiuto,
  righe = 4,
  esempio
}: {
  /** Il nome della cosa, con l'articolo («La cucina»). */
  nome: string
  testo: string
  span: OutlineSpan | null
  varianti?: boolean
  altre?: OutlineDescExtra[]
  aiuto: string
  righe?: number
  esempio: string
}): JSX.Element {
  const applyStatement = useStudio((s) => s.applyStatement)
  const deleteStatement = useStudio((s) => s.deleteStatement)
  const requestReveal = useStudio((s) => s.requestReveal)
  const id = useId()
  const [bozza, setBozza] = useState(testo)
  useEffect(() => setBozza(testo), [testo, nome])

  const vai = (sp: OutlineSpan): void => requestReveal(sp.file, sp.line, 1)

  return (
    <Riquadro titolo="Descrizione" aiuto={varianti ? undefined : aiuto}>
      {varianti ? (
        <div className="nota-riquadro">
          <p>Questa descrizione ha più varianti («una di:» o «in sequenza:»): si cambia nel testo.</p>
          {span && (
            <button className="btn btn-quieto btn-piccolo" onClick={() => vai(span)}>
              <IconaMatita />
              Vai al testo
            </button>
          )}
        </div>
      ) : (
        <>
          <label className="visivamente-nascosto" htmlFor={id}>
            Descrizione di {nome}
          </label>
          <textarea id={id} className="campo-prosa" rows={righe} placeholder={esempio} value={bozza} onChange={(e) => setBozza(e.target.value)} />
          <div className="riga-azioni">
            {bozza !== testo && (
              <button className="btn btn-quieto" onClick={() => setBozza(testo)}>
                Lascia com’era
              </button>
            )}
            <button
              className="btn btn-primario"
              disabled={bozza === testo || (!bozza.trim() && !span)}
              onClick={() =>
                // Svuotata: la frase si toglie (prima diventava «… è "".»).
                void (bozza.trim()
                  ? applyStatement({ op: 'description', name: nome, text: bozza }, span)
                  : span && deleteStatement(span, `Descrizione di ${nome.charAt(0).toLowerCase() + nome.slice(1)} tolta`))
              }
            >
              {bozza.trim() || !span ? 'Scrivi la descrizione' : 'Togli la descrizione'}
            </button>
          </div>
        </>
      )}

      {altre && altre.length > 0 && (
        <>
          <p className="aiuto">Quando una di queste condizioni è vera, al posto della descrizione qui sopra si legge la sua (vince la prima):</p>
          <ul className="descrizioni-altre">
            {altre.map((d, i) => (
              <li key={i} className="descrizione-altra">
                <span className="dlg-opt-if">se {d.conditionText || '…'}</span>
                <span className="descrizione-altra-testo">“{d.text}”{d.variants ? ' (e altre varianti)' : ''}</span>
                {d.span && (
                  <button className="btn btn-quieto btn-piccolo" aria-label={`Vai alla descrizione «se ${d.conditionText}» nel testo`} onClick={() => vai(d.span!)}>
                    <IconaMatita />
                    Nel testo
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Riquadro>
  )
}
