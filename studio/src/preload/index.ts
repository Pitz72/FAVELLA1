import { contextBridge, ipcRenderer, webFrame } from 'electron'
import type {
  EngineEvent,
  SidecarStatus,
  FileNode,
  OpenedProject,
  CompileResult,
  SessionResult,
  WorldGraph,
  WorldSnapshot,
  SessionHistory,
  Savegame,
  Outline,
  SerializeSpec,
  SerializeResult,
  ReorderResult,
  ExportResult,
  WorldRules,
  WorldVariables,
  WorldRelations,
  WorldDialogues,
  WorldWords,
  WorldStory,
  WorldWinnability,
  StoryReorderResult,
  RenameResult,
  ReferencesResult,
  UpdaterStatus
} from '../shared/protocol'

/** I buffer non salvati degli altri file della storia (percorso → testo). */
type Fonti = Record<string, string>

// Superficie minima e tipizzata esposta al renderer. Nessun accesso diretto a
// Node o al processo figlio: tutto passa per IPC verso il main.
const api = {
  /** [Studio 0.10] Grandezza di tutta l'interfaccia (1 = 100%). */
  setZoom(fattore: number): void {
    webFrame.setZoomFactor(fattore)
  },
  /** Chiama un metodo RPC del motore FAVELLA via sidecar. */
  rpc<T = unknown>(method: string, params?: unknown): Promise<T> {
    return ipcRenderer.invoke('rpc', method, params)
  },
  /** Stato corrente del sidecar. */
  sidecarStatus(): Promise<SidecarStatus> {
    return ipcRenderer.invoke('sidecar:status')
  },
  /** Forza un riavvio del sidecar. */
  restartSidecar(): Promise<void> {
    return ipcRenderer.invoke('sidecar:restart')
  },
  /** [Studio 1.5] Il perché dell'ultimo stato del motore (es. perché non parte). */
  sidecarDetail(): Promise<string> {
    return ipcRenderer.invoke('sidecar:detail')
  },
  /** Ultime righe di stderr del motore (traceback Python), per la diagnostica. */
  sidecarLastError(): Promise<string> {
    return ipcRenderer.invoke('sidecar:lastError')
  },
  /**
   * Compila un file .fav e restituisce diagnostiche strutturate (Fase 2).
   * Se `source` è dato, compila il buffer live invece del contenuto su disco
   * (gli Includi sono comunque risolti dal disco rispetto alla cartella di `path`).
   */
  compile(path: string, source?: string, sources?: Fonti): Promise<CompileResult> {
    return ipcRenderer.invoke('rpc', 'compile', { path, source, sources })
  },
  // --- Sessione di gioco (Fase 3) ---
  /**
   * Avvia una partita compilando `path` (o il buffer live `source`, se dato).
   * Restituisce l'output iniziale e lo stato; su errore di compilazione,
   * `ok=false` con le diagnostiche d'autore.
   */
  startGame(path: string, source?: string, sources?: Fonti): Promise<SessionResult> {
    return ipcRenderer.invoke('rpc', 'session.start', { path, source, sources })
  },
  /** Invia un comando alla partita attiva (anche il numero/testo di un'opzione di dialogo). */
  sendCommand(command: string): Promise<SessionResult> {
    return ipcRenderer.invoke('rpc', 'session.send', { command })
  },
  /** Riavvia la partita rigiocando lo stesso sorgente da cui è nata. */
  resetGame(): Promise<SessionResult> {
    return ipcRenderer.invoke('rpc', 'session.reset', {})
  },

  // --- Mappa del mondo e Inspector (Fase 4) ---
  /**
   * Topologia del mondo per la Mappa. Senza `path` usa il mondo della partita
   * attiva; con `path` (+ `source`) compila il file/buffer per un'anteprima.
   */
  worldGraph(path?: string, source?: string, sources?: Fonti): Promise<WorldGraph> {
    return ipcRenderer.invoke('rpc', 'world.graph', path ? { path, source, sources } : {})
  },
  /** Stato live della partita attiva (posizione, turno, variabili, inventario, oggetti). */
  worldSnapshot(): Promise<WorldSnapshot> {
    return ipcRenderer.invoke('rpc', 'world.snapshot', {})
  },
  /** [Fase 5] History della partita (uno snapshot per turno) per il debugger. */
  sessionHistory(): Promise<SessionHistory> {
    return ipcRenderer.invoke('rpc', 'session.history', {})
  },

  // --- Editor visuali (Fase 6a) ---
  /**
   * Modello editabile di stanze/oggetti con lo span sorgente di ogni frase.
   * Senza `path` usa la storia della partita attiva; con `path` (+ `source`)
   * legge il file/buffer live.
   */
  worldOutline(path?: string, source?: string, sources?: Fonti): Promise<Outline> {
    return ipcRenderer.invoke('rpc', 'world.outline', path ? { path, source, sources } : {})
  },
  /** [Fase 6c] Modello editabile di regole/eventi con span sorgente. */
  worldRules(path?: string, source?: string, sources?: Fonti): Promise<WorldRules> {
    return ipcRenderer.invoke('rpc', 'world.rules', path ? { path, source, sources } : {})
  },
  /** [Stati] Modello editabile di stati/contatori con span sorgente. */
  worldVariables(path?: string, source?: string, sources?: Fonti): Promise<WorldVariables> {
    return ipcRenderer.invoke('rpc', 'world.variables', path ? { path, source, sources } : {})
  },
  /** [1.6.0 / B3] Modello editabile delle relazioni di prima classe con span sorgente. */
  worldRelations(path?: string, source?: string, sources?: Fonti): Promise<WorldRelations> {
    return ipcRenderer.invoke('rpc', 'world.relations', path ? { path, source, sources } : {})
  },
  /** [Fase 6b] Modello editabile di NPC/dialoghi con span sorgente. */
  worldDialogues(path?: string, source?: string, sources?: Fonti): Promise<WorldDialogues> {
    return ipcRenderer.invoke('rpc', 'world.dialogues', path ? { path, source, sources } : {})
  },
  /** [Studio 1.0] Parole e comandi: verbi d'autore, sinonimi, modo dei comandi. */
  worldWords(path?: string, source?: string, sources?: Fonti): Promise<WorldWords> {
    return ipcRenderer.invoke('rpc', 'world.words', path ? { path, source, sources } : {})
  },
  /** [1.6.0] Grafo di vincibilità: analisi statica (stanze/oggetti/finali) della storia. */
  worldWinnability(path?: string, source?: string, sources?: Fonti): Promise<WorldWinnability> {
    return ipcRenderer.invoke('rpc', 'world.winnability', path ? { path, source, sources } : {})
  },
  /** [Studio 1.5] La presentazione e le impostazioni della storia (titolo, autore, IFID…). */
  worldStory(path?: string, source?: string, sources?: Fonti): Promise<WorldStory> {
    return ipcRenderer.invoke('rpc', 'world.story', path ? { path, source, sources } : {})
  },
  /**
   * Genera la frase .fav canonica da una specifica strutturata (round-trip, scrittura).
   * [Studio 1.5] Con la storia (`path`, e i buffer non salvati) la frase si scrive nello
   * stile dell'autore: «aumenta la sete» e non «aumenta sete», «sulla plancia» e non «in plancia».
   */
  serializeStatement(spec: SerializeSpec, path?: string, source?: string, sources?: Fonti): Promise<SerializeResult> {
    return ipcRenderer.invoke('rpc', 'outline.serialize', path ? { ...spec, path, source, sources } : spec)
  },
  /** [Autoformat] Riordino canonico del sorgente di un file singolo. */
  reorderSource(path: string, source?: string): Promise<ReorderResult> {
    return ipcRenderer.invoke('rpc', 'source.reorder', { path, source })
  },
  /** [Studio 1.1] Riordino canonico di TUTTA la storia (ogni file, Includi compresi). */
  reorderStory(path: string, source?: string, sources?: Fonti): Promise<StoryReorderResult> {
    return ipcRenderer.invoke('rpc', 'story.reorder', { path, source, sources })
  },
  /** [Studio 1.1] Rinomina una stanza o un oggetto in tutte le frasi che lo citano. */
  renameEntity(
    path: string,
    source: string | undefined,
    sources: Fonti | undefined,
    name: string,
    newName: string
  ): Promise<RenameResult> {
    return ipcRenderer.invoke('rpc', 'entity.rename', { path, source, sources, name, newName })
  },
  /** [Studio 1.1] Le frasi che citano un'entità (ciò che l'eliminazione porterebbe via). */
  entityReferences(
    path: string,
    source: string | undefined,
    sources: Fonti | undefined,
    name: string
  ): Promise<ReferencesResult> {
    return ipcRenderer.invoke('rpc', 'entity.references', { path, source, sources, name })
  },
  /** [Fase 7] Genera l'HTML autoportante della storia (giocabile via Pyodide). */
  exportGameHtml(path: string, source?: string, sources?: Fonti): Promise<ExportResult> {
    return ipcRenderer.invoke('rpc', 'game.exportHtml', { path, source, sources })
  },
  /** [Fase 7] Salva su file l'HTML esportato (dialogo nativo). */
  writeExport(html: string, name: string): Promise<{ ok: boolean; path?: string }> {
    return ipcRenderer.invoke('game:writeExport', { html, name })
  },

  // --- Salvataggio partite (command-log) ---
  /** Esporta il salvataggio della partita attiva (sequenza di comandi + storia). */
  gameSave(): Promise<Savegame> {
    return ipcRenderer.invoke('rpc', 'session.save', {})
  },
  /** Carica un salvataggio: ricompila e ri-esegue i comandi. */
  gameLoad(save: Savegame): Promise<SessionResult> {
    return ipcRenderer.invoke('rpc', 'session.load', { save })
  },
  /** Mostra il dialogo «Salva con nome» e scrive il `.favsave`. */
  writeSaveFile(save: Savegame): Promise<{ ok: boolean; path?: string }> {
    return ipcRenderer.invoke('game:writeSave', save)
  },
  /** Mostra il dialogo «Apri» e legge un `.favsave` (null se annullato). */
  readSaveFile(): Promise<Savegame | null> {
    return ipcRenderer.invoke('game:readSave')
  },

  // --- Finestra di gioco dedicata (stile Godot) ---
  /** [IDE] Apre la finestra di gioco passando il file attivo (e il buffer live). */
  openGameWindow(path: string, source?: string, sources?: Fonti): Promise<void> {
    return ipcRenderer.invoke('game:open', { path, source, sources })
  },
  /** [finestra di gioco] Recupera il payload di lancio (path + buffer) dall'IDE. */
  gameLaunchPayload(): Promise<{ path: string; source?: string; sources?: Fonti } | null> {
    return ipcRenderer.invoke('game:launchPayload')
  },
  /** [finestra di gioco] Notifica di rilancio (l'IDE ha ripremuto ▶ Gioca). */
  onGameRelaunch(cb: (payload: { path: string; source?: string; sources?: Fonti } | null) => void): () => void {
    const handler = (_e: unknown, payload: { path: string; source?: string; sources?: Fonti } | null): void =>
      cb(payload)
    ipcRenderer.on('game-relaunch', handler)
    return () => ipcRenderer.removeListener('game-relaunch', handler)
  },

  // --- Guardia «modifiche non salvate» in uscita ---
  /** Conferma la chiusura della finestra IDE (dopo aver gestito i file sporchi). */
  confirmClose(): Promise<void> {
    return ipcRenderer.invoke('app:confirmClose')
  },
  /** Il main chiede al renderer di gestire la chiusura (guardia file non salvati). */
  onRequestClose(callback: () => void): () => void {
    // [Studio 1.5] Prima di tutto: «ricevuto». Se il main non lo sente, chiede lui.
    const handler = (): void => {
      ipcRenderer.send('app:close-ack')
      callback()
    }
    ipcRenderer.on('app:request-close', handler)
    return () => ipcRenderer.removeListener('app:request-close', handler)
  },

  // --- Una partita sola nel motore: chi la sta usando ---
  /** Dice al main che questa finestra prende la partita ('studio' = la Prova). */
  claimGame(chi: 'studio' | 'finestra'): void {
    ipcRenderer.send('game:claim', chi)
  },
  /** La partita è passata a una finestra (questa o l'altra). */
  onGameOwner(callback: (chi: 'studio' | 'finestra') => void): () => void {
    const handler = (_e: unknown, chi: 'studio' | 'finestra'): void => callback(chi)
    ipcRenderer.on('game:owner', handler)
    return () => ipcRenderer.removeListener('game:owner', handler)
  },

  // --- Sincronizzazione fra finestra di gioco e IDE (Fase 6a) ---
  /** [finestra di gioco] Notifica l'IDE che la partita è avanzata (turno/avvio/reset). */
  notifyGameAdvanced(): void {
    ipcRenderer.send('game:advanced')
  },
  /** [IDE] Sottoscrive l'avanzamento della partita (per aggiornare i pannelli live). */
  onGameAdvanced(callback: () => void): () => void {
    const handler = (): void => callback()
    ipcRenderer.on('game-advanced', handler)
    return () => ipcRenderer.removeListener('game-advanced', handler)
  },

  /** Sottoscrive gli eventi del motore (ready, notifiche, cambi di stato). */
  onEngineEvent(callback: (event: EngineEvent) => void): () => void {
    const handler = (_e: unknown, event: EngineEvent): void => callback(event)
    ipcRenderer.on('engine-event', handler)
    return () => ipcRenderer.removeListener('engine-event', handler)
  },

  // --- File system (Fase 1) ---
  /** Apre il dialog di sistema per scegliere una cartella-progetto. */
  openProject(): Promise<OpenedProject | null> {
    return ipcRenderer.invoke('project:open')
  },
  /** [Studio 1.5] La storia passata dal sistema (doppio clic su un .fav), se ce n'è una. */
  openRequestedStory(): Promise<(OpenedProject & { openPath: string }) | null> {
    return ipcRenderer.invoke('project:openRequested')
  },
  /** [Studio 1.5] Il sistema chiede di aprire una storia mentre Studio è già aperto. */
  onStoryRequested(callback: () => void): () => void {
    const handler = (): void => callback()
    ipcRenderer.on('app:file-da-aprire', handler)
    return () => ipcRenderer.removeListener('app:file-da-aprire', handler)
  },
  /** Apre una storia (.fav): la sua cartella diventa il progetto e il file si apre. */
  openStoryFile(): Promise<(OpenedProject & { openPath: string }) | null> {
    return ipcRenderer.invoke('project:openFile')
  },
  /** Crea un nuovo progetto: cartella + nome scelti dall'utente, una storia di partenza, e lo apre. */
  newProject(): Promise<(OpenedProject & { openPath: string }) | null> {
    return ipcRenderer.invoke('project:new')
  },
  /** [1.2.1] La storia d'esempio della guida, copiata nei Documenti la prima volta. */
  openExample(): Promise<(OpenedProject & { openPath: string }) | null> {
    return ipcRenderer.invoke('project:openExample')
  },
  /** [1.2.1] La guida in PDF, nel lettore del sistema. */
  openGuide(): Promise<{ ok: boolean; message?: string }> {
    return ipcRenderer.invoke('help:openGuide')
  },
  /** [Studio 1.1] «Salva con nome»: il dialogo di sistema, dentro la cartella del progetto. */
  chooseSavePath(defaultName: string): Promise<string | null> {
    return ipcRenderer.invoke('dialog:savePath', defaultName)
  },
  /**
   * [Studio 1.1] «Salva il progetto come…»: copia tutta la cartella in una cartella vuota
   * scelta dall'utente (scrivendo sopra i testi non salvati) e la apre come progetto.
   */
  saveProjectAs(
    overrides: Record<string, string>
  ): Promise<{ root: string; tree: FileNode[]; oldRoot: string } | null> {
    return ipcRenderer.invoke('project:copyTo', overrides)
  },
  /** Ricarica l'albero dei file di un progetto già aperto. */
  refreshTree(root: string): Promise<FileNode[]> {
    return ipcRenderer.invoke('project:tree', root)
  },
  /** Dice se un file esiste (dentro il progetto aperto). */
  pathExists(path: string): Promise<boolean> {
    return ipcRenderer.invoke('fs:exists', path)
  },
  /** Legge il contenuto testuale di un file. */
  readFile(path: string): Promise<string> {
    return ipcRenderer.invoke('fs:read', path)
  },
  /** Scrive il contenuto testuale di un file. */
  writeFile(path: string, content: string): Promise<void> {
    return ipcRenderer.invoke('fs:write', path, content)
  },

  // --- Auto-updater ---
  /** Controlla se sono disponibili aggiornamenti su GitHub Releases. */
  checkForUpdates(manual = false): Promise<void> {
    return ipcRenderer.invoke('updater:check', manual)
  },
  /** Avvia il download dell'aggiornamento. */
  downloadUpdate(): Promise<void> {
    return ipcRenderer.invoke('updater:download')
  },
  /** Avvia l'installazione e chiude Studio (chiamarla DOPO la guardia «non salvato»). */
  installUpdate(): Promise<{ ok: boolean; message?: string }> {
    return ipcRenderer.invoke('updater:install')
  },
  /** Se Studio può controllare da solo gli aggiornamenti (null = non ancora chiesto). */
  getAutoUpdates(): Promise<boolean | null> {
    return ipcRenderer.invoke('updater:getAuto')
  },
  /** Ricorda la risposta: true = controlla all'avvio, false = mai da solo. */
  setAutoUpdates(attivi: boolean): Promise<void> {
    return ipcRenderer.invoke('updater:setAuto', attivi)
  },
  /** Restituisce lo stato corrente dell'updater. */
  getUpdaterStatus(): Promise<UpdaterStatus> {
    return ipcRenderer.invoke('updater:getStatus')
  },
  /** Ascolta i cambi di stato dell'updater (available, downloading, ready, ecc.). */
  onUpdaterStatus(callback: (status: UpdaterStatus) => void): () => void {
    const handler = (_e: Electron.IpcRendererEvent, status: UpdaterStatus): void => {
      callback(status)
    }
    ipcRenderer.on('updater:status', handler)
    return () => {
      ipcRenderer.removeListener('updater:status', handler)
    }
  }
}

contextBridge.exposeInMainWorld('favella', api)

export type FavellaApi = typeof api
