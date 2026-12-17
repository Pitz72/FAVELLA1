import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useStudio } from '../store'

// [Studio 1.2] La finestra di dialogo di Studio, una per tutti.
//  - role="dialog", aria-modal, titolo collegato (aria-labelledby) e, [Studio 1.5], il
//    sottotitolo come descrizione (aria-describedby): spesso dice la cosa importante;
//  - Esc chiude (se `onChiudi` c'è), il clic sullo sfondo pure;
//  - il fuoco va al primo campo (o al pulsante principale) e ci resta dentro;
//  - alla chiusura il fuoco torna dov'era (o, se quel controllo non c'è più, all'area
//    di lavoro).
//
// [Studio 1.5] La finestra si disegna sopra tutta la pagina e il resto diventa INERTE
// (attributo `inert`): né Tab né il lettore di schermo possono finire dietro. Prima il
// fuoco scappava se il controllo che lo aveva spariva o si disabilitava. E l'errore di
// una scrittura fallita (editError) compare QUI, dove si sta lavorando: prima stava
// dietro il velo, e il modulo si chiudeva perdendo quel che si era scritto.

const FOCALIZZABILI =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Le finestre aperte, una sopra l'altra: Esc, Tab e l'inerzia valgono per quella in cima.
const pila: { id: string; el: HTMLElement }[] = []

/** Rende inerte tutto tranne la finestra in cima. */
function aggiornaInerzia(): void {
  const cima = pila[pila.length - 1]?.el ?? null
  const radice = document.getElementById('root')
  if (radice) radice.inert = !!cima
  for (const f of pila) f.el.inert = f.el !== cima
}

export default function Finestra({
  titolo,
  sottotitolo,
  onChiudi,
  larga,
  children,
  azioni,
  className
}: {
  titolo: ReactNode
  sottotitolo?: ReactNode
  /** Senza `onChiudi` la finestra non si chiude con Esc né col clic fuori. */
  onChiudi?: () => void
  larga?: boolean
  children?: ReactNode
  /** I pulsanti in fondo (Annulla, Conferma…). */
  azioni?: ReactNode
  className?: string
}): JSX.Element {
  const id = useId()
  const ref = useRef<HTMLDivElement | null>(null)
  const sfondoRef = useRef<HTMLDivElement | null>(null)
  const chiudiRef = useRef(onChiudi)
  chiudiRef.current = onChiudi
  // L'errore di una scrittura fatta DA QUESTA finestra (non quelli di prima).
  const editError = useStudio((s) => s.editError)
  const editErrorN = useStudio((s) => s.editErrorN)
  const [erroreAllApertura] = useState(() => useStudio.getState().editErrorN)
  const errore = editError && editErrorN !== erroreAllApertura ? editError : null

  useEffect(() => {
    const sfondo = sfondoRef.current
    if (!sfondo) return
    pila.push({ id, el: sfondo })
    aggiornaInerzia()
    const prima = document.activeElement as HTMLElement | null
    const el = ref.current
    if (el) {
      const campo = el.querySelector<HTMLElement>('[autofocus], input:not([disabled]), textarea:not([disabled]), select:not([disabled])')
      const principale = el.querySelector<HTMLElement>('.finestra-azioni .btn-primario:not([disabled])')
      ;(campo ?? principale ?? el).focus()
    }
    const inCima = (): boolean => pila[pila.length - 1]?.id === id
    const onKey = (e: KeyboardEvent): void => {
      if (!ref.current || !inCima()) return
      if (e.key === 'Escape' && chiudiRef.current) {
        e.preventDefault()
        e.stopPropagation()
        chiudiRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const tutti = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCALIZZABILI)).filter((x) => x.offsetParent !== null)
      if (tutti.length === 0) {
        e.preventDefault()
        ref.current.focus()
        return
      }
      const primo = tutti[0]
      const ultimo = tutti[tutti.length - 1]
      const a = document.activeElement as HTMLElement | null
      // Il fuoco è sul contenitore o fuori (un controllo appena sparito): si riparte da un capo.
      const fuori = !a || a === ref.current || !ref.current.contains(a)
      if (e.shiftKey && (a === primo || fuori)) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && (a === ultimo || fuori)) {
        e.preventDefault()
        primo.focus()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      const i = pila.findIndex((f) => f.id === id)
      if (i >= 0) pila.splice(i, 1)
      sfondo.inert = false
      aggiornaInerzia()
      if (prima && document.contains(prima) && !prima.closest('[inert]')) prima.focus()
      else document.getElementById('area-principale')?.focus()
    }
  }, [id])

  return createPortal(
    <div
      ref={sfondoRef}
      className="finestra-sfondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) chiudiRef.current?.()
      }}
    >
      <div
        ref={ref}
        className={'finestra' + (larga ? ' finestra-larga' : '') + (className ? ' ' + className : '')}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        aria-describedby={sottotitolo ? id + '-d' : undefined}
        tabIndex={-1}
      >
        <header className="finestra-testa">
          <h2 id={id} className="finestra-titolo">
            {titolo}
          </h2>
          {sottotitolo && (
            <p id={id + '-d'} className="finestra-sottotitolo">
              {sottotitolo}
            </p>
          )}
          {onChiudi && (
            <button className="btn-icona finestra-x" onClick={onChiudi} aria-label="Chiudi" title="Chiudi (Esc)">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </header>
        {children && <div className="finestra-corpo">{children}</div>}
        {errore && (
          <p className="striscia striscia-errore finestra-errore" role="alert">
            {errore}
          </p>
        )}
        {azioni && <footer className="finestra-azioni">{azioni}</footer>}
      </div>
    </div>,
    document.body
  )
}
