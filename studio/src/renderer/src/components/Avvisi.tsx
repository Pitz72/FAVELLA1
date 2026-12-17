import { useStudio } from '../store'

// [Studio 1.2] Gli avvisi in basso a destra. Un avviso può avere un'azione («Annulla»,
// «Vedi»); si chiude da solo o con la ×. La regione è annunciata dai lettori di schermo
// (aria-live «polite»; gli errori «assertive»).
export default function Avvisi(): JSX.Element {
  const avvisi = useStudio((s) => s.avvisi)
  const togli = useStudio((s) => s.togliAvviso)
  return (
    <div className="avvisi" role="region" aria-label="Avvisi">
      {/* Una regione per gli errori (subito) e una per il resto (appena può): una sola
          voce per ogni avviso, senza ruoli annidati che lo farebbero leggere due volte. */}
      <div className="visivamente-nascosto" aria-live="assertive">
        {avvisi.filter((a) => a.tipo === 'errore').map((a) => (
          <p key={a.id}>{a.testo}</p>
        ))}
      </div>
      <div className="visivamente-nascosto" aria-live="polite">
        {avvisi.filter((a) => a.tipo !== 'errore').map((a) => (
          <p key={a.id}>{a.testo}</p>
        ))}
      </div>
      {avvisi.map((a) => (
        <div key={a.id} className={'avviso avviso-' + a.tipo}>
          <span className="avviso-segno" aria-hidden="true">
            {a.tipo === 'errore' ? '!' : a.tipo === 'ok' ? '✓' : 'i'}
          </span>
          <span className="avviso-testo">
            {a.tipo === 'errore' && <span className="visivamente-nascosto">Errore: </span>}
            {a.testo}
          </span>
          {a.azione && (
            <button
              className="avviso-azione"
              onClick={() => {
                a.azione!.esegui()
                togli(a.id)
              }}
            >
              {a.azione.etichetta}
            </button>
          )}
          <button className="avviso-x" onClick={() => togli(a.id)} aria-label="Chiudi l’avviso" title="Chiudi">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}
