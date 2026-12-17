import { useEffect, useRef } from 'react'
import Editor, {
  type Monaco,
  type OnMount
} from '@monaco-editor/react'
import type { editor as MonacoEditor } from 'monaco-editor'
import { useStudio, stessoPercorso } from '../store'
import { FAVELLA_LANG_ID, definisciTemi, registraLinguaFavella } from '../monaco/favella-language'
import { aspettoCorrente, suAspetto, temaMonaco } from '../aspetto'
import { modificaMinima } from '../utils/modifiche'
import { chiave } from '../utils/progetto'
import { monaco as monacoGlobale } from '../monaco/setup'

const MARKER_OWNER = 'favella'

// [Studio 1.5.1] Il testo di ogni file aperto vive in un «modello» di Monaco che resta
// anche quando l'editor sparisce (si va in un'altra sezione, si cambia scheda): con lui
// resta la storia degli annullamenti, e Ctrl+Z al ritorno funziona ancora. Prima ogni
// ritorno alla Storia ricreava il testo da zero e l'annulla ripartiva vuoto.
const SCHEMA = 'favella-testo'

/** L'indirizzo del modello di un file: uno solo per file, comunque si scriva il percorso. */
function uriDelFile(percorso: string): string {
  return `${SCHEMA}://storia/${encodeURIComponent(chiave(percorso))}`
}

// Un file chiuso (o un progetto lasciato) libera il suo modello: riaprendolo si riparte
// dal testo su disco, con un annulla nuovo.
useStudio.subscribe((st, prima) => {
  if (st.openFiles === prima.openFiles) return
  // Gli indirizzi si confrontano come li scrive Monaco (Uri.parse normalizza).
  const aperti = new Set(st.openFiles.map((f) => monacoGlobale.Uri.parse(uriDelFile(f.path)).toString()))
  for (const m of monacoGlobale.editor.getModels()) {
    if (m.uri.scheme === SCHEMA && !aperti.has(m.uri.toString())) m.dispose()
  }
})

/** Chi ha chiesto al sistema meno animazioni: niente cursore che sfuma, niente scorrimento morbido. */
const MOTO_RIDOTTO = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const FOCALIZZABILI =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Porta il fuoco al controllo dopo (o prima) dell'editor, nell'ordine della pagina. */
function esciDalTesto(nodoEditor: HTMLElement | null, indietro: boolean): void {
  if (!nodoEditor) return
  const tutti = Array.from(document.querySelectorAll<HTMLElement>(FOCALIZZABILI)).filter(
    (x) => x.offsetParent !== null && !nodoEditor.contains(x)
  )
  const dopo = tutti.filter((x) => nodoEditor.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)
  const prima = tutti.filter((x) => nodoEditor.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_PRECEDING)
  const bersaglio = indietro ? (prima[prima.length - 1] ?? dopo[dopo.length - 1]) : (dopo[0] ?? prima[0])
  bersaglio?.focus()
}

