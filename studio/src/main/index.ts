import { app, BrowserWindow, ipcMain, shell, dialog, Menu, screen, session } from 'electron'
import { readFile } from 'fs/promises'
import { existsSync } from 'fs'
import { join, resolve } from 'path'
import { Sidecar } from './sidecar'
import { registraFileSystemIPC, scriviFileAtomico, dentroIlProgetto, impostaDaAprire } from './fsapi'
import { avviaAggiornamenti } from './updater'
import { leggiImpostazioni, scriviImpostazioni } from './impostazioni'
import type { EngineEvent, Savegame } from '../shared/protocol'

// [Studio 1.5] Una sola finestra di Studio alla volta. Una seconda apertura (anche il
// doppio clic su un .fav) passa alla prima: due Studio sulla stessa storia salvavano uno
// sopra l'altro senza accorgersene.
const primaIstanza = app.requestSingleInstanceLock()
if (!primaIstanza) app.quit()

/** Il primo .fav fra gli argomenti di avvio (il doppio clic su una storia), se c'è. */
function storiaDagliArgomenti(argv: string[]): string | null {
  const f = argv.slice(1).find((a) => !a.startsWith('-') && a.toLowerCase().endsWith('.fav') && existsSync(a))
  return f ? resolve(f) : null
}

/** In sviluppo la pagina la serve Vite; nell'app installata mai (niente variabili d'ambiente). */
const DEV_URL = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL']

let mainWindow: BrowserWindow | null = null
let gameWindow: BrowserWindow | null = null
let sidecar: Sidecar | null = null
// Payload (path + buffer live + buffer degli altri file della storia) passato dall'IDE
// alla finestra di gioco al lancio.
let gameLaunch: { path: string; source?: string; sources?: Record<string, string> } | null = null
// Chiusura in due tempi. Ogni richiesta di chiusura (la finestra, Alt+F4, Cmd+Q, un
// aggiornamento) passa prima dal renderer, che conosce i file non salvati e chiede; solo
// quando il renderer conferma (`app:confirmClose`) si ferma il motore e si esce davvero.
// Prima della 1.2 il motore si fermava SUBITO all'uscita: se poi si annullava, Studio
// restava aperto senza motore.
let uscitaConfermata = false
let uscitaInCorso = false

/** Ferma il motore e chiude l'app (dopo la conferma del renderer). */
function esciDavvero(): void {
  if (uscitaInCorso) return
  uscitaInCorso = true
  const s = sidecar
  sidecar = null
  void (s ? s.stop() : Promise.resolve()).finally(() => {
    uscitaConfermata = true
    app.quit()
  })
}

// [Studio 1.5] Il renderer deve dire «ho ricevuto la domanda» entro qualche secondo:
// se non lo fa (bloccato, o la pagina non c'è più) si chiede qui, con un dialogo del
// sistema. Prima Studio poteva diventare impossibile da chiudere.
let attesaRisposta: NodeJS.Timeout | null = null
let dialogoNonRisponde = false

async function chiediSeChiudereComunque(): Promise<void> {
  const w = mainWindow
  if (dialogoNonRisponde || !w || w.isDestroyed()) return
  dialogoNonRisponde = true
  try {
    const r = await dialog.showMessageBox(w, {
      type: 'warning',
      buttons: ['Chiudi comunque', 'Aspetta'],
      defaultId: 1,
      cancelId: 1,
      title: 'Favella Studio',
      message: 'Favella Studio non risponde.',
      detail: 'Se lo chiudi adesso, le modifiche non salvate vanno perse.'
    })
    if (r.response === 0) esciDavvero()
  } finally {
    dialogoNonRisponde = false
  }
}

/** Chiede al renderer di gestire la chiusura; senza finestra si esce subito. */
function chiediChiusura(): void {
  if (uscitaInCorso) return
  const w = mainWindow
  // Un renderer andato in crash non può più rispondere: si esce senza chiedere.
  if (!w || w.isDestroyed() || w.webContents.isDestroyed() || w.webContents.isCrashed()) {
    esciDavvero()
    return
  }
  // La domanda deve vedersi: anche con la finestra ridotta a icona o dietro a un'altra.
  if (w.isMinimized()) w.restore()
  w.show()
  w.focus()
  w.webContents.send('app:request-close')
  if (!attesaRisposta) {
    attesaRisposta = setTimeout(() => {
      attesaRisposta = null
      void chiediSeChiudereComunque()
    }, 4000)
  }
}

