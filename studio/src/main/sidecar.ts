import { ChildProcessWithoutNullStreams, spawn } from 'child_process'
import { createInterface, Interface } from 'readline'
import { existsSync } from 'fs'
import { join, resolve } from 'path'
import { app } from 'electron'
import type { RpcResponse, EngineEvent, SidecarStatus } from '../shared/protocol'

// Quanto può durare UNA richiesta, da quando il motore la riceve (ms). Il motore ne
// serve una alla volta: il tempo passato in coda non conta.
const TIMEOUTS: Record<string, number> = {
  ping: 5000,
  'engine.version': 5000,
  'engine.lexicon': 5000,
  'session.send': 20000,
  'session.save': 10000,
  'session.history': 10000,
  'game.exportHtml': 90000
}
const DEFAULT_TIMEOUT = 45000
const MAX_RESTART_BACKOFF = 10000
/** Dopo tanti riavvii di fila senza che il motore arrivi a «pronto», ci si ferma. */
const MAX_RIAVVII = 5

interface Richiesta {
  id: number
  method: string
  frame: string
  resolve: (value: unknown) => void
  reject: (reason: Error) => void
}

/**
 * Client del sidecar Python: lo lancia, gli parla in NDJSON, ne sorveglia il ciclo di
 * vita e lo riavvia con backoff in caso di crash. Espone request() (promessa per id) ed
 * emette EngineEvent verso le finestre.
 *
 * [Studio 1.5] Il motore è un processo a un filo: serve una richiesta alla volta. Qui le
 * richieste stanno in FILA e se ne manda una sola per volta; il tempo massimo parte
 * quando la richiesta arriva al motore. Fino alla 1.4 il tempo partiva alla chiamata:
 * dopo una modifica Studio chiede otto modelli in un colpo e, su una storia grande, gli
 * ultimi scadevano mentre aspettavano il loro turno (e il motore li eseguiva lo stesso).
 * Se una richiesta supera il suo tempo, il motore è bloccato: lo si riavvia.
 */
export class Sidecar {
  private child: ChildProcessWithoutNullStreams | null = null
  private rl: Interface | null = null
  private vivo = false
  private fila: Richiesta[] = []
  private inCorso: Richiesta | null = null
  private timerInCorso: NodeJS.Timeout | null = null
  private nextId = 1
  private restartAttempts = 0
  private stopped = false
  private status: SidecarStatus = 'stopped'
  private dettaglio: string | undefined
  // Ultime righe di stderr del processo Python: è lì che finiscono i traceback
  // del motore. Conservate per la diagnostica visibile all'utente.
  private stderrTail: string[] = []

  constructor(private emit: (event: EngineEvent) => void) {}

  /** Risolve eseguibile Python e script in dev, oppure l'exe PyInstaller in prod. */
  private resolveCommand(): { cmd: string; args: string[]; cwd: string } {
    if (app.isPackaged) {
      const engineDir = join(process.resourcesPath, 'engine')
      // Il sidecar congelato (PyInstaller) ha il nome dipendente dall'OS: .exe su
      // Windows, senza estensione su macOS/Linux. Combacia con gli extraResources
      // per-piattaforma in package.json.
      const bin = process.platform === 'win32' ? 'favella_engine.exe' : 'favella_engine'
      return { cmd: join(engineDir, bin), args: [], cwd: engineDir }
    }
    // Dev: il repo FAVELLA è la cartella padre di studio/ (app path).
    const repoRoot = resolve(app.getAppPath(), '..')
    const venvPy =
      process.platform === 'win32' ? join(repoRoot, '.venv', 'Scripts', 'python.exe') : join(repoRoot, '.venv', 'bin', 'python')
    const cmd = existsSync(venvPy) ? venvPy : process.platform === 'win32' ? 'python' : 'python3'
    return { cmd, args: [join(repoRoot, 'favella_server.py')], cwd: repoRoot }
  }

  start(): void {
    this.stopped = false
    this.setStatus('starting')
    const { cmd, args, cwd } = this.resolveCommand()

    // App impacchettata con motore mancante (build fatto senza il passo
    // PyInstaller, o file tolto dall'antivirus): errore FATALE ed esplicito.
    if (app.isPackaged && !existsSync(cmd)) {
      this.stopped = true
      this.setStatus('crashed', 'Installazione danneggiata: il motore (favella_engine) non è presente. Reinstalla Favella Studio.')
      return
    }

    let child: ChildProcessWithoutNullStreams
    try {
      child = spawn(cmd, args, {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true,
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }
      }) as ChildProcessWithoutNullStreams
    } catch (e) {
      this.setStatus('crashed', String(e))
      this.scheduleRestart()
      return
    }
    this.child = child
    this.vivo = true

