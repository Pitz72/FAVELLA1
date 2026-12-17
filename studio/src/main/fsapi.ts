import { app, dialog, ipcMain, shell, BrowserWindow } from 'electron'
import { readdir, readFile, stat, mkdir, copyFile, constants } from 'fs/promises'
import { homedir } from 'os'
import { join, basename, dirname, resolve, parse } from 'path'
import type { FileNode, OpenedProject } from '../shared/protocol'
import { copiaProgetto, cartellaVuota, staDentro, scriviFileAtomico, IGNORATE } from './copia'

export { scriviFileAtomico }

// Radice del progetto aperto: gli handler fs:read/fs:write accettano SOLO path
// al suo interno (difesa in profondità: il renderer è sandboxed, ma il main non
// deve comunque fare da proxy verso il filesystem globale).
let projectRoot: string | null = null

export function dentroIlProgetto(percorso: string): boolean {
  return !!projectRoot && staDentro(projectRoot, percorso)
}

function verificaPercorso(percorso: string): void {
  if (!dentroIlProgetto(percorso)) {
    throw new Error('Accesso negato: il percorso è fuori dalla cartella del progetto.')
  }
}

// [Studio 1.5] L'albero dei file ha un limite: aprire una storia che sta direttamente
// nei Documenti (o sul Desktop, o nella radice di un disco) leggeva TUTTO il contenuto,
// decine di migliaia di file, a ogni apertura e a ogni aggiornamento.
const PROFONDITA_MAX = 8
const NODI_MAX = 4000

async function costruisciAlbero(dir: string): Promise<FileNode[]> {
  const conto = { n: 0 }
  return albero(dir, 0, conto)
}

async function albero(dir: string, profondita: number, conto: { n: number }): Promise<FileNode[]> {
  let voci
  try {
    voci = await readdir(dir, { withFileTypes: true })
  } catch {
    return []
  }
  const nodi: FileNode[] = []
  for (const v of voci) {
    if (conto.n >= NODI_MAX) break
    if (v.name.startsWith('.') || IGNORATE.has(v.name)) continue
    const percorso = join(dir, v.name)
    if (v.isDirectory()) {
      conto.n++
      nodi.push({
        name: v.name,
        path: percorso,
        type: 'dir',
        children: profondita + 1 < PROFONDITA_MAX ? await albero(percorso, profondita + 1, conto) : []
      })
    } else if (v.isFile()) {
      conto.n++
      nodi.push({ name: v.name, path: percorso, type: 'file' })
    }
  }
  // Cartelle prima, poi file; ciascun gruppo in ordine alfabetico.
  nodi.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1
    return a.name.localeCompare(b.name, 'it')
  })
  return nodi
}

/** Una cartella «di tutto»: la casa, il Desktop, i Documenti, gli Scaricati, la radice di un disco. */
function cartellaTroppoGrande(cartella: string): boolean {
  const r = resolve(cartella)
  if (parse(r).root === r) return true
  const grandi = [homedir()]
  for (const nome of ['desktop', 'documents', 'downloads'] as const) {
    try {
      grandi.push(app.getPath(nome))
    } catch {
      /* non disponibile su questo sistema */
    }
  }
  return grandi.some((g) => staDentro(g, r) && staDentro(r, g))
}

/** Solo le storie (.fav) di una cartella, senza scendere nelle sottocartelle. */
async function soloStorie(dir: string): Promise<FileNode[]> {
  try {
    const voci = await readdir(dir, { withFileTypes: true })
    return voci
      .filter((v) => v.isFile() && v.name.toLowerCase().endsWith('.fav') && !v.name.startsWith('.'))
      .map((v) => ({ name: v.name, path: join(dir, v.name), type: 'file' as const }))
      .sort((a, b) => a.name.localeCompare(b.name, 'it'))
  } catch {
    return []
  }
}

/** L'albero di un progetto: completo, oppure solo le storie se la cartella è «di tutto». */
async function alberoDelProgetto(root: string): Promise<FileNode[]> {
  return cartellaTroppoGrande(root) ? soloStorie(root) : costruisciAlbero(root)
}