/** Ricorda dove e quanto grande era la finestra principale. */
function ricordaFinestra(w: BrowserWindow): void {
  const b = w.getNormalBounds()
  scriviImpostazioni({ finestra: { x: b.x, y: b.y, width: b.width, height: b.height, massimizzata: w.isMaximized() } })
}

// Chi sta usando la partita nel motore: lo Studio (la Prova) o la finestra di gioco. La
// sessione è una sola: quando passa all'altra finestra, quella di prima lo deve sapere.
type Proprietario = 'studio' | 'finestra'
function annunciaProprietario(chi: Proprietario): void {
  for (const w of [mainWindow, gameWindow]) {
    if (w && !w.isDestroyed() && !w.webContents.isDestroyed()) w.webContents.send('game:owner', chi)
  }
}

// Icona della finestra (Linux e sviluppo; su Windows/macOS la dà il pacchetto).
// In produzione il file può non esserci: allora si lascia quella del sistema.
function iconaFinestra(): string | undefined {
  const percorso = join(__dirname, '../../branding/icone/icon.png')
  return existsSync(percorso) ? percorso : undefined
}

// La barra dei menu (File, Modifica…) non serve: Studio ha i suoi comandi dentro la
// finestra, e una barra vuota a metà schermo è solo rumore. Su macOS la barra dei menu
// è del sistema e da lì passano ⌘C, ⌘V, ⌘Q: se ne lascia una minima, con i soli ruoli.
function impostaMenu(): void {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    )
  } else {
    Menu.setApplicationMenu(null)
  }
}

function createWindow(): void {
  // [Studio 1.5] Si riapre dove la si era lasciata, se quel posto è ancora su uno schermo.
  const salvata = leggiImpostazioni().finestra
  const visibile =
    salvata && salvata.x !== undefined && salvata.y !== undefined
      ? screen.getAllDisplays().some((d) => {
          const a = d.workArea
          return salvata.x! < a.x + a.width - 80 && salvata.x! + salvata.width > a.x + 80 && salvata.y! >= a.y - 10 && salvata.y! < a.y + a.height - 80
        })
      : false
  mainWindow = new BrowserWindow({
    width: salvata?.width ?? 1400,
    height: salvata?.height ?? 900,
    ...(visibile ? { x: salvata!.x, y: salvata!.y } : {}),
    minWidth: 900,
    minHeight: 600,
    show: false,
    backgroundColor: '#1a1a1e',
    title: 'Favella Studio',
    icon: iconaFinestra(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Il controllo ortografico scaricherebbe i dizionari da internet (su Linux): Studio
      // non si collega da solo, e le storie hanno parole inventate.
      spellcheck: false
    }
  })
  mainWindow.setMenuBarVisibility(false)
  if (salvata?.massimizzata) mainWindow.maximize()

  // Senza menu non ci sono più le scorciatoie degli strumenti di sviluppo: in sviluppo
  // (non nell'app installata) si rimettono a mano.
  if (!app.isPackaged) {
    mainWindow.webContents.on('before-input-event', (_e, input) => {
      const aperti = input.key === 'F12' || (input.control && input.shift && input.key.toLowerCase() === 'i')
      if (input.type === 'keyDown' && aperti) mainWindow?.webContents.toggleDevTools()
    })
  }

  mainWindow.on('ready-to-show', () => mainWindow?.show())

  // Guardia «modifiche non salvate»: vedi chiediChiusura / esciDavvero.
  mainWindow.on('close', (e) => {
    if (mainWindow && !mainWindow.isDestroyed()) ricordaFinestra(mainWindow)
    if (uscitaConfermata) return
    e.preventDefault()
    chiediChiusura()
  })
  // La pagina bloccata (un ciclo senza fine) o andata in crash: lo si dice, e si offre
  // di ricaricarla. Prima la si perdeva in silenzio e la chiusura usciva senza chiedere.
  mainWindow.on('unresponsive', () => void chiediSeChiudereComunque())
  mainWindow.webContents.on('render-process-gone', async (_e, dettagli) => {
    if (uscitaInCorso || dettagli.reason === 'clean-exit') return
    const w = mainWindow
    if (!w || w.isDestroyed()) return
    const r = await dialog.showMessageBox(w, {
      type: 'error',
      buttons: ['Riapri', 'Esci'],
      defaultId: 0,
      cancelId: 0,
      title: 'Favella Studio',
      message: 'La finestra di Favella Studio si è chiusa per un errore.',
      detail: 'Riaprila: le storie salvate sono al sicuro sul disco; il testo non ancora salvato, purtroppo, no.'
    })
    if (r.response === 0) w.reload()
    else esciDavvero()
  })

  // Dev: URL del renderer servito da Vite (HMR). Prod: file statico buildato.
  const devUrl = DEV_URL
  if (devUrl) {
    mainWindow.loadURL(devUrl)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function createGameWindow(): void {
  // Finestra di gioco dedicata (stile Godot): stessa build del renderer, caricata
  // con l'hash '#game' che ne seleziona la radice React (vedi main.tsx).
  if (gameWindow && !gameWindow.isDestroyed()) {
    if (gameWindow.isMinimized()) gameWindow.restore()
    gameWindow.focus()
    gameWindow.webContents.send('game-relaunch', gameLaunch)
    return
  }
  gameWindow = new BrowserWindow({
    width: 1180,
    height: 820,
    minWidth: 820,
    minHeight: 560,
    show: false,
    backgroundColor: '#15151a',
    title: 'Favella — Gioco',
    icon: iconaFinestra(),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })
  gameWindow.setMenuBarVisibility(false)
  gameWindow.on('ready-to-show', () => gameWindow?.show())
  gameWindow.on('closed', () => {
    gameWindow = null
    // La partita torna libera: lo Studio può riprenderla nella Prova.
    annunciaProprietario('studio')
  })

  const devUrl = DEV_URL
  if (devUrl) {
    gameWindow.loadURL(`${devUrl}#game`)
  } else {
    gameWindow.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'game' })
  }
}

