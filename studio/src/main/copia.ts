import { cp, mkdir, open, readdir, rename, rm } from 'fs/promises'
import { randomBytes } from 'crypto'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'path'

// Le operazioni sui file che non hanno bisogno di Electron (così si provano da sole):
// la scrittura sicura, il «dentro questa cartella?», la copia di un progetto.

// Cartelle da non portare mai dietro (le stesse che l'albero dei file non mostra).
export const IGNORATE = new Set(['node_modules', '.git', '.venv', 'venv', '__pycache__', '.idea', '.vscode'])

/**
 * True se `figlio` sta dentro `padre` (o è lo stesso percorso). [Studio 1.5] Con
 * `relative`: su Windows ignora maiuscole e minuscole e regge la radice di un disco
 * («E:\»), dove il vecchio controllo («inizia con padre + separatore») diceva sempre no.
 */
export function staDentro(padre: string, figlio: string): boolean {
  const rel = relative(resolve(padre), resolve(figlio))
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

/** Una cartella è «vuota» se non ha niente di visibile (i file nascosti non contano). */
export async function cartellaVuota(percorso: string): Promise<boolean> {
  try {
    const voci = await readdir(percorso)
    return voci.every((v) => v.startsWith('.'))
  } catch {
    return true // non esiste ancora: la si crea
  }
}

// Una scrittura alla volta per ogni file: due salvataggi dello stesso file non si
// pestano i piedi (prima condividevano il file temporaneo, e uno dei due falliva).
const inCoda = new Map<string, Promise<void>>()

/**
 * Scrittura SICURA: il testo va in un file temporaneo accanto alla destinazione (nome
 * unico, nascosto), lo si forza sul disco, poi lo si rinomina al posto del file vero
 * (rename è atomico sullo stesso volume). Un crash o una mancanza di corrente a metà non
 * lasciano mai un file troncato. Se un altro programma tiene il file (antivirus,
 * indicizzazione, sincronizzazione) si riprova qualche volta prima di arrendersi; il
 * temporaneo non resta mai in giro.
 */
export function scriviFileAtomico(percorso: string, contenuto: string): Promise<void> {
  const k = resolve(percorso).toLowerCase()
  const lavoro = (inCoda.get(k) ?? Promise.resolve()).catch(() => undefined).then(() => scriviOra(percorso, contenuto))
  inCoda.set(k, lavoro)
  void lavoro
    .catch(() => undefined)
    .finally(() => {
      if (inCoda.get(k) === lavoro) inCoda.delete(k)
    })
  return lavoro
}

async function scriviOra(percorso: string, contenuto: string): Promise<void> {
  const tmp = join(dirname(percorso), `.${basename(percorso)}.${process.pid}.${randomBytes(4).toString('hex')}.tmp-favella`)
  try {
    const fh = await open(tmp, 'w')
    try {
      await fh.writeFile(contenuto, 'utf-8')
      await fh.sync()
    } finally {
      await fh.close()
    }
    for (let n = 0; ; n++) {
      try {
        await rename(tmp, percorso)
        break
      } catch (e) {
        const codice = (e as NodeJS.ErrnoException).code ?? ''
        if (n >= 8 || !['EPERM', 'EACCES', 'EBUSY'].includes(codice)) throw e
        await new Promise((r) => setTimeout(r, 40 * (n + 1)))
      }
    }
  } catch (e) {
    await rm(tmp, { force: true }).catch(() => undefined)
    throw e
  }
}

/**
 * Copia `da` dentro `a` (che dev'essere vuota o nuova) e poi scrive sopra i testi dati in
 * `testi` (percorso assoluto nel progetto di partenza → nuovo contenuto): sono le
 * modifiche non ancora salvate. Se qualcosa va storto a metà, la cartella di arrivo
 * torna vuota com'era (così si può riprovare).
 */
export async function copiaProgetto(da: string, a: string, testi: Record<string, string> = {}): Promise<void> {
  await mkdir(a, { recursive: true })
  try {
    await cp(da, a, {
      recursive: true,
      filter: (origine) => {
        const nome = basename(origine)
        if (resolve(origine) === resolve(da)) return true
        return !(nome.startsWith('.') || IGNORATE.has(nome))
      }
    })
    for (const [percorso, contenuto] of Object.entries(testi)) {
      if (!staDentro(da, percorso)) continue
      const destinazione = join(a, relative(resolve(da), resolve(percorso)))
      await mkdir(dirname(destinazione), { recursive: true })
      await scriviFileAtomico(destinazione, contenuto)
    }
  } catch (e) {
    // La cartella era vuota (lo si controlla prima): si toglie quel che si è copiato.
    for (const voce of await readdir(a).catch(() => [] as string[])) {
      if (!voce.startsWith('.')) await rm(join(a, voce), { recursive: true, force: true }).catch(() => undefined)
    }
    throw e
  }
}
