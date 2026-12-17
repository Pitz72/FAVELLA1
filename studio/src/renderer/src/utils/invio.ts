import { useCallback, useEffect, useRef, useState } from 'react'

// [Studio 1.5] Due guardie contro le scritture doppie dei pannelli.

/**
 * Per i campi che scrivono la frase quando li si lascia (e con Invio): Invio e poi Tab
 * scrivevano la stessa frase due volte, prima che il pannello si fosse aggiornato. Lo
 * stesso valore non si rimanda finché il modello non cambia; se la scrittura non riesce,
 * si può riprovare.
 */
export function useInvioUnico(modello: string): (valore: string, azione: () => Promise<unknown>) => void {
  const ultimo = useRef<string | null>(null)
  useEffect(() => {
    ultimo.current = null
  }, [modello])
  return useCallback((valore, azione) => {
    if (valore === ultimo.current) return
    ultimo.current = valore
    void azione().then(
      (ok) => {
        if (ok === false) ultimo.current = null
      },
      () => {
        ultimo.current = null
      }
    )
  }, [])
}

/**
 * Per i pulsanti che creano o salvano: mentre la scrittura è in corso il pulsante è
 * fermo (un doppio clic scriveva la frase due volte).
 */
export function useInVolo(): [boolean, (azione: () => Promise<unknown>) => void] {
  const [inVolo, setInVolo] = useState(false)
  const occupato = useRef(false)
  const esegui = useCallback((azione: () => Promise<unknown>) => {
    if (occupato.current) return
    occupato.current = true
    setInVolo(true)
    void azione().finally(() => {
      occupato.current = false
      setInVolo(false)
    })
  }, [])
  return [inVolo, esegui]
}