function startSidecar(): void {
  const emit = (event: EngineEvent): void => {
    // A tutte e due le finestre: anche quella di gioco deve sapere che il motore è
    // ripartito. In chiusura una finestra può essere già distrutta: non scriverci sopra.
    for (const w of [mainWindow, gameWindow]) {
      if (w && !w.isDestroyed() && !w.webContents.isDestroyed()) w.webContents.send('engine-event', event)
    }
  }
  sidecar = new Sidecar(emit)
  sidecar.start()
}

// [Studio 1.5] Nessuna finestra di Studio va altrove: niente navigazione, niente finestre
// nuove, niente permessi (microfono, posizione…). I link esterni si aprono nel browser,
// e solo se sono pagine web.
app.on('web-contents-created', (_e, contenuti) => {
  contenuti.on('will-navigate', (ev, url) => {
    if (DEV_URL && url.startsWith(DEV_URL)) return
    ev.preventDefault()
  })
  contenuti.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) void shell.openExternal(url).catch(() => undefined)
    return { action: 'deny' }
  })
})

// Una seconda apertura di Studio: si porta davanti questa, e si apre la storia passata.
app.on('second-instance', (_e, argv) => {
  const w = mainWindow
  if (w && !w.isDestroyed()) {
    if (w.isMinimized()) w.restore()
    w.show()
    w.focus()
  }
  const storia = storiaDagliArgomenti(argv)
  if (storia) {
    impostaDaAprire(storia)
    w?.webContents.send('app:file-da-aprire')
  }
})