/**
 * [Studio 1.5] Il testo di un file, letto bene: UTF-8 (anche col BOM, che si toglie) e i
 * vecchi file «ANSI» di Windows (Windows-1252), che prima mostravano ogni «è» come «�» e
 * al primo salvataggio la perdevano per sempre. Un file troppo grande o binario
 * (un'immagine, un PDF) non si apre: si dice perché, invece di rovinarlo.
 */
export async function leggiTesto(percorso: string): Promise<string> {
  const info = await stat(percorso)
  if (info.size > 8 * 1024 * 1024) throw new Error('Il file è troppo grande per essere una storia.')
  const dati = await readFile(percorso)
  if (dati.subarray(0, 8192).includes(0)) throw new Error('Non è un file di testo: Studio apre le storie (.fav) e i testi.')
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(dati)
  } catch {
    return new TextDecoder('windows-1252').decode(dati)
  }
}

/**
 * Il testo di partenza di una storia nuova: una stanza con la sua descrizione e il
 * giocatore già lì. Così la storia compila subito e i pannelli (Mondo, Personaggi,
 * Regole, Mappa, Prova) hanno da che cosa partire. Il titolo viene dal nome del file.
 */
export function modelloStoria(percorsoFile: string): string {
  const base = basename(percorsoFile).replace(/\.fav$/i, '').replace(/[-_]+/g, ' ').trim()
  const titolo = base ? base.charAt(0).toUpperCase() + base.slice(1) : 'La mia storia'
  return [
    `# ${titolo}`,
    '# Scrivi qui la tua storia, oppure usa i pannelli: Mondo, Personaggi, Regole.',
    '',
    'La piazza è una stanza.',
    'La descrizione della piazza è "Sei al centro di una piazza silenziosa.".',
    'Il giocatore comincia in piazza.',
    ''
  ].join('\n')
}

// [1.2.1] Le risorse che viaggiano con l'app: nel pacchetto stanno in resources/, in
// sviluppo nel repository (la guida in studio/guida/, la storia d'esempio in esempi/).
function risorsa(nelPacchetto: string, inSviluppo: string): string {
  return app.isPackaged ? join(process.resourcesPath, nelPacchetto) : resolve(app.getAppPath(), inSviluppo)
}
const GUIDA_PDF = (): string => risorsa(join('guida', 'guida-favella-studio.pdf'), join('guida', 'guida-favella-studio.pdf'))
const ESEMPIO = (): string => risorsa(join('esempi', 'la-casa-di-via-stradivari'), join('..', 'esempi', 'materiale-didattico'))