    // Se il motore muore mentre gli si sta scrivendo, il pipe dà errore (EPIPE/EOF):
    // senza questo ascoltatore sarebbe un'eccezione non gestita nel processo principale.
    child.stdin.on('error', () => {
      /* ci pensa 'exit' */
    })

    this.rl = createInterface({ input: child.stdout })
    this.rl.on('line', (line) => this.handleLine(line))

    child.stderr.on('data', (d) => {
      // I traceback del motore finiscono qui: log diagnostico, mai sul protocollo.
      const testo = d.toString().trimEnd()
      console.error('[sidecar stderr]', testo)
      for (const riga of testo.split('\n')) this.stderrTail.push(riga)
      if (this.stderrTail.length > 120) this.stderrTail.splice(0, this.stderrTail.length - 120)
    })

    let finito = false
    const terminato = (motivo: string): void => {
      if (finito || this.child !== child) return
      finito = true
      this.vivo = false
      this.child = null
      this.failAll(new Error('Il motore si è fermato: riprova fra un istante.'))
      if (!this.stopped) {
        // Nel dettaglio passa anche l'ultima riga utile di stderr: di solito è
        // la riga finale del traceback Python (l'eccezione), la più parlante.
        const ultima = [...this.stderrTail].reverse().find((r) => r.trim() !== '')
        this.setStatus('crashed', motivo + (ultima ? ` — ${ultima.trim()}` : ''))
        this.scheduleRestart()
      }
    }
    child.on('exit', (code, signal) => terminato(`code=${code} signal=${signal}`))
    child.on('error', (err) => terminato(err.message))
  }

  private handleLine(line: string): void {
    line = line.trim()
    if (!line) return
    let msg: RpcResponse & { method?: string; params?: unknown }
    try {
      msg = JSON.parse(line)
    } catch {
      console.error('[sidecar] riga non-JSON ignorata:', line.slice(0, 200))
      return
    }

    // Notifica (senza id): server/ready o eventi del gioco.
    if (msg.id === undefined || msg.id === null) {
      if (msg.method === 'server/ready') {
        this.restartAttempts = 0
        this.setStatus('ready')
        this.emit({ kind: 'ready', data: msg.params as never })
        this.prossima()
      } else if (msg.method) {
        this.emit({ kind: 'notification', method: msg.method, params: msg.params })
      }
      return
    }

    const r = this.inCorso
    if (!r || r.id !== msg.id) return // risposta tardiva a una richiesta già scaduta
    this.chiudiInCorso()
    if (msg.error) {
      const err = new Error(msg.error.message) as Error & { code?: number; data?: unknown }
      err.code = msg.error.code
      err.data = msg.error.data
      r.reject(err)
    } else {
      r.resolve(msg.result)
    }
    this.prossima()
  }

  /** Invia una richiesta RPC e restituisce una promessa sul risultato. */
  request<T = unknown>(method: string, params?: unknown): Promise<T> {
    return new Promise<T>((res, rej) => {
      if (this.stopped) {
        rej(new Error('Il motore è fermo.'))
        return
      }
      const id = this.nextId++
      const frame = JSON.stringify({ jsonrpc: '2.0', id, method, params: params ?? {} }) + '\n'
      this.fila.push({ id, method, frame, resolve: res as (v: unknown) => void, reject: rej })
      this.prossima()
    })
  }

  /** Manda la prossima richiesta in fila, se il motore è pronto e libero. */
  private prossima(): void {
    if (this.inCorso || this.status !== 'ready' || !this.vivo || !this.child) return
    const r = this.fila.shift()
    if (!r) return
    this.inCorso = r
    const ms = TIMEOUTS[r.method] ?? DEFAULT_TIMEOUT
    this.timerInCorso = setTimeout(() => {
      if (this.inCorso !== r) return
      this.chiudiInCorso()
      r.reject(new Error(`Il motore non ha risposto in tempo (${Math.round(ms / 1000)} secondi): lo riavvio.`))
      // Il motore serve una richiesta alla volta: se è bloccato, tutto il resto aspetta.
      this.riavvia('bloccato')
    }, ms)
    const stdin = this.child.stdin
    if (!stdin.writable) return
    stdin.write(r.frame)
  }

  private chiudiInCorso(): void {
    if (this.timerInCorso) clearTimeout(this.timerInCorso)
    this.timerInCorso = null
    this.inCorso = null
  }

  private failAll(err: Error): void {
    const r = this.inCorso
    this.chiudiInCorso()
    r?.reject(err)
    // Le richieste in fila non sono ancora partite: le si rimanda al motore nuovo.
  }

  private scheduleRestart(): void {
    if (this.stopped) return
    this.restartAttempts++
    if (this.restartAttempts > MAX_RIAVVII) {
      // Un motore che muore appena parte (file in quarantena, installazione rovinata)
      // non si riavvia all'infinito: si dice che cosa succede e si aspetta l'utente.
      this.stopped = true
      for (const r of this.fila.splice(0)) r.reject(new Error('Il motore non riesce a partire.'))
      this.setStatus('crashed', `Il motore non riesce a partire (${MAX_RIAVVII} tentativi). ${this.dettaglio ?? ''}`.trim())
      return
    }
    const backoff = Math.min(500 * 2 ** (this.restartAttempts - 1), MAX_RESTART_BACKOFF)
    this.setStatus('restarting', `tentativo ${this.restartAttempts} fra ${backoff} ms`)
    setTimeout(() => {
      if (!this.stopped && !this.child) this.start()
    }, backoff)
  }

  /** Ferma il processo attuale (anche se è bloccato) e ne avvia uno nuovo. */
  private riavvia(motivo: string): void {
    const child = this.child
    if (!child) return
    this.uccidi(child)
    // 'exit' farà il resto (stato «crashed» → riavvio con backoff).
    this.dettaglio = motivo
  }

  private uccidi(child: ChildProcessWithoutNullStreams): void {
    try {
      if (process.platform === 'win32' && child.pid) {
        // Percorso completo: un «taskkill» nella cartella corrente non deve vincere.
        const taskkill = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe')
        const k = spawn(taskkill, ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true })
        k.on('error', () => child.kill())
      } else {
        child.kill('SIGKILL')
      }
    } catch {
      /* già morto */
    }
  }

  private setStatus(status: SidecarStatus, detail?: string): void {
    this.status = status
    if (detail !== undefined || status === 'ready') this.dettaglio = detail
    this.emit({ kind: 'status', status, detail })
  }

  getStatus(): SidecarStatus {
    return this.status
  }

  /** Il perché dell'ultimo stato (es. il motivo di un errore), se c'è. */
  getDetail(): string | undefined {
    return this.dettaglio
  }

  /** Ultime righe di stderr del motore (traceback): per la diagnostica utente. */
  getLastStderr(): string {
    return this.stderrTail.join('\n')
  }

  /** Riavvio chiesto dall'utente: azzera i tentativi e riparte. */
  async restart(): Promise<void> {
    await this.stop()
    this.restartAttempts = 0
    this.start()
  }

  /**
   * Arresto graduale con escalation: chiude stdin (il server Python esce da solo
   * a EOF), attende fino a 2s, poi termina forzatamente. Su Windows usa
   * taskkill /T per abbattere anche eventuali figli del bundle PyInstaller.
   * Garantisce che non restino processi Python orfani alla chiusura dell'app.
   */
  stop(): Promise<void> {
    this.stopped = true
    this.failAll(new Error('Il motore si sta fermando.'))
    for (const r of this.fila.splice(0)) r.reject(new Error('Il motore si sta fermando.'))
    this.rl?.close()
    const child = this.child
    this.child = null
    this.vivo = false
    this.setStatus('stopped')
    if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve()

    return new Promise<void>((resolve) => {
      let risolto = false
      const fine = (): void => {
        if (!risolto) {
          risolto = true
          clearTimeout(timer)
          resolve()
        }
      }
      child.once('exit', fine)
      const timer = setTimeout(() => {
        // Non è uscito da solo: terminazione forzata (con l'albero su Windows).
        this.uccidi(child)
        // Ulteriore rete di sicurezza: non bloccare la chiusura dell'app oltre 1s.
        setTimeout(fine, 1000)
      }, 2000)
      try {
        child.stdin.end() // EOF: il loop del server Python termina pulito
      } catch {
        child.kill()
      }
    })
  }
}