export default function EditorPane(): JSX.Element {
  const openFiles = useStudio((s) => s.openFiles)
  const activePath = useStudio((s) => s.activePath)
  const lexicon = useStudio((s) => s.lexicon)
  const problems = useStudio((s) => s.problems)
  const reveal = useStudio((s) => s.reveal)
  const pendingEdit = useStudio((s) => s.pendingEdit)
  const updateContent = useStudio((s) => s.updateContent)
  const setCursor = useStudio((s) => s.setCursor)
  const saveAll = useStudio((s) => s.saveAll)
  const compileActive = useStudio((s) => s.compileActive)

  const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null)
  const monacoRef = useRef<Monaco | null>(null)
  // Una modifica già in sospeso quando l'editor compare è già dentro il testo con cui parte:
  // si applicano solo quelle che arrivano dopo.
  const editApplicatoRef = useRef<number>(useStudio.getState().pendingEdit?.nonce ?? 0)
  // L'ultimo salto a riga eseguito (per non ripeterlo e per farlo anche al montaggio).
  const revealApplicatoRef = useRef<number>(0)

  const active = openFiles.find((f) => f.path === activePath)

  const handleBeforeMount = (monaco: Monaco): void => {
    definisciTemi(monaco)
    if (lexicon) registraLinguaFavella(monaco, lexicon)
  }

  // [Studio 1.2] Se il motore risponde DOPO l'apertura del file, il lessico arriva tardi:
  // si registra la lingua allora e la si dà al modello (prima il testo restava senza
  // colori finché non si riapriva il file).
  useEffect(() => {
    const monaco = monacoRef.current
    const model = editorRef.current?.getModel()
    if (!monaco || !model || !lexicon || !activePath?.toLowerCase().endsWith('.fav')) return
    registraLinguaFavella(monaco, lexicon)
    if (model.getLanguageId() !== FAVELLA_LANG_ID) monaco.editor.setModelLanguage(model, FAVELLA_LANG_ID)
  }, [lexicon, activePath])

  // Il tema segue la Leggibilità (notte/carta, contrasto).
  useEffect(() => suAspetto((a) => monacoRef.current?.editor.setTheme(temaMonaco(a))), [])

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor
    monacoRef.current = monaco
    monaco.editor.setTheme(temaMonaco(aspettoCorrente()))
    // I .fav sono LF per convenzione (gli span del round-trip lo assumono):
    // anche se nel buffer arrivasse del CRLF, il modello resta in LF e ogni
    // Invio inserisce '\n'. Cintura e bretelle rispetto alla normalizzazione
    // fatta all'apertura del file nello store.
    const modello = editor.getModel()
    modello?.setEOL(monaco.editor.EndOfLineSequence.LF)
    // Il modello tenuto da prima può essere indietro: mentre l'editor non c'era, un
    // pannello ha cambiato il testo. Lo si porta al testo di adesso con una modifica sola
    // (che entra nell'annulla, come le modifiche dei pannelli fatte a editor aperto).
    const st = useStudio.getState()
    const voluto = st.openFiles.find((f) => stessoPercorso(f.path, st.activePath))?.content
    if (modello && voluto !== undefined && modello.getValue() !== voluto) {
      const cambio = modificaMinima(modello.getValue(), voluto)
      if (cambio) {
        const da = modello.getPositionAt(cambio.da)
        const a = modello.getPositionAt(cambio.a)
        editor.executeEdits('favella-allinea', [
          { range: new monaco.Range(da.lineNumber, da.column, a.lineNumber, a.column), text: cambio.testo, forceMoveMarkers: true }
        ])
        editor.pushUndoStop()
      }
    }
    editor.onDidChangeCursorPosition((e) => setCursor(e.position.lineNumber, e.position.column))
    // Ctrl+S salva tutta la storia: un pannello può aver cambiato più di un file.
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => {
      void saveAll()
    })
    // Ctrl+B: forza una compilazione del buffer attivo (oltre all'auto-compile).
    editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyB, () => {
      void compileActive()
    })
    // [Studio 1.5] Uscire dal testo con la tastiera: Esc e poi Tab (o Maiusc+Tab) porta il
    // fuoco al controllo successivo (precedente) fuori dall'editor. Tab da solo resta il
    // rientro del testo; Ctrl+M cambia il comportamento di Tab per sempre.
    let escAlle = 0
    editor.onKeyDown((e) => {
      if (e.keyCode === monaco.KeyCode.Escape) {
        escAlle = Date.now()
        return
      }
      if (e.keyCode === monaco.KeyCode.Tab && Date.now() - escAlle < 3000) {
        e.preventDefault()
        e.stopPropagation()
        escAlle = 0
        esciDalTesto(editor.getDomNode(), e.shiftKey)
      }
    })
    mettiMarker()
    // Un salto a una riga chiesto mentre l'editor si stava aprendo (dai Problemi, da un
    // pannello: «Nel testo»): lo si fa adesso. Prima andava perso.
    const r = useStudio.getState().reveal
    if (r && stessoPercorso(r.path, useStudio.getState().activePath) && r.nonce !== revealApplicatoRef.current) {
      revealApplicatoRef.current = r.nonce
      editor.revealLineInCenter(r.line)
      editor.setPosition({ lineNumber: r.line, column: r.col })
      editor.focus()
    }
  }

  // Marker Monaco: traduce le diagnostiche del file attivo in setModelMarkers.
  // Dipende da `activePath` (primitivo), NON da `active`: quest'ultimo cambia
  // identità a ogni battitura (lo store ricrea openFiles), e ri-eseguire questo
  // effetto a ogni tasto è inutile.
  useEffect(() => {
    mettiMarker()
  }, [problems, activePath])

  // [Studio 1.5] I segni dei problemi sul testo. Si mettono anche quando l'editor si
  // (ri)monta: tornando alla Storia da un pannello sparivano fino al tasto seguente. Una
  // diagnostica arrivata per un testo più lungo (righe tolte mentre si compilava) si
  // salta: Monaco, con una riga che non c'è, faceva cadere tutto il pannello.
  function mettiMarker(): void {
    const editor = editorRef.current
    const monaco = monacoRef.current
    const st = useStudio.getState()
    const percorso = st.activePath
    if (!editor || !monaco || !percorso) return
    const model = editor.getModel()
    if (!model) return
    const righe = model.getLineCount()

    const markers: MonacoEditor.IMarkerData[] = st.problems
      .filter((d) => stessoPercorso(d.file, percorso) && d.line && (d.line as number) <= righe)
      .map((d) => {
        const line = d.line as number
        const col = Math.min(Math.max(d.col ?? 1, 1), model.getLineMaxColumn(line))
        return {
          severity:
            d.severity === 'error'
              ? monaco.MarkerSeverity.Error
              : monaco.MarkerSeverity.Warning,
          message: d.imprecise
            ? d.message + '\n(posizione approssimata)'
            : d.message,
          startLineNumber: line,
          startColumn: col,
          endLineNumber: line,
          endColumn: model.getLineMaxColumn(line),
          source: d.code || MARKER_OWNER
        }
      })
    monaco.editor.setModelMarkers(model, MARKER_OWNER, markers)
  }

  // Salto a riga richiesto dal pannello Problemi. CRITICO: dipende SOLO da
  // `reveal` (che cambia identità a ogni nuova richiesta, via nonce) e da
  // `activePath`. NON da `active`: se dipendesse da `active` — che cambia a ogni
  // battitura — il cursore verrebbe rispinto alla posizione del reveal a ogni
  // tasto, scrivendo il testo al contrario (bug osservato editando la riga di un
  // errore dopo averci cliccato sopra nel pannello Problemi).
  useEffect(() => {
    const editor = editorRef.current
    if (!reveal || !activePath || !editor) return
    if (!stessoPercorso(reveal.path, activePath)) return
    if (reveal.nonce === revealApplicatoRef.current) return
    // [Studio 1.5] Cambiando file l'editor si rimonta: qui c'è ancora quello di prima, già
    // chiuso (senza testo). Il salto lo farà il montaggio del nuovo (handleMount); prima
    // lo si segnava come fatto e andava perso.
    if (!editor.getModel()) return
    revealApplicatoRef.current = reveal.nonce
    editor.revealLineInCenter(reveal.line)
    editor.setPosition({ lineNumber: reveal.line, column: reveal.col })
    editor.focus()
  }, [reveal, activePath])

  // Modifica programmatica dal map editor (Fase 6a): applica gli edit via Monaco
  // (executeEdits) così l'UNDO è nativo e onChange aggiorna lo store. Dipende SOLO
  // da pendingEdit (nonce) e activePath, MAI da `active` (vedi nota sul reveal). Il
  // ref evita di riapplicare lo stesso nonce a un re-render.
  useEffect(() => {
    const editor = editorRef.current
    const monaco = monacoRef.current
    if (!pendingEdit || !editor || !monaco || !activePath) return
    if (!stessoPercorso(pendingEdit.path, activePath)) return
    if (pendingEdit.nonce === editApplicatoRef.current) return
    const model = editor.getModel()
    if (!model) return
    editApplicatoRef.current = pendingEdit.nonce

    // Lo store dà il testo che il file deve avere dopo la modifica: a Monaco si passa
    // solo la parte che cambia, così il cursore resta dov'è e l'annulla toglie proprio
    // quella modifica.
    const cambio = modificaMinima(model.getValue(), pendingEdit.finale)
    if (!cambio) return
    const da = model.getPositionAt(cambio.da)
    const a = model.getPositionAt(cambio.a)
    editor.executeEdits('favella-visual', [
      {
        range: new monaco.Range(da.lineNumber, da.column, a.lineNumber, a.column),
        text: cambio.testo,
        forceMoveMarkers: true
      }
    ])
    editor.pushUndoStop()
  }, [pendingEdit, activePath])

  if (!active) {
    return (
      <div className="vuoto">
        <p className="vuoto-titolo">Nessun file aperto</p>
        <p>Scegli un file della storia dall’elenco a sinistra, o dalla barra in alto.</p>
      </div>
    )
  }

  return (
    <Editor
      // key per-percorso: ogni file ha il proprio editor, rimontato al cambio scheda.
      // defaultValue (NON value): l'editor è "uncontrolled" sul testo — Monaco possiede
      // il buffer e il cursore, lo store si aggiorna via onChange. Con `value`
      // controllato il round-trip a ogni tasto resettava il cursore (testo digitato al
      // contrario). [Studio 1.5.1] `path` + `keepCurrentModel`: il modello del file (e il
      // suo annulla, e dove si era arrivati) resta fra un montaggio e l'altro; se il testo
      // è cambiato nel frattempo lo riallinea handleMount.
      key={active.path}
      path={uriDelFile(active.path)}
      keepCurrentModel
      language={active.language}
      defaultValue={active.content}
      theme={temaMonaco(aspettoCorrente())}
      beforeMount={handleBeforeMount}
      onMount={handleMount}
      onChange={(v) => updateContent(active.path, v ?? '')}
      loading="Carico il testo…"
      options={{
        fontSize: 15,
        lineHeight: 26,
        accessibilitySupport: 'auto',
        ariaLabel: `Il testo di ${active.name}. Tab rientra il testo: per uscire premi Esc e poi Tab, oppure Ctrl+M. F8 va al problema successivo.`,
        fontFamily: "'Source Code Pro', 'Cascadia Code', Consolas, monospace",
        minimap: { enabled: false },
        padding: { top: 14, bottom: 14 },
        renderLineHighlight: 'line',
        cursorBlinking: MOTO_RIDOTTO ? 'solid' : 'smooth',
        cursorWidth: 3,
        lineNumbers: 'on',
        renderWhitespace: 'selection',
        tabSize: 2,
        wordWrap: 'on',
        smoothScrolling: !MOTO_RIDOTTO,
        automaticLayout: true
      }}
    />
  )
}
