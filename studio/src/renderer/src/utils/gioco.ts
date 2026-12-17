// [Studio 1.5] Due regole comuni alla Prova e alla finestra di gioco.

/**
 * Dopo una risposta del motore il fuoco resta dov'è, se è ancora su qualcosa che c'è
 * (un pulsante-verbo, il campo del comando). Se è finito nel vuoto — il pulsante
 * premuto è sparito — va nel posto più utile: la prima risposta di un dialogo, il
 * pulsante per rigiocare a fine partita, altrimenti il campo del comando.
 */
export function rimettiIlFuoco(radice: HTMLElement | null, scelte: string[]): void {
  const attivo = document.activeElement as HTMLElement | null
  // Il titolo della sezione (dove porta Ctrl+5) non è un posto dove restare: si va avanti.
  const fermo = !!attivo && attivo.id === 'lavoro-titolo'
  if (!fermo && attivo && attivo !== document.body && document.contains(attivo) && !attivo.closest('[aria-hidden="true"]')) return
  if (!radice) return
  for (const sel of scelte) {
    const el = radice.querySelector<HTMLElement>(sel)
    if (el) {
      el.focus()
      return
    }
  }
}

/**
 * Il racconto scorre fino all'INIZIO del turno nuovo (il comando appena dato), così una
 * risposta lunga si legge dall'inizio; se tutto il turno ci sta, fino in fondo.
 */
export function scorriAlTurno(el: HTMLElement | null): void {
  if (!el) return
  const comandi = el.querySelectorAll<HTMLElement>('.racconto-comando')
  const ultimo = comandi[comandi.length - 1]
  if (ultimo && el.scrollHeight - ultimo.offsetTop > el.clientHeight) {
    el.scrollTop = Math.max(0, ultimo.offsetTop - 8)
  } else {
    el.scrollTop = el.scrollHeight
  }
}

/** PagSu / PagGiù nel campo del comando fanno scorrere il racconto. */
export function scorriConITasti(e: React.KeyboardEvent, el: HTMLElement | null): void {
  if (!el || (e.key !== 'PageUp' && e.key !== 'PageDown')) return
  e.preventDefault()
  el.scrollBy({ top: (e.key === 'PageUp' ? -1 : 1) * 0.85 * el.clientHeight })
}