/** Registra gli handler IPC per il file system. Da chiamare a app.whenReady(). */
export function registraFileSystemIPC(): void {
  // [1.2.1] «Guida di Favella Studio»: il PDF incluso nell'app, nel lettore del sistema.
  ipcMain.handle('help:openGuide', async (): Promise<{ ok: boolean; message?: string }> => {
    const pdf = GUIDA_PDF()
    try {
      await stat(pdf)
    } catch {
      return { ok: false, message: 'Non trovo la guida in questa installazione: si scarica anche da www.favella.eu/studio.' }
    }
    const errore = await shell.openPath(pdf)
    return errore ? { ok: false, message: 'Non riesco ad aprire la guida: ' + errore } : { ok: true }
  })

  // [1.2.1] «Apri la storia d'esempio»: «La Casa di Via Stradivari», quella della guida.
  // Le risorse dell'app non si possono modificare: la prima volta la si copia nei
  // Documenti (Favella Studio/La Casa di Via Stradivari); le volte dopo si riapre la
  // copia, con le modifiche che ci hai fatto.
  ipcMain.handle('project:openExample', async (): Promise<(OpenedProject & { openPath: string }) | null> => {
    const dest = join(app.getPath('documents'), 'Favella Studio', 'La Casa di Via Stradivari')
    let esiste = true
    try {
      await stat(join(dest, 'storia.fav'))
    } catch {
      esiste = false
    }
    if (!esiste) {
      const sorgente = ESEMPIO()
      await mkdir(dest, { recursive: true })
      for (const nome of await readdir(sorgente)) {
        // Solo i file che mancano: quelli già lì (magari cambiati da chi li usa) restano.
        if (nome.toLowerCase().endsWith('.fav')) {
          await copyFile(join(sorgente, nome), join(dest, nome), constants.COPYFILE_EXCL).catch(() => undefined)
        }
      }
    }
    projectRoot = dest
    return { root: dest, tree: await costruisciAlbero(dest), openPath: join(dest, 'storia.fav') }
  })

  ipcMain.handle('project:open', async (e): Promise<OpenedProject | null> => {
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const res = await dialog.showOpenDialog(win!, {
      title: 'Apri cartella progetto FAVELLA',
      properties: ['openDirectory']
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const root = res.filePaths[0]
    projectRoot = root
    return { root, tree: await alberoDelProgetto(root) }
  })


  // Apri una storia: il selettore di CARTELLE di Windows non mostra i file, quindi qui si
  // sceglie direttamente un .fav; la sua cartella diventa il progetto e il file si apre.
  // (Introdotto nella 1.1.1, tolto per errore nella 1.1.3, ripristinato nella 1.2.0.)
  ipcMain.handle(
    'project:openFile',
    async (e): Promise<(OpenedProject & { openPath: string }) | null> => {
      const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
      const res = await dialog.showOpenDialog(win!, {
        title: 'Apri una storia FAVELLA',
        properties: ['openFile'],
        filters: [
          { name: 'Storia FAVELLA', extensions: ['fav'] },
          { name: 'Tutti i file', extensions: ['*'] }
        ]
      })
      if (res.canceled || res.filePaths.length === 0) return null
      return apriStoria(res.filePaths[0])
    }
  )

  // [Studio 1.5] Una storia da aprire che non viene da un dialogo: un .fav aperto con
  // doppio clic, o passato a una seconda finestra di Studio. Il percorso lo conosce solo
  // il processo principale (il renderer chiede «quella in attesa», non uno qualunque).
  ipcMain.handle('project:openRequested', async (): Promise<(OpenedProject & { openPath: string }) | null> => {
    const file = daAprire
    daAprire = null
    if (!file) return null
    try {
      await stat(file)
    } catch {
      return null
    }
    return apriStoria(file)
  })

  // Nuovo progetto: l'utente sceglie cartella e nome (dialogo «Salva con nome»,
  // che permette anche di creare una cartella nuova), si crea un .fav col modello
  // di partenza e si apre la sua cartella come progetto.
  ipcMain.handle(
    'project:new',
    async (e): Promise<(OpenedProject & { openPath: string }) | null> => {
      const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
      const res = await dialog.showSaveDialog(win!, {
        title: 'Nuova storia — scegli la cartella e il nome del file',
        defaultPath: 'storia.fav',
        filters: [{ name: 'Storia FAVELLA', extensions: ['fav'] }]
      })
      if (res.canceled || !res.filePath) return null
      let file = res.filePath
      if (!file.toLowerCase().endsWith('.fav')) file += '.fav'
      // [Studio 1.5] Una storia nuova ha la sua cartella: se quella scelta contiene già
      // altro (i Documenti, il Desktop…), se ne crea una col nome della storia. Prima il
      // progetto diventava la cartella intera, con tutto quel che c'era dentro.
      let esiste = true
      try {
        await stat(file)
      } catch {
        esiste = false
      }
      if (!esiste && !(await cartellaVuota(dirname(file)))) {
        const nome = basename(file).replace(/\.fav$/i, '')
        let cartella = join(dirname(file), nome)
        for (let n = 2; !(await cartellaVuota(cartella)); n++) cartella = join(dirname(file), `${nome} ${n}`)
        await mkdir(cartella, { recursive: true })
        file = join(cartella, basename(file))
      }
      // Crea il file col modello iniziale solo se non esiste già (non sovrascrivere nulla).
      if (!esiste) await scriviFileAtomico(file, modelloStoria(file))
      const root = dirname(file)
      projectRoot = root
      return { root, tree: await alberoDelProgetto(root), openPath: file }
    }
  )

  // «Salva con nome»: il dialogo di sistema, aperto nella cartella del progetto. Il file
  // deve restare DENTRO il progetto (altrimenti la scrittura sarebbe negata e gli
  // «Includi» relativi si romperebbero): per una copia altrove c'è «Salva il progetto come…».
  ipcMain.handle('dialog:savePath', async (e, nomeProposto: string): Promise<string | null> => {
    if (!projectRoot) return null
    const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const res = await dialog.showSaveDialog(win!, {
      title: 'Salva con nome',
      defaultPath: join(projectRoot, nomeProposto || 'storia.fav'),
      filters: [{ name: 'Storia FAVELLA', extensions: ['fav'] }]
    })
    if (res.canceled || !res.filePath) return null
    let file = res.filePath
    if (!file.toLowerCase().endsWith('.fav')) {
      file += '.fav'
      // Il dialogo ha già chiesto conferma per il nome scelto, non per quello con l'estensione.
      try {
        await stat(file)
        const r = await dialog.showMessageBox(win!, {
          type: 'question',
          buttons: ['Sostituisci', 'Annulla'],
          defaultId: 1,
          cancelId: 1,
          title: 'Salva con nome',
          message: `«${basename(file)}» esiste già. Lo sostituisco?`
        })
        if (r.response !== 0) return null
      } catch {
        /* non esiste: nessuna conferma da chiedere */
      }
    }
    if (!dentroIlProgetto(file)) {
      await dialog.showMessageBox(win!, {
        type: 'info',
        title: 'Salva con nome',
        message: 'Scegli un posto dentro la cartella del progetto.',
        detail:
          'Per salvare una copia della storia in un’altra cartella usa «Salva il progetto come…»: ' +
          'copia tutti i file della storia in una cartella nuova e la apre.'
      })
      return null
    }
    return file
  })

  // «Salva il progetto come…»: copia tutta la cartella in una cartella nuova (o vuota) e
  // passa a lavorare lì. I testi non salvati arrivano dal renderer (`testi`) e finiscono
  // nella COPIA: il progetto di partenza resta com'era sul disco.
  ipcMain.handle(
    'project:copyTo',
    async (e, testi: Record<string, string>): Promise<{ root: string; tree: FileNode[]; oldRoot: string } | null> => {
      if (!projectRoot) return null
      const win = BrowserWindow.fromWebContents(e.sender) ?? undefined
      const res = await dialog.showOpenDialog(win!, {
        title: 'Salva il progetto come… — scegli una cartella nuova o vuota',
        buttonLabel: 'Salva qui',
        properties: ['openDirectory', 'createDirectory']
      })
      if (res.canceled || res.filePaths.length === 0) return null
      const destinazione = res.filePaths[0]
      if (staDentro(projectRoot, destinazione)) {
        await dialog.showMessageBox(win!, {
          type: 'info',
          title: 'Salva il progetto come…',
          message: 'La cartella di destinazione è dentro questo stesso progetto.',
          detail: 'Scegline una fuori: crea una cartella nuova e scegli quella.'
        })
        return null
      }
      if (!(await cartellaVuota(destinazione))) {
        await dialog.showMessageBox(win!, {
          type: 'info',
          title: 'Salva il progetto come…',
          message: 'La cartella scelta non è vuota.',
          detail: 'Per non sovrascrivere niente, scegli una cartella vuota o creane una nuova.'
        })
        return null
      }
      const oldRoot = projectRoot
      await copiaProgetto(oldRoot, destinazione, testi)
      projectRoot = destinazione
      return { root: destinazione, tree: await costruisciAlbero(destinazione), oldRoot }
    }
  )

  ipcMain.handle('project:tree', async (_e, root: string): Promise<FileNode[]> => {
    if (!dentroIlProgetto(root)) return []
    return alberoDelProgetto(root)
  })

  ipcMain.handle('fs:read', async (_e, percorso: string): Promise<string> => {
    verificaPercorso(percorso)
    return leggiTesto(percorso)
  })

  ipcMain.handle('fs:write', async (_e, percorso: string, contenuto: string): Promise<void> => {
    verificaPercorso(percorso)
    await scriviFileAtomico(percorso, contenuto)
  })

  ipcMain.handle('fs:exists', async (_e, percorso: string): Promise<boolean> => {
    if (!dentroIlProgetto(percorso)) return false
    try {
      await stat(percorso)
      return true
    } catch {
      return false
    }
  })

}

// [Studio 1.5] Il .fav da aprire che arriva da fuori (doppio clic, seconda istanza).
let daAprire: string | null = null

export function impostaDaAprire(file: string | null): void {
  daAprire = file
}

/** La cartella del file diventa il progetto e il file si apre. */
async function apriStoria(file: string): Promise<OpenedProject & { openPath: string }> {
  const root = dirname(file)
  projectRoot = root
  return { root, tree: await alberoDelProgetto(root), openPath: file }
}