app.whenReady().then(() => {
  if (!primaIstanza) return
  impostaMenu()
  session.defaultSession.setPermissionRequestHandler((_w, _permesso, risposta) => risposta(false))
  impostaDaAprire(storiaDagliArgomenti(process.argv))
  // Canale RPC unico: il renderer chiede, il main inoltra al sidecar. Un percorso di
  // storia deve stare nel progetto aperto (il motore legge dal disco quello che gli si dà).
  ipcMain.handle('rpc', async (_e, method: string, params: unknown) => {
    if (!sidecar) throw new Error('Il motore non è ancora partito.')
    const percorso = (params as { path?: unknown } | null)?.path
    if (typeof percorso === 'string' && !dentroIlProgetto(percorso)) {
      throw new Error('Accesso negato: la storia è fuori dalla cartella del progetto.')
    }
    return sidecar.request(method, params)
  })
  ipcMain.handle('sidecar:status', () => sidecar?.getStatus() ?? 'stopped')
  ipcMain.handle('sidecar:detail', () => sidecar?.getDetail() ?? '')
  ipcMain.handle('sidecar:lastError', () => sidecar?.getLastStderr() ?? '')
  ipcMain.handle('sidecar:restart', async () => {
    if (sidecar) await sidecar.restart()
    else startSidecar()
  })
  // Il renderer ha ricevuto la domanda di chiusura: non serve il dialogo di riserva.
  ipcMain.on('app:close-ack', () => {
    if (attesaRisposta) {
      clearTimeout(attesaRisposta)
      attesaRisposta = null
    }
  })
  ipcMain.on('game:claim', (_e, chi: Proprietario) => annunciaProprietario(chi))

  // Finestra di gioco dedicata: l'IDE passa path + buffer live, poi la finestra
  // li recupera al caricamento e avvia la partita.
  ipcMain.handle('game:open', (_e, payload: { path: string; source?: string; sources?: Record<string, string> }) => {
    gameLaunch = payload
    createGameWindow()
    annunciaProprietario('finestra')
  })
  ipcMain.handle('game:launchPayload', () => gameLaunch)

  // La finestra di gioco segnala un avanzamento: inoltralo all'IDE perché
  // ricarichi i pannelli live (Stato/Debug/Mappa) dal sidecar condiviso.
  ipcMain.on('game:advanced', () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
      mainWindow.webContents.send('game-advanced')
    }
  })

  // Salvataggio partite su file .favsave (dialoghi nativi + I/O sul main).
  ipcMain.handle('game:writeSave', async (_e, save: unknown) => {
    const win = gameWindow ?? mainWindow ?? undefined
    const res = await dialog.showSaveDialog(win!, {
      title: 'Salva partita',
      defaultPath: 'partita.favsave',
      filters: [{ name: 'Partita Favella', extensions: ['favsave'] }]
    })
    if (res.canceled || !res.filePath) return { ok: false }
    await scriviFileAtomico(res.filePath, JSON.stringify(save, null, 2))
    return { ok: true, path: res.filePath }
  })
  ipcMain.handle('game:writeExport', async (_e, payload: { html: string; name: string }) => {
    const win = mainWindow ?? undefined
    const res = await dialog.showSaveDialog(win!, {
      title: 'Esporta gioco (HTML)',
      defaultPath: (payload.name || 'gioco') + '.html',
      filters: [{ name: 'Gioco FAVELLA (HTML)', extensions: ['html'] }]
    })
    if (res.canceled || !res.filePath) return { ok: false }
    await scriviFileAtomico(res.filePath, payload.html)
    return { ok: true, path: res.filePath }
  })
  ipcMain.handle('game:readSave', async () => {
    const win = gameWindow ?? mainWindow ?? undefined
    const res = await dialog.showOpenDialog(win!, {
      title: 'Carica partita',
      properties: ['openFile'],
      filters: [{ name: 'Partita Favella', extensions: ['favsave'] }]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    // Validazione di forma: un file corrotto o di formato estraneo non deve
    // fallire in silenzio (l'utente deve sapere PERCHÉ il caricamento non va).
    try {
      const save = JSON.parse(await readFile(res.filePaths[0], 'utf-8')) as Partial<Savegame>
      const valido =
        typeof save === 'object' && save !== null &&
        typeof save.path === 'string' &&
        Array.isArray(save.commands) &&
        save.commands.every((c) => typeof c === 'string') &&
        typeof save.turn === 'number'
      if (!valido) throw new Error('formato non riconosciuto')
      return save
    } catch (err) {
      dialog.showMessageBox(win!, {
        type: 'error',
        title: 'Caricamento partita',
        message: 'Il file di salvataggio è danneggiato o non è una partita Favella.',
        detail: err instanceof Error ? err.message : String(err)
      })
      return null
    }
  })

  // Guardia «modifiche non salvate»: il dialogo è un modal React integrato nel
  // renderer (stile IDE). Qui resta solo la conferma di chiusura effettiva.
  ipcMain.handle('app:confirmClose', () => {
    esciDavvero()
  })

  registraFileSystemIPC()

  startSidecar()
  createWindow()
  avviaAggiornamenti(() => mainWindow, esciDavvero)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit() // l'arresto del sidecar è centralizzato in before-quit
  }
})

// Uscita dall'app (Cmd+Q, menu di sistema): come la chiusura della finestra, passa prima
// dalla guardia «modifiche non salvate». Lo stop del motore (graduale, max ~3 s, niente
// processi Python orfani) avviene in esciDavvero, dopo la conferma.
app.on('before-quit', (e) => {
  if (uscitaConfermata || !primaIstanza) return
  e.preventDefault()
  chiediChiusura()
})
